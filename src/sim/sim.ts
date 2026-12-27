import { Game } from '../core/game';
import { newState } from '../core/state';
import type { Fund } from '../core/welten';
import { SKILL } from '../core/data/skills';
import { BAL } from '../core/balance';

/** active = aktive Abschnitte je Tag: [Startstunde, Minuten]. Dazwischen ist das Spiel zu. */
export type Weg = 'w1' | 'w2' | 'w3';
export interface Player { name: string; day: [number, number][]; weg: Weg }
export const PLAYERS: Player[] = [
  { name: 'Fast nur AFK', day: [[8, 4], [20, 6]], weg: 'w2' },
  { name: '1 Stunde pro Tag', day: [[7.5, 10], [13, 15], [20, 35]], weg: 'w2' },
  { name: 'Sehr intensiv', day: [[8, 90], [12, 90], [16, 120], [20, 180]], weg: 'w1' },
];
export interface Log {
  /** Urknalle: aktive und gesamte Sekunden, Dauer des Runs, Faktor, höchste Stufe, Sterne danach */
  urknalle: { active: number; total: number; dauer: number; faktor: number; stufe: number; sterne: number; lgUr: number }[];
  /** Käufe am Himmel */ sterne: number;
  /** aktive Zeit jeder Kaufpause über 5 Minuten */ lang: { bei: number; sek: number; run: number; f: number }[];
  /** Gesamtzeit jedes wirklich Neuen: Stufe, Stern mit neuer Regel, neue Weltenart, Mutation */ neues: number[];
 
  /** Zeitpunkt jeder neuen Höchststufe: aktive und gesamte Sekunden */
  stage: { n: number; active: number; total: number }[];
  buys: number;
  /** längste aktive Pause ohne Kauf, ab Stufe 1 */
  maxGap: number; maxGapAt: number;
  /** längste aktive Pause ohne neue Stufe oder ersten Rang eines Knotens */
  maxNew: number; maxNewAt: number;
  /** geöffnete Nebel und dabei neue Arten */
  funde: number; arten: number;
}
const newLog = (): Log => ({ urknalle: [], sterne: 0, lang: [], neues: [], stage: [], buys: 0, maxGap: 0, maxGapAt: 0, maxNew: 0, maxNewAt: 0, funde: 0, arten: 0 });

/** Spielt mit denselben Regeln wie das Spiel: aktive Minuten, dazwischen dieselbe AFK-Rechnung */
export class Sim {
  readonly g = new Game(newState(0, 1)); readonly log = newLog();
  active = 0; total = 0; weg: Weg = 'w1'; private lastBuy = 0; private lastNew = 0;
  private news(): void { this.lastNew = this.active; }
  private erst(): void { this.news(); this.log.neues.push(this.total); }
  private fund(f: Fund | null): boolean { if (!f) return false; this.log.funde++; if (f.neuW) this.log.arten++; if (f.neuW) this.erst(); else if (f.neuM) this.news(); return true; }
  /** Nebel öffnen, Beste einsetzen, Überzähliges verkaufen: dieselben Knöpfe wie im Spiel */
  private sammlung(): void { const g = this.g; if (!g.s.nebel.some((n) => n > 0)) return; while (this.fund(g.oeffne())); if (g.besser()) g.beste(); const u = g.uebrig(3); if (u.length) g.verkaufe(u); }
  private events(): void { for (const e of this.g.drain()) if (e.t === 'nebel') this.g.s.nebel[e.art]!++; else if (e.t === 'keim') this.fund(this.g.keim()); else if (e.t === 'stage' && e.first) { this.log.stage.push({ n: e.to, active: this.active, total: this.total }); this.erst(); } else if (e.t === 'fund') this.fund(e.f); }
  /** Knall, sobald das Spiel ihn empfiehlt; ab ×1,5 auch, wenn seit 4 Minuten nichts mehr zu kaufen war */
  ohneKnall = false;
  private knall(): boolean {
    if (this.ohneKnall) return false;
    const g = this.g; if (!g.urBereit()) return false; const f = g.urFaktor(); if (f < BAL.urknall.rat && this.active - this.lastBuy < 240) return false; if (g.s.run.n === 1 && this.active < 3600 && this.total < 86400) return false;
    const dauer = g.s.run.active, stufe = g.s.stage, r = g.urknall()!; this.himmel();
    this.log.urknalle.push({ active: this.active, total: this.total, dauer, faktor: r.faktor, stufe, sterne: Object.values(g.s.sterne).reduce((a, b) => a + b, 0), lgUr: g.s.dauer }); this.lastBuy = this.active; this.news(); return true;
  }
  private himmel(): void { const g = this.g; for (let i = 0; i < 200; i++) { const k = g.naechsterStern(); if (!k || !g.kaufStern(k.id)) return; this.log.sterne++; if (g.hat(k.id) === 1) this.erst(); } }
  private shop(): void {
    const g = this.g; this.sammlung();
    for (let i = 0; i < 400; i++) {
      let c = g.cheapest(); if (c?.weg && g.level(c.id) === 0) { const w = [this.weg, 'w1', 'w2', 'w3'].find((x) => !g.level(x) && ['kaufbar', 'teuer'].includes(g.skillState(SKILL[x]!))); if (w) c = SKILL[w]!; } if (!c || g.skillState(c) !== 'kaufbar') return;
      const first = g.level(c.id) === 0; g.buySkill(c.id); this.log.buys++; this.lastBuy = this.active; if (first) this.news();
    }
  }
  play(sec: number, dt = 2): void {
    for (let t = 0; t < sec; t += dt) {
      this.g.serie = 0.85; this.g.gain(this.g.activeUnits() * dt, true); if (this.g.hat('d7')) this.nebel += (1.6 * dt) / 250; if (this.nebel >= 1) { this.nebel--; this.g.s.nebel[0]!++; } this.g.tick(dt, 1); this.active += dt; this.total += dt; this.events();
      if (this.g.s.stage < 1) this.lastBuy = this.active; // vorher gibt es noch keinen Skilltree
      const gap = this.active - this.lastBuy, nw = this.active - this.lastNew;
      if (gap > this.log.maxGap) { this.log.maxGap = gap; this.log.maxGapAt = this.active; } if (nw > this.log.maxNew) { this.log.maxNew = nw; this.log.maxNewAt = this.active; }
      const vor = this.lastBuy; this.shop(); if (this.knall()) this.shop(); if (this.lastBuy > vor && this.lastBuy - vor > 300 && this.active > 60) this.log.lang.push({ bei: this.active, sek: this.lastBuy - vor, run: this.g.s.run.active, f: this.g.urFaktor() });
    }
  }
  private nebel = 0;
  away(sec: number): void { if (sec <= 0) return; this.g.offline(sec); this.total += sec; this.events(); this.shop(); }
  /** ganze Tage eines Spielertyps */
  days(p: Player, n: number, dt = 2): void {
    this.weg = p.weg;
    // Vor dem allerersten Start läuft noch nichts
    for (let k = 0; k < n; k++) { let h = this.total === 0 ? p.day[0]![0] : 0; for (const [at, min] of p.day) { this.away((at - h) * 3600); this.play(min * 60, dt); h = at + min / 60; } this.away((24 - h) * 3600); }
  }
}
export function firstRun(minutes: number, dt = 2): Sim { const s = new Sim(); s.play(minutes * 60, dt); return s; }
