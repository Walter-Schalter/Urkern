import { describe, expect, it } from 'vitest';
import { baseParams, botInput, canEat, coreRadius, Field, type FieldEvent, type FieldParams } from '../src/core/field';
import { Game } from '../src/core/game';
import { Rng } from '../src/core/rng';
import { newState } from '../src/core/state';

function play(p: FieldParams, sec: number, active: boolean, seed = 5): { units: number; n: number; ev: FieldEvent[]; f: Field } {
  const f = new Field(new Rng(seed)); f.populate(p);
  let units = 0, n = 0; const ev: FieldEvent[] = []; let inp = { on: active, dx: 1, dy: 0 };
  for (let k = 0; k < sec * 60; k++) {
    if (active && k % 15 === 0) inp = botInput(f, p);
    for (const e of f.step(1 / 60, inp, p)) { ev.push(e); if (e.t === 'absorb') { units += e.units; n++; } }
  }
  return { units: units / sec, n: n / sec, ev, f };
}

describe('Spielfeld', () => {
  it('liefert die Einheiten, mit denen die Simulation rechnet', () => {
    const g = new Game(newState(0, 1)); const base = g.activeUnits();
    for (const [reach, speed] of [[1, 1], [1.5, 1], [2, 1.2], [2.8, 1.4]] as const) {
      let u = 0; for (const growth of [0.1, 0.5, 0.9]) u += play({ ...baseParams(), reach, speed, growth }, 90, true).units / 3;
      const formula = base * reach ** 0.45 * speed;
      // Der Bot spielt etwas besser als ein Mensch: 1,0- bis 1,45-fach
      expect(u / formula).toBeGreaterThan(1); expect(u / formula).toBeLessThan(1.45);
    }
  });
  it('Schub und Eruption zählen schon Gegessenes nicht doppelt', () => {
    const p = { ...baseParams(), dash: true, eruption: true };
    for (const knopf of ['dash', 'erupt'] as const) {
      const f = new Field(new Rng(3)); f.populate(p); let ev: FieldEvent[] = []; for (let k = 0; k < 6000 && !ev.some((e) => e.t === 'absorb'); k++) ev = f.step(1 / 60, k % 15 ? { on: true, dx: 1, dy: 0 } : botInput(f, p), p);
      expect(ev.some((e) => e.t === 'absorb')).toBe(true); f.charge = 1; f.dashCd = 0; expect(f[knopf](p)).toBe(true); expect(f.events.some((e) => e.t === 'absorb')).toBe(false); expect(f.events.length).toBeGreaterThan(0);
    }
  });
  it('gibt aktiv mehrere Treffer pro Sekunde und treibt ohne Finger weiter', () => {
    expect(play(baseParams(), 60, true).n).toBeGreaterThan(3);
    const idle = play(baseParams(), 60, false).n; expect(idle).toBeGreaterThan(0.2); expect(idle).toBeLessThan(2);
  });
  it('lässt Größeres sanft abprallen und frisst es nie', () => {
    const r = play({ ...baseParams(), growth: 0 }, 60, true);
    for (const e of r.ev) if (e.t === 'absorb') expect(e.it.sp !== '' || canEat(coreRadius(0) + 0.01, e.it.r)).toBe(true);
    const f = new Field(new Rng(2)), p = baseParams(); const big = f.make(4, 3, 0); big.vx = big.vy = 0;
    let hit = 0; for (let i = 0; i < 90; i++) for (const e of f.step(1 / 60, { on: true, dx: 1, dy: 0 }, p)) if (e.t === 'bounce') hit++;
    expect(hit).toBeGreaterThan(0); expect(Math.hypot(big.x - f.x, big.y - f.y)).toBeGreaterThan(big.r * 0.9);
  });
  it('Serie klingt weich ab statt abzubrechen', () => {
    const p = baseParams(), f = new Field(new Rng(1)); f.heat = 60; f.sinceEat = 0; let prev = f.heat;
    for (let i = 0; i < 300; i++) { f.items = []; f.step(1 / 60, { on: false, dx: 0, dy: 0 }, { ...p, spawn: 0 }); expect(prev - f.heat).toBeLessThan(0.5); prev = f.heat; }
    expect(f.heat).toBeGreaterThan(10); expect(f.heat).toBeLessThan(40);
  });
  it('belohnt eine ganze Perlenschnur', () => {
    const p = { ...baseParams(), perlen: true, reach: 1.6 }, f = new Field(new Rng(3)); f.halfW = 5; let done = 0, starts = 0, seen = 0;
    let inp = { on: true, dx: 1, dy: 0 };
    for (let k = 0; k < 60 * 180; k++) {
      const pearls = f.items.filter((i) => i.sp === 'perle' && i.caught === 0); const near = pearls.sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0];
      if (near) { const d = Math.hypot(near.x - f.x, near.y - f.y); inp = { on: true, dx: (near.x - f.x) / d, dy: (near.y - f.y) / d }; } else if (k % 15 === 0) inp = botInput(f, p);
      if (f.strands.size > seen) starts++; seen = f.strands.size;
      for (const e of f.step(1 / 60, inp, p)) if (e.t === 'perle' && e.n <= 0) done++;
    }
    expect(starts).toBeGreaterThan(4); expect(done).toBeGreaterThan(3);
  });
  it('Eruption: laufende Serie lädt auf, die Ladung wartet und fängt dann viel auf einmal', () => {
    const p: FieldParams = { ...baseParams(), eruption: true };
    const { f } = play(p, 20, true); expect(f.erupt(p)).toBe(false); expect(f.charge).toBeGreaterThan(0.3); expect(f.charge).toBeLessThan(0.5);
    const inp = (): { on: boolean; dx: number; dy: number } => botInput(f, p); for (let k = 0; k < 60 * 40; k++) f.step(1 / 60, inp(), p); expect(f.charge).toBe(1);
    for (let k = 0; k < 60 * 60; k++) f.step(1 / 60, { on: false, dx: 0, dy: 0 }, p); expect(f.charge).toBe(1);
    expect(f.erupt(p)).toBe(true); expect(f.charge).toBe(0); expect(f.items.filter((i) => i.caught > 0).length).toBeGreaterThan(5);
  });
  it('der eigene Ring fängt auch mit viel Reichweite noch außerhalb des Sogs', () => {
    for (const reach of [1, 2.5]) { const p: FieldParams = { ...baseParams(), ring: true, reach }, f = new Field(new Rng(1)); expect(f.ringR(p)).toBeGreaterThan(f.reachR(p) + 0.5); }
  });
  it('bleibt mit allen Regeln stabil', () => {
    const p: FieldParams = { ...baseParams(), funkel: 0.2, dash: true, crack: true, ring: true, eruption: true, perlen: true, helpers: 4, chain: true, births: true, current: true, lens: true, portal: true, reach: 2.5, growth: 1 };
    const r = play(p, 60, true); r.f.charge = 1; expect(r.f.erupt(p)).toBe(true); expect(r.f.dash(p)).toBe(true);
    expect(r.f.items.length).toBeLessThan(260); for (const i of r.f.items) expect(Number.isFinite(i.x + i.y + i.r)).toBe(true);
    expect(r.ev.some((e) => e.t === 'break')).toBe(true);
  });
});
