import { GEHEIM, GROESSEN, MUT, MUTATIONEN, NEBEL, SELTEN } from './data/welt';
import { FAMILIEN, WELT, WELTEN } from './data/welten';
import type { Rng } from './rng';
import type { State } from './state';

/** Ein Stapel gleicher Welten. Gewachsene und gesperrte stehen immer allein. */
export interface Welt { i: number; w: string; g: number; m: number[]; n: number; /** durch Krachen gewonnene Stärke */ k: number; /** Liebling, geschützt */ f: boolean }
/** Albumeintrag: gefundene Größen und Mutationen als Bits */
export interface AlbumE { g: number; m: number; n: number }
export interface Fund { id: number; w: string; g: number; m: number[]; neuW: boolean; neuG: boolean; neuM: boolean; /** Wucht der Animation 0..4, 4 = Void */ stufe: number }
export interface Glueck { glueck: number; groesse: number; mutation: number; /** Chance auf eine zweite Mutation */ doppel?: number;
  /** Regeln vom Sternenhimmel */ keinTiny?: boolean; zweiWurf?: boolean; neugier?: boolean; geduld?: boolean; fluestern?: boolean }

const bit = (n: number): number => 1 << n;
export const bits = (n: number): number => { let c = 0; while (n) { n &= n - 1; c++; } return c; };
const grund = (w: string, g: number, m: number[]): number => (SELTEN[WELT[w]?.selten ?? 0]!.staerke) * GROESSEN[g]!.staerke * m.reduce((a, x) => a * (MUT[x]?.staerke ?? 1), 1);
/** Stärke einer einzelnen Welt; Gekrachtes zählt mit fallendem Ertrag */
export const staerke = (x: Welt): number => { const b = grund(x.w, x.g, x.m); return b * wuchs(x, b); };
export const wuchs = (x: Welt, b = grund(x.w, x.g, x.m)): number => Math.pow(1 + x.k / (3 * b), 0.45);
export const wertvoll = (x: Welt): boolean => x.f || x.k > 0 || x.m.length > 0 || x.g >= 4 || (WELT[x.w]?.selten ?? 0) >= 4;
/** Beim Aufräumen auf Wunsch auch einfache Mutationen freigeben; Diamond und Besseres bleibt immer sicher */
export const geschuetzt = (x: Welt, auchMut: boolean): boolean => wertvoll(auchMut && x.m.length === 1 && (MUT[x.m[0]!]?.staerke ?? 9) < 3 ? { ...x, m: [] } : x);
/** So viel größer steht eine gewachsene Welt im Bild */
export const bildWuchs = (x: Welt): number => Math.min(1.7, Math.pow(wuchs(x), 0.4));
export const wunschname = (x: { w: string; g: number; m: number[] }): string => [...x.m.map((m) => MUT[m]?.name ?? ''), x.g === 1 ? '' : GROESSEN[x.g]!.name, WELT[x.w]?.name ?? '?'].filter(Boolean).join(' ');

/** Plätze im Umlauf ohne Skills: 3, dazu einer je zwei Stufen */
export const grundPlaetze = (stufe: number): number => (stufe < 3 ? 0 : 3 + Math.floor((Math.min(stufe, 19) - 3) / 2));
/** Wahrscheinlichkeiten nach Glück, zum Nachlesen und zum Ziehen */
export const chanceSelten = (gl: number, da: (r: number) => boolean = () => true): number[] => { const e = [0, 0.45, 0.8, 1, 1.15, 1.25]; const w = e.map((x, r) => (da(r) ? SELTEN[r]!.w * Math.pow(gl, x) : 0)), s = w.reduce((a, b) => a + b, 0) || 1; return w.map((x) => x / s); };
export const chanceGroesse = (gl: number, keinTiny = false, zweiWurf = false): number[] => { const e = [-0.4, 0, 0.5, 0.8, 1, 1.1]; const w = GROESSEN.map((x, i) => (keinTiny && i === 0 ? 0 : x.w * Math.pow(gl, e[i]!))), s = w.reduce((a, b) => a + b, 0), p = w.map((x) => x / s); if (!zweiWurf) return p; let u = 0; return p.map((x) => { const v = u; u += x; return u * u - v * v; }); };
export const MUT_GRUND = 0.07;
export const chanceMutation = (gl: number): number => Math.min(0.6, MUT_GRUND * gl);
const MUT_W = MUTATIONEN.filter((m) => !m.geheim).reduce((a, m) => a + m.w, 0);
export const anteilMutation = (id: number): number => (MUT[id]?.geheim ? 0 : MUT[id]!.w / MUT_W);

const zieh = (z: Rng, p: number[]): number => { let t = z.next(); for (let i = 0; i < p.length; i++) { t -= p[i]!; if (t < 0) return i; } return p.findIndex((x) => x > 0); };
const GEHEIM_CHANCE = 0.0012;
/** Eine Welt ziehen. Alle Zufälle kommen aus z, damit Tests und Simulation dasselbe rechnen. */
export function ziehe(s: State, z: Rng, gl: Glueck): { w: string; g: number; m: number[] } {
  const GEDULD = gl.geduld ? 1.2 : 1.9, offen = FAMILIEN.filter((f) => f.ab <= s.bestStage), da = offen.flatMap((f) => f.welten.map(([id, , , r]) => ({ id: `${f.id}.${id}`, r }))).filter((w) => w.r !== GEHEIM);
  const p = chanceSelten(gl.glueck, (r) => da.some((w) => w.r === r)); let r = zieh(z, p);
  // Pechschutz: zu lange nichts Seltenes gibt den nächsten Fund dieser Güte sicher
  for (let k = 2; k <= 5; k++) { const q = p.slice(k).reduce((a, b) => a + b, 0); if (q > 0 && (s.pech[k] ?? 0) + 1 > GEDULD / q && r < k) { r = k; while (r < 5 && !p[r]) r++; } }
  for (let k = 2; k <= 5; k++) s.pech[k] = r >= k ? 0 : (s.pech[k] ?? 0) + 1;
  const pool = da.filter((w) => w.r === r); let w = z.pick(pool).id; for (let k = gl.neugier ? 3 : 1; k > 0 && s.album[w] && z.chance(gl.neugier ? 0.8 : 0.45); k--) w = z.pick(pool).id;
  const gh = offen.flatMap((f) => f.welten.filter((x) => x[3] === GEHEIM).map(([id]) => `${f.id}.${id}`)); if (gh.length && z.chance(GEHEIM_CHANCE * gl.glueck * (gl.fluestern ? 2.5 : 1))) w = z.pick(gh);
  const g = zieh(z, chanceGroesse(gl.groesse, gl.keinTiny, gl.zweiWurf)), m: number[] = [], pm = chanceMutation(gl.mutation);
  if (z.chance(pm) || (s.pech[6] ?? 0) + 1 > GEDULD / pm) { m.push(MUTATIONEN.filter((x) => !x.geheim)[zieh(z, MUTATIONEN.filter((x) => !x.geheim).map((x) => x.w / MUT_W))]!.id); s.pech[6] = 0; if (gl.doppel && z.chance(gl.doppel)) { const n = zieh(z, MUTATIONEN.filter((x) => !x.geheim).map((x) => x.w / MUT_W)), id = MUTATIONEN.filter((x) => !x.geheim)[n]!.id; if (id !== m[0]) m.push(id); } } else s.pech[6] = (s.pech[6] ?? 0) + 1;
  return { w, g, m };
}
/** Wucht der Fund-Animation */
export const wucht = (w: string, g: number, m: number[]): number => {
  if (m.includes(5)) return 4; const r = WELT[w]?.selten ?? 0, st = m.length ? Math.max(...m.map((x) => MUT[x]?.staerke ?? 1)) : 1;
  if (r >= 4 || g === 5 || st >= 3.5) return 3; if (r === 3 || g === 4 || st >= 2) return 2; return r === 2 || g === 3 || st > 1 ? 1 : 0;
};
/** Hält das Schnellöffnen hier an? Nur wirklich Seltenes und große Neuheiten, sonst nutzt sich der Moment ab. */
export const haelt = (f: Fund): boolean => { const r = WELT[f.w]?.selten ?? 0; return f.stufe === 4 || r >= 5 || (f.stufe === 3 && (f.neuW || f.neuM)) || (f.neuW && r >= 3); };
/** Fund in Sammlung und Album legen */
export function ablegen(s: State, f: { w: string; g: number; m: number[] }): Fund {
  const a = (s.album[f.w] ??= { g: 0, m: 0, n: 0 }), neuW = a.n === 0, neuG = !(a.g & bit(f.g)), neuM = f.m.some((x) => !(a.m & bit(x)));
  a.n++; a.g |= bit(f.g); for (const x of f.m) a.m |= bit(x);
  const m = [...f.m].sort((x, y) => x - y), da = s.welten.find((x) => x.w === f.w && x.g === f.g && x.k === 0 && !x.f && x.m.join() === m.join()); let id: number;
  if (da) { da.n++; id = da.i; } else { id = s.wid++; s.welten.push({ i: id, w: f.w, g: f.g, m, n: 1, k: 0, f: false }); }
  return { id, w: f.w, g: f.g, m, neuW, neuG, neuM, stufe: wucht(f.w, f.g, f.m) };
}
/** eine einzelne Welt aus ihrem Stapel lösen */
export function einzeln(s: State, id: number): Welt | null {
  const x = s.welten.find((y) => y.i === id); if (!x) return null; if (x.n === 1) return x;
  const n = s.umlauf.filter((y) => y === id).length; x.n--; const y: Welt = { ...x, i: s.wid++, n: 1, m: [...x.m] }; s.welten.push(y);
  if (n > x.n || n > 0) s.umlauf[s.umlauf.indexOf(id)] = y.i; return y;
}
/** Album-Bonus: jeder Eintrag gibt für immer etwas Kraft */
export const ALBUM_BONUS = { welt: 0.02, groesse: 0.004, mutation: 0.01 };
export const albumBonus = (s: State): number => { let b = 0; for (const a of Object.values(s.album)) b += (a.n ? ALBUM_BONUS.welt : 0) + ALBUM_BONUS.groesse * bits(a.g) + ALBUM_BONUS.mutation * bits(a.m); return b; };
export const albumZahl = (s: State): { arten: number; eintraege: number } => { let a = 0, e = 0; for (const x of Object.values(s.album)) if (x.n) { a++; e += 1 + bits(x.g) + bits(x.m); } return { arten: a, eintraege: e }; };
export const nebelArt = (z: Rng, besser = 1): number => { const w = NEBEL.map((n, i) => (i ? n.w * besser : n.w)), s = w.reduce((a, b) => a + b); return zieh(z, w.map((x) => x / s)); };
export const alleWelten = (): number => WELTEN.length;
