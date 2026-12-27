// Eicht die Schwellen der Stufen 1–7 (Minuten aktiv im ersten Run): npx tsx tools/eichen-anfang.ts → Werte nach src/core/data/stages.ts
import { STAGES } from '../src/core/data/stages';
import { Sim } from '../src/sim/sim';
import { Rng } from '../src/core/rng';
// Mittel über mehrere Zufallsläufe, damit Glück die Schwellen nicht verzerrt
const T: Record<number, number> = { 1: 3, 2: 8, 3: 15, 4: 24, 5: 35, 6: 48, 7: 63 };
const zeit = (n: number, max: number): number => { const t = [1, 2, 3, 4, 5].map((sd) => { const s = new Sim(); s.g.rng = new Rng(sd * 77); for (let i = 0; i < max * 1.6 && s.g.s.bestStage < n; i++) s.play(60, 2); return s.log.stage.find((x) => x.n === n)?.active ?? max * 96; }).sort((a, b) => a - b); return t[2]! / 60; };
for (const [k, m] of Object.entries(T)) { const n = +k; let a = STAGES[n - 1]!.lg + 0.2, b = a + 6; for (let i = 0; i < 7; i++) { const c = (a + b) / 2; STAGES[n]!.lg = c; for (let j = n + 1; j < 10; j++) STAGES[j]!.lg = Math.max(STAGES[j]!.lg, c + 2 * (j - n)); if (zeit(n, m) < m) a = c; else b = c; } STAGES[n]!.lg = Math.round(b * 100) / 100; console.log(n, STAGES[n]!.name, STAGES[n]!.lg, zeit(n, m).toFixed(1)); }
