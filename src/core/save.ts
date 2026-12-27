import { Decimal, d, pow10 } from './num';
import { stage } from './data/stages';
import { newState, SAVE_VERSION, State } from './state';
import { hash } from './rng';
import { GEHEIM } from './data/welt';
import { WELT, WELTEN } from './data/welten';
import type { AlbumE } from './welten';

export class SaveError extends Error {}

/** Aus Decimal wird "#1.5e12"; Text, der selbst mit # beginnt, kommt nicht vor. */
export function serialize(s: State): string {
  const body = JSON.stringify(s, function (key, val) {
    const raw = (this as Record<string, unknown>)[key];
    return raw instanceof Decimal ? '#' + raw.toString() : val;
  });
  return `URKERN1.${hash(body).toString(36)}.${body}`;
}

type Json = Record<string, unknown>;
/** Migrationen: Index = Ausgangsversion */
const MIGRATIONS: Record<number, (s: Json) => void> = {
  // 1 → 2: Skilltree und angestaute Masse
  1: (s) => { s.skills = {}; s.stau = d(0); (s.stats as Json | undefined ?? {}).skills = 0; },
  // 2 → 3: gespielte Zeit in der neuesten Stufe; alte Stände gelten als gespielt
  2: (s) => { s.stufeT = 180; },
  // 3 → 4: Welten. Fehlende Felder füllt fill(); wer schon weiter ist, bekommt ein paar Nebel zum Start
  3: (s) => { if (Number(s.stage) >= 3) s.nebel = [5, 1, 0]; },
  // 4 → 5: Urknall. Fehlende Felder füllt fill()
  4: () => {},
  // 5 → 6: Rausch. Fehlende Felder füllt fill()
  5: () => {},
  // 6 → 7: Goldbrocken übersteht das Neuladen. Fehlendes füllt fill()
  6: () => {},
};

export function deserialize(text: string): State {
  const t = text.trim();
  const m = /^URKERN1\.([0-9a-z]+)\.([\s\S]*)$/.exec(t);
  if (!m) throw new SaveError('Das ist kein Urkern-Spielstand.');
  if (hash(m[2]!).toString(36) !== m[1]) throw new SaveError('Der Spielstand ist beschädigt.');
  let o: Json;
  try {
    o = JSON.parse(m[2]!, (_k, v) => (typeof v === 'string' && v[0] === '#' && /^#[-\d.]/.test(v) ? d(v.slice(1)) : v)) as Json;
  } catch { throw new SaveError('Der Spielstand ist nicht lesbar.'); }
  let v = Number(o.v);
  if (!(v >= 1)) throw new SaveError('Der Spielstand hat keine gültige Version.');
  if (v > SAVE_VERSION) throw new SaveError('Der Spielstand stammt aus einer neueren Spielversion.');
  while (v < SAVE_VERSION) { MIGRATIONS[v]?.(o); v++; o.v = v; }
  const st = fill(o, newState(Number(o.created) || 0, Number(o.rng) || 1) as unknown as Json) as unknown as State;
  validate(st); ersetze(st); passe(st);
  return st;
}
/** Liegen die Schwellen nach einem Update höher, behält man seine Stufe: Die Masse wächst bis zu ihrem Anfang mit. */
function passe(s: State): void { if (s.stage < 1) return; const min = pow10(stage(s.stage).lg + 0.001); if (s.mass.lt(min)) { s.mass = min; if (s.bestMass.lt(min)) s.bestMass = min; } }
/** Welten, die es nach einem Update nicht mehr gibt, werden zu einer anderen derselben Familie. Nichts geht verloren. */
function ersetze(s: State): void {
  const neu = (w: string): string => { const fam = w.split('.')[0], offen = WELTEN.filter((x) => x.selten !== GEHEIM), l = offen.filter((x) => x.fam.id === fam), p = l.length ? l : offen; return p[hash(w) % p.length]!.id; };
  for (const x of s.welten) if (!WELT[x.w]) x.w = neu(x.w);
  for (const [w, a] of Object.entries(s.album)) if (!WELT[w]) { const z: AlbumE = (s.album[neu(w)] ??= { g: 0, m: 0, n: 0 }); z.g |= a.g; z.m |= a.m; z.n += a.n; delete s.album[w]; }
}

/** Fehlende Felder aus dem Neuzustand ergänzen, falsche Typen ersetzen */
function fill(have: Json, def: Json): Json {
  const out: Json = { ...have };
  for (const k of Object.keys(def)) {
    const a = have[k], b = def[k];
    if (a === undefined || a === null) out[k] = b;
    else if (b instanceof Decimal) out[k] = a instanceof Decimal ? a : typeof a === 'number' ? d(a) : b;
    else if (Array.isArray(b)) out[k] = Array.isArray(a) ? a : b;
    else if (typeof b === 'object' && b !== null) out[k] = typeof a === 'object' && !(a instanceof Decimal) && !Array.isArray(a) ? fill(a as Json, b as Json) : b;
    else if (typeof b !== typeof a) out[k] = b;
  }
  return out;
}

function validate(s: State): void {
  const walk = (o: unknown, path: string): void => {
    if (o instanceof Decimal) { if (!isFinite(o.mantissa) || !isFinite(o.exponent)) throw new SaveError('Ungültige Zahl im Spielstand: ' + path); return; }
    if (typeof o === 'number' && !isFinite(o)) throw new SaveError('Ungültige Zahl im Spielstand: ' + path);
    if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) walk(v, path + '.' + k);
  };
  walk(s, 'stand');
}

/** Base64 (UTF-8) zum Kopieren als Text */
export function toText(save: string): string {
  const b = new TextEncoder().encode(save);
  let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return 'UK:' + btoa(s);
}
export function fromText(t: string): string {
  const x = t.trim().replace(/\s+/g, '');
  if (!x.startsWith('UK:')) return t;
  try { return new TextDecoder().decode(Uint8Array.from(atob(x.slice(3)), (c) => c.charCodeAt(0))); } catch { throw new SaveError('Der Text ist unvollständig.'); }
}

/** Zeit seit dem letzten Stand. Uhr rückwärts: 0, der Aufrufer setzt den Zeitstempel neu. */
export const elapsed = (seen: number, now: number): number => {
  const e = (now - seen) / 1000;
  return isFinite(e) && e > 0 ? Math.min(e, 3 * 366 * 86400) : 0;
};
