import { Game } from '../core/game';
import { newState } from '../core/state';

export interface Player { name: string; /** aktive Abschnitte je Tag: Startstunde, Minuten */ day: [number, number][] }
export interface Log { stage: { n: number; name: string; active: number; total: number; run: number }[]; buys: number; maxGap: number; maxGapAt: number; gaps: number[] }

/** Spielt einen Run aktiv und schreibt Zeiten mit. Nutzt nur Aktionen, die auch das Spiel kennt. */
export function firstRun(minutes: number, dt = 2, onBuy?: (t: number, id: string) => void): { g: Game; log: Log } {
  const g = new Game(newState(0, 1));
  const log: Log = { stage: [], buys: 0, maxGap: 0, maxGapAt: 0, gaps: [] };
  let last = 0;
  for (let t = 0; t < minutes * 60; t += dt) {
    g.gain(g.activeUnits() * dt); g.tick(dt, 1);
    for (const e of g.drain()) if (e.t === 'stage') log.stage.push({ n: e.to, name: '', active: t, total: t, run: 1 });
    const c = g.cheapest();
    if (c && g.skillState(c) === 'kaufbar') { g.buySkill(c.id); log.buys++; onBuy?.(t, c.id); if (g.s.stage >= 1) { const gap = t - last; log.gaps.push(gap); if (gap > log.maxGap) { log.maxGap = gap; log.maxGapAt = t; } } last = t; }
    if (g.s.stage < 1) last = t;
  }
  return { g, log };
}
