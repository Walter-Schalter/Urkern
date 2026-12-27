import { describe, expect, it } from 'vitest';
import { SKILLS } from '../src/core/data/skills';
import { Game } from '../src/core/game';
import { d } from '../src/core/num';
import { newState } from '../src/core/state';
import { measure } from '../src/sim/fieldbot';
import { firstRun } from '../src/sim/sim';
import { stage } from '../src/core/data/stages';
import { advice } from '../src/core/goal';

describe('Skilltree', () => {
  it('ist zusammenhängend und alles ist erreichbar', () => {
    const ids = new Set(SKILLS.map((k) => k.id)); expect(ids.size).toBe(SKILLS.length); const got = new Set(['ur']); for (let i = 0; i < 20; i++) for (const k of SKILLS) if (k.req.some((r) => got.has(r))) got.add(k.id); expect(got.size).toBe(SKILLS.length);
    for (const k of SKILLS) for (const o of SKILLS) if (k !== o) expect(Math.hypot(k.x - o.x, k.y - o.y), `${k.id}/${o.id}`).toBeGreaterThan(52);
  });
  it('kauft nur Bezahlbares und nie zwei Wege', () => {
    const g = new Game(newState(0, 1)); g.s.stage = 9; expect(g.buySkill('ur')).toBe(0); g.s.matter = d(1e30); g.buyAll(); expect(g.level('w1') + g.level('w2')).toBe(0);
    g.s.matter = d(1e40); expect(g.buySkill('w1')).toBe(1); expect(g.skillState(SKILLS.find((k) => k.id === 'w2')!)).toBe('weg'); expect(g.buySkill('w2')).toBe(0); expect(g.s.matter.gte(0)).toBe(true);
  });
  it('gibt immer einen Hinweis ab der zweiten Stufe', () => { const g = new Game(newState(0, 1)); expect(advice(g).text).toBe(''); g.s.stage = 1; expect(advice(g).text).not.toBe(''); });
});
describe('Simulation und Spiel rechnen gleich', () => {
  const builds: Record<string, Record<string, number>> = {
    leer: {}, sog: { s2: 10, s3: 8, s5: 5 }, serie: { e1: 20, e2: 8 }, wellen: { s7: 6, s9: 5 }, splitter: { e5: 6, e6: 12 }, perlen: { e7: 12 }, bruch: { s8: 8 },
    voll: { s2: 10, s3: 8, e1: 20, e2: 8, s5: 5, s7: 6, s9: 5, e5: 6, e6: 12, e7: 12, s8: 8, s6: 5, e3: 12, e8: 10, w1: 1, w1a: 8 },
  };
  const make = (skills: Record<string, number>, st: number): Game => { const g = new Game(newState(0, 1)); g.s.stage = st; g.s.mass = d(10).pow(stage(st).lg + 0.4 * (stage(st + 1).lg - stage(st).lg)); g.s.skills = { ...skills }; g.refresh(); return g; };
  for (const [name, sk] of Object.entries(builds)) it('echtes Feld gegen Formel: ' + name, () => {
    for (const st of [2, 5]) { let r = 0; for (const seed of [1, 2]) r += measure(make(sk, st), 120, seed) / make(sk, st).activeUnits() / 2; expect(r).toBeGreaterThan(0.8); expect(r).toBeLessThan(1.3); }
  });
  it('aktiv bleibt mit jedem Aufbau etwa dreimal so schnell wie AFK', () => {
    const ratio = (sk: Record<string, number>): number => { const g = make(sk, 6); return (g.activeUnits() + g.passiveUnits()) / g.passiveUnits(); };
    expect(ratio({})).toBeCloseTo(3, 5); expect(ratio(builds.voll!)).toBeLessThan(4.2);
    const ruhe = { r1: 10, r2: 10, r4: 10 }; expect(ratio(ruhe)).toBeGreaterThan(2.2); expect(ratio({ ...ruhe, w2: 1, w2a: 8 })).toBeGreaterThan(1.7);
  });
});
describe('Tempo im ersten Run', () => {
  const { log } = firstRun(90);
  it('lässt jede frühe Stufe erleben', () => { const t = log.stage.map((s) => s.active / 60); expect(t[0]).toBeGreaterThan(2); for (let i = 1; i < 6; i++) { expect(t[i]! - t[i - 1]!).toBeGreaterThan(3); expect(t[i]! - t[i - 1]!).toBeLessThan(22); } });
  it('hat nie mehr als 5 Minuten bis zum nächsten Kauf', () => { expect(log.maxGap).toBeLessThan(300); });
});
