import { BAL } from './balance';
import { D, pow10 } from './num';
import type { State } from './state';

const U = BAL.urknall;
/** log10 der dauerhaften Stärke aus allen Urknallen, samt Widerhall */
export const dauerLg = (s: State): number => s.dauer + ((s.sterne.h1 ?? 0) > 0 ? Math.log10(1 + U.widerhall * s.urknalle) : 0);
/** Masse (log10), die ein Run mit dieser Anfangsstärke nach etwa 50 Minuten erreicht (gemessen mit der Simulation) */
export const erwartet = (p: number): number => U.a + U.b * p - U.jung * Math.exp(-p / U.reif);
/**
 * Dauerhafter Gewinn (log10) eines Runs. Er misst, wie weit man im Verhältnis zur eigenen Stärke kam.
 * So bringt jeder Run nach etwa gleicher Zeit gleich viel, am ersten Tag wie nach Monaten.
 */
export const gewinnLg = (lgM: number, p: number, eich = 0): number => { const q = lgM - erwartet(p) - eich; return U.max / (1 + (U.max / U.stunde - 1) * 10 ** (-U.steil * q)); };
/** So weit über dem Erwarteten liegt ein Run nach so vielen wirksamen Sekunden (aktiv zählt voll, Ruhe ein Drittel) */
export const kurve = (sek: number): number => U.zeit * Math.log10(Math.max(120, sek) / U.lauf);
/**
 * Neue Fähigkeiten machen den nächsten Run spürbar schneller. Danach rückt die Erwartung ein Stück nach,
 * damit Runs auch nach Monaten etwa gleich lang bleiben und nie in Sekunden vorbei sind.
 */
export const eiche = (s: State, lgM: number): number => (s.run.n < 2 ? 0 : s.eich + U.nach * (lgM - erwartet(s.run.p) - s.eich - kurve(s.run.e)));
/** Urkraft zum Ausgeben: wächst mit der dauerhaften Stärke mit, damit Sterne immer ähnlich viel wert sind */
export const urkraftFuer = (dauer: number, lgF: number): D => pow10(U.lohn + U.wuchs * dauer).mul(Math.max(0, 10 ** lgF - 1));
export const ganz = (x: D): D => (x.lt(1e9) ? x.floor() : x);
