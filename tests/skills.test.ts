import { describe, expect, it } from 'vitest';
import { SKILLS } from '../src/core/data/skills';
import { Game } from '../src/core/game';
import { d } from '../src/core/num';
import { newState } from '../src/core/state';
import { firstRun } from '../src/sim/sim';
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
describe('Tempo im ersten Run', () => {
  const { log } = firstRun(90);
  it('lässt jede frühe Stufe erleben', () => { const t = log.stage.map((s) => s.active / 60); expect(t[0]).toBeGreaterThan(2); for (let i = 1; i < 6; i++) { expect(t[i]! - t[i - 1]!).toBeGreaterThan(3); expect(t[i]! - t[i - 1]!).toBeLessThan(22); } });
  it('hat nie mehr als 5 Minuten bis zum nächsten Kauf', () => { expect(log.maxGap).toBeLessThan(300); });
});
