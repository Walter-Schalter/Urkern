import type { State } from './state';
import { STERNE } from './data/sterne';
import { dauerLg } from './urknall';
import { FxKey, JUMP, JUMP_LG, MUL, SKILLS } from './data/skills';

/** Alle Boni zusammengerechnet. Unbegrenzt Wachsendes als log10, Rest als einfache Zahl. */
export type Stats = Record<Exclude<FxKey, 'kraft' | 'materie'>, number> & { kraftLg: number; materieLg: number; /** nur das, was für immer bleibt */ dauerLg: number };

const ZERO = (): Stats => ({
  kraftLg: 0, materieLg: 0, dauerLg: 0, welt: 1, nebel: 1, glueck: 1, groesse: 1, mutation: 1, verkauf: 1, krachen: 1, ereignis: 1, leben: 1, urkraft: 1,
  funkelWert: 0, perlenWert: 0, brocken: 0, aktiv: 0, afk: 0, reach: 0, speed: 0, serie: 0, halten: 0, fern: 0, funkel: 0, echo: 0, kette: 0, gold: 0, puls: 0, plaetze: 0, schub: 0, spar: 0, stolz: 0,
});
/** Wirkung eines Knotens; endlose Knoten springen alle JUMP Ränge */
export function addFx(st: Stats, fx: Partial<Record<FxKey, number>>, lvl: number, endless = false): void {
  if (lvl <= 0) return;
  for (const [k, v] of Object.entries(fx) as [FxKey, number][]) {
    if (MUL.has(k)) {
      const l = lvl * Math.log10(v) + (endless && (k === 'kraft' || k === 'materie') ? Math.floor(lvl / JUMP) * JUMP_LG : 0);
      if (k === 'kraft') st.kraftLg += l; else if (k === 'materie') st.materieLg += l; else st[k as 'welt'] *= 10 ** l;
    } else st[k as 'afk'] += v * lvl;
  }
}
export function computeStats(s: State): Stats {
  const st = ZERO();
  for (const k of STERNE) addFx(st, k.fx, s.sterne[k.id] ?? 0);
  st.kraftLg += dauerLg(s); st.dauerLg = st.kraftLg + st.materieLg;
  for (const k of SKILLS) addFx(st, k.fx, s.skills[k.id] ?? 0, k.max === 0);
  return st;
}
