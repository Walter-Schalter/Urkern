import { Game } from '../core/game';
import { newState } from '../core/state';
import type { Fund } from '../core/welten';
import { SKILL } from '../core/data/skills';

/** active = aktive Abschnitte je Tag: [Startstunde, Minuten]. Dazwischen ist das Spiel zu. */
export type Weg = 'w1' | 'w2' | 'w3';
export interface Player { name: string; day: [number, number][]; weg: Weg }
export const PLAYERS: Player[] = [
  { name: 'Fast nur AFK', day: [[8, 4], [20, 6]], weg: 'w2' },
  { name: '1 Stunde pro Tag', day: [[7.5, 10], [13, 15], [20, 35]], weg: 'w2' },
  { name: 'Sehr intensiv', day: [[8, 90], [12, 90], [16, 120], [20, 180]], weg: 'w1' },
];
export interface Log {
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
const newLog = (): Log => ({ stage: [], buys: 0, maxGap: 0, maxGapAt: 0, maxNew: 0, maxNewAt: 0, funde: 0, arten: 0 });

/** Spielt mit denselben Regeln wie das Spiel: aktive Minuten, dazwischen dieselbe AFK-Rechnung */
export class Sim {
  readonly g = new Game(newState(0, 1)); readonly log = newLog();
  active = 0; total = 0; weg: Weg = 'w1'; private lastBuy = 0; private lastNew = 0;
  private news(): void { this.lastNew = this.active; }
  private fund(f: Fund | null): boolean { if (!f) return false; this.log.funde++; if (f.neuW) this.log.arten++; if (f.neuW || f.neuM) this.news(); return true; }
  /** Nebel öffnen, Beste einsetzen, Überzähliges verkaufen: dieselben Knöpfe wie im Spiel */
  private sammlung(): void { const g = this.g; if (!g.s.nebel.some((n) => n > 0)) return; while (this.fund(g.oeffne())); if (g.besser()) g.beste(); const u = g.uebrig(3); if (u.length) g.verkaufe(u); }
  private events(): void { for (const e of this.g.drain()) if (e.t === 'nebel') this.g.s.nebel[e.art]!++; else if (e.t === 'keim') this.fund(this.g.keim()); else if (e.t === 'stage' && e.first) { this.log.stage.push({ n: e.to, active: this.active, total: this.total }); this.news(); } }
  private shop(): void {
    const g = this.g; this.sammlung();
    for (let i = 0; i < 400; i++) {
      let c = g.cheapest(); if (c?.weg && g.level(c.id) === 0) c = SKILL[this.weg]!; if (!c || g.skillState(c) !== 'kaufbar') return;
      const first = g.level(c.id) === 0; g.buySkill(c.id); this.log.buys++; this.lastBuy = this.active; if (first) this.news();
    }
  }
  play(sec: number, dt = 2): void {
    for (let t = 0; t < sec; t += dt) {
      this.g.gain(this.g.activeUnits() * dt, true); this.g.tick(dt, 1); this.active += dt; this.total += dt; this.events();
      if (this.g.s.stage < 1) this.lastBuy = this.active; // vorher gibt es noch keinen Skilltree
      const gap = this.active - this.lastBuy, nw = this.active - this.lastNew;
      if (gap > this.log.maxGap) { this.log.maxGap = gap; this.log.maxGapAt = this.active; } if (nw > this.log.maxNew) { this.log.maxNew = nw; this.log.maxNewAt = this.active; }
      this.shop();
    }
  }
  away(sec: number): void { if (sec <= 0) return; this.g.offline(sec); this.total += sec; this.events(); this.shop(); }
  /** ganze Tage eines Spielertyps */
  days(p: Player, n: number, dt = 2): void {
    this.weg = p.weg;
    // Vor dem allerersten Start läuft noch nichts
    for (let k = 0; k < n; k++) { let h = this.total === 0 ? p.day[0]![0] : 0; for (const [at, min] of p.day) { this.away((at - h) * 3600); this.play(min * 60, dt); h = at + min / 60; } this.away((24 - h) * 3600); }
  }
}
export function firstRun(minutes: number, dt = 2): Sim { const s = new Sim(); s.play(minutes * 60, dt); return s; }
