import { describe, expect, it } from 'vitest';
import { baseParams, botInput, canEat, coreRadius, Field, type FieldEvent, type FieldParams } from '../src/core/field';
import { Game } from '../src/core/game';
import { Rng } from '../src/core/rng';
import { newState } from '../src/core/state';
import { stage } from '../src/core/data/stages';
import { d } from '../src/core/num';
import { measure } from '../src/sim/fieldbot';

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
describe('Rausch', () => {
  const p: FieldParams = { ...baseParams(), rausch: true, laden: 30 };
  const bis = (f: Field, t: FieldEvent['t'], sec: number, q = p, on = true): FieldEvent | undefined => { let inp = botInput(f, q); for (let k = 0; k < sec * 60; k++) { if (k % 15 === 0) inp = botInput(f, q); const e = f.step(1 / 60, { ...inp, on }, q).find((x) => x.t === t); if (e) return e; } return undefined; };
  it('lädt sich mit laufender Serie auf, frisst dann auch Riesen und endet mit einer Belohnung', () => {
    const f = new Field(new Rng(4)); f.populate(p); expect(bis(f, 'rausch', 60)).toBeTruthy(); expect(f.lad).toBe(0); expect(f.kann(3)).toBe(true);
    let riesen = 0, sek = 0, ende: FieldEvent | undefined; const vor = f.serieBonus({ ...p, serieMax: 0 });
    while (!ende && sek < 20) { sek += 1 / 60; for (const e of f.step(1 / 60, botInput(f, p), p)) { if (e.t === 'absorb' && e.it.k === 4) riesen++; if (e.t === 'rauschEnde') ende = e; } }
    expect(sek).toBeGreaterThan(7); expect(sek).toBeLessThan(9); expect(riesen).toBeGreaterThan(0); expect(ende && ende.t === 'rauschEnde' && ende.units).toBeGreaterThan(1); expect(vor).toBe(1);
    expect(f.kann(3)).toBe(false); expect(f.items.filter((i) => i.sp === 'gold').length).toBeGreaterThan(5); for (const i of f.items) expect(Number.isFinite(i.x + i.y + i.vx)).toBe(true);
  });
  it('beginnt nie ohne Finger und wartet hinter Menüs, ohne dass etwas verloren geht', () => {
    const f = new Field(new Rng(4)); f.populate(p); f.lad = 1; expect(bis(f, 'rausch', 30, p, false)).toBeUndefined(); expect(f.lad).toBe(1); f.pause = true; expect(bis(f, 'rausch', 5)).toBeUndefined();
    f.pause = false; expect(bis(f, 'rausch', 10)).toBeTruthy(); f.pause = true; const t = f.rauschT; bis(f, 'rauschEnde', 20); expect(f.rauschT).toBe(t); f.pause = false; expect(bis(f, 'rauschEnde', 9)).toBeTruthy();
  });
  it('jeder Rausch in Folge hebt die Serie weiter, auch am Anschlag', () => {
    const f = new Field(new Rng(1)), w: number[] = []; f.heat = 200; for (const n of [0, 1, 2, 5, 10, 40]) { f.tief = n; w.push(f.serieBonus(p)); } for (let i = 1; i < w.length; i++) expect(w[i]! - w[i - 1]!).toBeGreaterThan(0.02);
    f.items = []; f.heat = 3; f.tief = 10; for (let i = 0; i < 60; i++) { const v = f.tief; f.items = []; f.step(1 / 60, { on: false, dx: 0, dy: 0 }, { ...p, spawn: 0 }); expect(v - f.tief).toBeLessThan(0.02); } // klingt sanft ab
  });
  it('der Goldbrocken braucht drei Treffer, gibt dann Gold und Ladung und geht nie verloren', () => {
    const q = { ...p, spawn: 0.3 }, f = new Field(new Rng(6)); f.populate(q); const b = f.spawnSpecial('brocken'); let n = 0, aus = 0, l0 = 0;
    for (let k = 0; k < 60 * 90 && !aus; k++) { const d = Math.hypot(b.x - f.x, b.y - f.y); expect(d).toBeLessThan(30); l0 = f.lad; for (const e of f.step(1 / 60, { on: true, dx: (b.x - f.x) / d, dy: (b.y - f.y) / d }, q)) if (e.t === 'gold') { n++; if (e.n <= 0) aus++; } }
    expect(aus).toBe(1); if (f.rauschT <= 0) expect(n).toBe(3); expect(f.lad >= Math.min(1, l0 + 0.3) || f.rauschT > 0).toBe(true); expect(f.count('brocken')).toBe(0); expect(f.count('gold')).toBeGreaterThan(5);
    f.spawnSpecial('brocken'); f.zoomOut(q); expect(f.count('brocken')).toBe(1); for (let k = 0; k < 60 * 40; k++) f.step(1 / 60, { on: true, dx: 1, dy: 0 }, { ...q, rausch: false }); expect(f.count('brocken')).toBe(1);
  });
  it('ruht im Menü samt Beute, und der Goldbrocken bleibt immer eine Jagd', () => {
    const f = new Field(new Rng(4)); f.populate(p); f.lad = 1; expect(bis(f, 'rausch', 10)).toBeTruthy(); bis(f, 'rauschEnde', 2); f.pause = true; const vor = (f as unknown as { beute: number }).beute;
    for (let k = 0; k < 60 * 60; k++) f.step(1 / 60, { on: false, dx: 0, dy: 0 }, p); expect((f as unknown as { beute: number }).beute).toBe(vor); expect(f.kann(9)).toBe(false); expect(f.restLad()).toBeGreaterThan(0.35); f.pause = false; expect(f.kann(9)).toBe(true);
    const q = { ...p, rausch: false }, h = new Field(new Rng(3)); h.populate(q); const b = h.spawnSpecial('brocken'); b.x = h.x + 1.5; b.y = h.y; h.wave(9, true); expect(b.caught).toBe(0);
    b.hits = 1; h.zoomOut(q); expect(h.gejagt()).toBe(2); const c = h.items.find((x) => x.sp === 'brocken')!; c.prall = 40; c.age = 41; c.x = h.x + 99; h.step(1 / 60, { on: false, dx: 0, dy: 0 }, q); expect(c.age - c.prall).toBeGreaterThan(0.45);
    h.pause = true; c.x = h.x + 0.1; c.y = h.y; for (let k = 0; k < 60; k++) { c.x = h.x + 0.1; c.y = h.y; h.step(1 / 60, { on: false, dx: 0, dy: 0 }, q); } expect(c.hits).toBe(1);
  });
  it('alle 500 Dinge einer Serie zieht ein Schauer durch', () => {
    const q = { ...p, rausch: false, schauer: true }, f = new Field(new Rng(2)); f.populate(q); f.serieN = 495; f.heat = 40; expect(bis(f, 'schauer', 20, q)).toBeTruthy(); let n = 0; const da = new Set<number>(); for (let k = 0; k < 60 * 4; k++) { f.step(1 / 60, botInput(f, q), q); for (const i of f.items) if (i.data === 7) da.add(i.id); } n = da.size; expect(n).toBeGreaterThan(20);
  });
  it('Anzeige, Formel und echtes Feld stimmen mit Rausch, Gold und Schauer überein', () => {
    for (const st of [1, 4, 7, 10]) { const s = newState(0, 1); s.stage = s.bestStage = st; s.mass = d(10).pow(stage(st).lg + 0.45 * (stage(st + 1).lg - stage(st).lg)); s.skills = { ur: 1, s2: 4, s3: 3, e1: 5, e2: 3 }; const g = new Game(s), r = (measure(g, 156, 1) + measure(g, 156, 2)) / 2 / g.activeUnits(); expect(r, 'Stufe ' + st).toBeGreaterThan(0.8); expect(r, 'Stufe ' + st).toBeLessThan(1.25); }
  }, 30000);
});
