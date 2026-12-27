import { describe, expect, it } from 'vitest';
import { SKILLS } from '../src/core/data/skills';
import { Game } from '../src/core/game';
import { d, lg } from '../src/core/num';
import { Field } from '../src/core/field';
import { Rng } from '../src/core/rng';
import { newState } from '../src/core/state';
import { measure } from '../src/sim/fieldbot';
import { firstRun, PLAYERS, Sim } from '../src/sim/sim';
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
  const make = (skills: Record<string, number>, st: number, at = 0.4): Game => { const g = new Game(newState(0, 1)); g.s.stage = st; g.s.mass = d(10).pow(stage(st).lg + at * (stage(st + 1).lg - stage(st).lg)); g.s.skills = { ...skills }; g.refresh(); return g; };
  for (const [name, sk] of Object.entries(builds)) it('echtes Feld gegen Formel: ' + name, () => {
    for (const st of [2, 5, 7, 8, 9]) for (const at of [0.08, 0.4, 0.85]) { let r = 0; for (const seed of [1, 2]) r += measure(make(sk, st, at), 120, seed) / make(sk, st, at).activeUnits() / 2; expect(r, `Stufe ${st} bei ${at}`).toBeGreaterThan(0.8); expect(r, `Stufe ${st} bei ${at}`).toBeLessThan(1.25); }
  }, 30000);
  it('beide Wege lohnen sich: Jäger aktiv, Träumer in Ruhe', () => {
    for (const [a, b] of [[0, 0], [4, 3], [8, 10]] as const) {
      const w = (id: string): [number, number, number, number] => { const g = make({ ...builds.voll, w1: 0, w1a: 0, [id]: 1, [id + 'a']: a, [id + 'b']: b }, 6), m = g.unitMass().toNumber(), k = g.matterPerMass().toNumber(); return [g.activeUnits() * m, g.activeUnits() * m * k, g.passiveUnits() * m, g.passiveUnits() * m * k]; };
      const j = w('w1'), t = w('w2'); for (const i of [0, 1]) expect(j[i]! / t[i]!).toBeGreaterThan(1.08); for (const i of [2, 3]) expect(t[i]! / j[i]!).toBeGreaterThan(1.08);
    }
  });
  it('über ganze Tage: Träumer für AFK, Jäger für langes Spielen', () => {
    const ertrag = (p: number, weg: 'w1' | 'w2', days: number): number => { const s = new Sim(); s.ohneKnall = true; s.g.nebelRate = () => 0; /* Zufallsfunde schwanken stärker als der Unterschied der Wege, hier zählt nur der Weg */ s.days({ ...PLAYERS[p]!, weg }, days, 4); return lg(s.g.s.runMatter); };
    for (const days of [2, 5]) { expect(ertrag(0, 'w2', days), `AFK ${days} Tage`).toBeGreaterThan(ertrag(0, 'w1', days)); expect(ertrag(2, 'w1', days), `intensiv ${days} Tage`).toBeGreaterThan(ertrag(2, 'w2', days)); }
    const am_stueck = (weg: 'w1' | 'w2'): number => { const s = new Sim(); s.ohneKnall = true; s.g.nebelRate = () => 0; s.weg = weg; s.play(3 * 3600, 4); return lg(s.g.s.runMatter); }; expect(am_stueck('w1')).toBeGreaterThan(am_stueck('w2'));
  }, 30000);
  it('aktiv ist mit jedem Aufbau und Weg grob dreimal so schnell wie AFK', () => {
    const ratio = (sk: Record<string, number>): number => { const g = make(sk, 6); return (g.activeUnits() + g.passiveUnits()) / g.passiveUnits(); };
    expect(ratio({})).toBeCloseTo(3, 5); const ruhe = { r1: 10, r2: 10, r4: 10 };
    for (const sk of [...Object.values(builds), ruhe, { ...ruhe, w2: 1, w2a: 8, w2b: 5 }, { ...builds.voll, ...ruhe }, { w1: 1, w1a: 8 }]) { expect(ratio(sk)).toBeGreaterThan(2.4); expect(ratio(sk)).toBeLessThan(3.6); }
  });
  it('offen ohne Finger bringt gleich viel wie geschlossen', () => {
    for (const sk of [builds.leer!, builds.sog!, builds.wellen!, builds.voll!]) {
      const g = make(sk, 5), f = new Field(new Rng(4)), p = g.fieldParams(); f.populate(p); let got = 0; const sec = 240;
      const start = g.s.mass, m0 = g.s.runMatter; let soll = 0;
      for (let k = 0; k < sec * 30; k++) {
        for (const e of f.step(1 / 30, { on: false, dx: 0, dy: 0 }, p)) if (e.t === 'absorb') g.eat(e.units, e.it.sp || (e.it.data === 9 ? 'bruch' : ''), e.schatz, true);
        soll += g.unitMass().mul(g.passiveUnits() / 30).mul(g.matterPerMass()).toNumber(); g.tick(1 / 30, 0); g.s.mass = start; g.s.stage = 5;
      }
      got = g.s.runMatter.sub(m0).toNumber(); expect(got / soll).toBeGreaterThan(0.95); expect(got / soll).toBeLessThan(1.15);
    }
  });
});
describe('Tempo im ersten Run', () => {
  const { log } = firstRun(90);
  it('lässt jede frühe Stufe erleben', () => { const t = log.stage.map((s) => s.active / 60); expect(t[0]).toBeGreaterThan(2); for (let i = 1; i < 6; i++) { expect(t[i]! - t[i - 1]!).toBeGreaterThan(3); expect(t[i]! - t[i - 1]!).toBeLessThan(22); } });
  it('hat nie mehr als 5 Minuten bis zum nächsten Kauf', () => { expect(log.maxGap).toBeLessThan(300); });
});
