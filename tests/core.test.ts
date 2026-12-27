import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { d, fmt, fmtTime } from '../src/core/num';
import { Game } from '../src/core/game';
import { advice } from '../src/core/goal';
import { deserialize, elapsed, fromText, SaveError, serialize, toText } from '../src/core/save';
import { newState } from '../src/core/state';
import { stage, stageAt, STAGES } from '../src/core/data/stages';

describe('Zahlen', () => {
  it('zeigt kurz und lesbar an', () => {
    expect(fmt(0)).toBe('0'); expect(fmt(9.96)).toBe('10,0'); expect(fmt(999.9)).toBe('999'); expect(fmt(1234)).toBe('1,23 Tsd');
    expect(fmt(999999)).toBe('999 Tsd'); expect(fmt(1e6)).toBe('1,00 Mio'); expect(fmt(d('1.5e40'))).toBe('1,50e40'); expect(fmt(d('9.999e50'))).toBe('1,00e51');
    expect(fmt(d('1e2000000'))).toBe('e2,00 Mio'); expect(fmtTime(3700)).toBe('1 h 2 min');
  });
});
describe('Stufen', () => {
  it('steigen streng an und gehen endlos weiter', () => {
    expect(STAGES).toHaveLength(16); const names = new Set<string>();
    for (let i = 0; i < 200; i++) { expect(stage(i + 1).lg).toBeGreaterThan(stage(i).lg); expect(stageAt(stage(i).lg + 1e-6)).toBe(i); names.add(stage(i).name); }
    expect(names.size).toBe(200);
  });
});
describe('Spielstand', () => {
  it('übersteht Speichern und Laden, auch mit riesigen Zahlen', () => {
    const s = newState(1000, 7); s.mass = d('3.25e4567'); s.matter = d(12.5); s.tips = ['a'];
    const r = deserialize(fromText(toText(serialize(s)))); expect(r).toEqual(s); expect(r.mass.eq(s.mass)).toBe(true);
  });
  it('erkennt Beschädigung', () => {
    const t = serialize(newState(1, 1)); expect(() => deserialize(t.slice(0, -5))).toThrow(SaveError); expect(() => deserialize('Quatsch')).toThrow(SaveError);
    expect(() => deserialize(t.replace('"stage":0', '"stage":9'))).toThrow(SaveError);
  });
  it('ergänzt fehlende Felder', () => { const s = newState(1, 1) as unknown as Record<string, unknown>; delete s.stats; expect(deserialize(serialize(s as never)).stats.eaten).toBe(0); });
  it('lädt Stände aus jeder früheren Version', () => {
    const files = readdirSync('tests/fixtures').filter((f) => f.endsWith('.txt')); expect(files.length).toBeGreaterThan(0);
    expect(files).toContain('v3.txt'); expect(deserialize(readFileSync('tests/fixtures/v3.txt', 'utf8')).stufeT).toBe(77); expect(deserialize(readFileSync('tests/fixtures/v1.txt', 'utf8')).stufeT).toBe(180);
    const v4 = deserialize(readFileSync('tests/fixtures/v4.txt', 'utf8')); expect(v4.nebel).toEqual([2, 1, 0]); expect(v4.welten.map((x) => [x.w, x.g, x.n, x.m.length])).toEqual([['eis.frostauge', 1, 2, 0], ['eis.frostauge', 3, 1, 1]]); expect(v4.umlauf).toEqual([1, 2]);
    expect([v4.sterne, v4.urknalle, v4.dauer, v4.run.p, v4.auto.urknall]).toEqual([{}, 0, 0, 0, 0]); const v5 = deserialize(readFileSync('tests/fixtures/v5.txt', 'utf8')); expect([v5.sterne, v5.urkraft.toNumber(), v5.dauer, v5.urknalle, v5.auto.urknall, v5.wege, v5.rekord, v5.run.p]).toEqual([{ a0: 3, b0: 1, b6: 1 }, 42, 1.25, 3, 2, ['w2'], 11.5, 1.4]);
    expect(v5.rausch).toEqual({ lad: 0, n: 0, gold: 0, brocken: 0 }); expect(deserialize(readFileSync('tests/fixtures/v6.txt', 'utf8')).rausch).toEqual({ lad: 0.4, n: 7, gold: 2, brocken: 0 }); expect(deserialize(readFileSync('tests/fixtures/v7.txt', 'utf8')).rausch).toEqual({ lad: 0.4, n: 7, gold: 2, brocken: 2 });
    for (const f of files) { const s = deserialize(readFileSync('tests/fixtures/' + f, 'utf8')); expect(s.stats.eaten).toBe(321); expect(s.matter.toNumber()).toBe(4567.5); expect(s.stage).toBe(2); expect(s.skills).toEqual(f === 'v1.txt' ? {} : { ur: 1, s1: 3 }); expect(s.stau.toNumber()).toBe(f === 'v1.txt' ? 0 : 1234); }
  });
  it('hebt späte alte Stände auf die neuen Schwellen, die Stufe bleibt', () => { const s = deserialize(readFileSync('tests/fixtures/spaet/v4-stern.txt', 'utf8')); expect(s.stage).toBe(9); expect(s.bestStage).toBe(9); const g = new Game(s); expect(g.progress()).toBeGreaterThanOrEqual(0); expect(g.progress()).toBeLessThan(0.01); expect(advice(g).panel).toBe('urknall'); const vor = g.urFaktor(); expect(vor).toBeGreaterThan(3); g.urknall(); expect(g.s.bestStage).toBe(9); expect(g.kraftLg()).toBeGreaterThan(0.4); });
  it('verkraftet falsche Uhren', () => { expect(elapsed(5000, 1000)).toBe(0); expect(elapsed(NaN, 1)).toBe(0); expect(elapsed(0, 10_000)).toBe(10); });
});
describe('AFK', () => {
  it('überspringt keine noch nie erlebte Stufe und verliert nichts', () => {
    for (const [min, h] of [[1, 1], [3, 8], [10, 8], [10, 24 * 30]] as const) {
      const g = new Game(newState(0, 1)); for (let i = 0; i < min * 60; i++) { g.gain(g.activeUnits()); g.tick(1, 1); }
      const from = g.s.bestStage, m = g.s.mass.add(g.s.stau), rep = g.offline(h * 3600); expect(g.s.bestStage).toBe(from); expect(rep.matter.gt(0)).toBe(true);
      const all = g.s.mass.add(g.s.stau).sub(m); expect(all.div(rep.matter).toNumber()).toBeCloseTo(1, 5);
      // Danach fließt es ein: jede Stufe einzeln, keine schneller als etwa zwei Minuten
      g.drain(); let last = 0, n = 0; for (let t = 0; t < 1200 && g.s.stau.gt(0); t++) { g.gain(g.activeUnits(), true); g.tick(1, 1); for (const e of g.drain()) if (e.t === 'stage') { expect(e.to - e.from).toBe(1); if (n++) expect(t - last).toBeGreaterThan(140); last = t; } }
      if (h >= 8) expect(n).toBeGreaterThan(0);
    }
  });
  it('bringt ein Drittel der aktiven Rate, ohne Obergrenze', () => {
    const run = (sw: boolean): number => { const g = new Game(newState(0, 1)); for (let i = 0; i < 600; i++) { if (sw) g.gain(g.activeUnits()); g.tick(1, sw ? 1 : 0); } return g.s.mass.toNumber(); };
    // Masse wächst überlinear, daher über die Rate vergleichen
    const g = new Game(newState(0, 1)); expect((g.passiveUnits() + g.activeUnits()) / g.passiveUnits()).toBeCloseTo(3, 5); expect(run(true)).toBeGreaterThan(run(false) * 3);
    const a = new Game(newState(0, 1)), b = new Game(newState(0, 1)); a.offline(3600); b.offline(360000); expect(b.s.matter.div(a.s.matter).toNumber()).toBeGreaterThan(100);
  });
  it('bringt auch mit angestauter Masse offen gleich viel wie geschlossen', () => {
    for (const h of [8, 168, 8760]) {
      const g = new Game(newState(0, 1)); for (let i = 0; i < 600; i++) { g.gain(g.activeUnits(), true); g.tick(1, 1); } g.offline(h * 3600); expect(g.s.stau.gt(0)).toBe(true);
      const a = new Game(deserialize(serialize(g.s))), b = new Game(deserialize(serialize(g.s))), m = g.s.runMatter; a.offline(600); for (let i = 0; i < 600; i++) b.tick(1, 0);
      expect(a.s.runMatter.sub(m).div(b.s.runMatter.sub(m)).toNumber()).toBeGreaterThan(0.93); expect(a.s.runMatter.sub(m).div(b.s.runMatter.sub(m)).toNumber()).toBeLessThan(1.07);
    }
  });
  it('lässt eine eben betretene neue Stufe nicht durch Abwesenheit vorbeiziehen', () => {
    const g = new Game(newState(0, 1)); while (g.s.stage < 3) { g.gain(g.activeUnits() * 0.5, true); g.tick(0.5, 1); } g.offline(3600); expect(g.s.stage).toBe(3); expect(g.progress()).toBeLessThan(0.1);
    let t = 0; while (g.s.stage === 3) { g.gain(g.activeUnits() * 0.5, true); g.tick(0.5, 1); t += 0.5; } expect(t).toBeGreaterThan(130);
  });
  it('steigt nie hinter einem offenen Menü auf und holt es danach nach', () => {
    const g = new Game(newState(0, 1)); for (let i = 0; i < 380; i++) { g.gain(g.activeUnits(), true); g.tick(1, 1); } g.offline(9 * 3600); const n = g.s.stage, all = g.s.mass.add(g.s.stau);
    g.hold = true; for (let i = 0; i < 600; i++) g.tick(1, 0); expect(g.s.stage).toBe(n); expect(g.s.mass.add(g.s.stau).gt(all)).toBe(true);
    g.hold = false; let t = 0; while (g.s.stage === n && t < 60) { g.tick(0.5, 0); t += 0.5; } expect(g.s.stage).toBe(n + 1); expect(t).toBeLessThan(15);
  });
  it('schenkt durch Neuladen keinen Fortschritt', () => {
    const g = new Game(newState(0, 1)); for (let i = 0; i < 300; i++) { g.gain(g.activeUnits(), true); g.tick(1, 1); } g.offline(72 * 3600); while (g.s.stage < 3) g.tick(1, 0); g.tick(1, 0);
    let s = serialize(g.s); const p = g.progress(); for (let i = 0; i < 60; i++) { const q = new Game(deserialize(s)); q.tick(0.016, 0); s = serialize(q.s); } expect(new Game(deserialize(s)).progress() - p).toBeLessThan(0.02);
  });
  it('stimmt geschlossen und offen überein', () => {
    const a = new Game(newState(0, 1)), b = new Game(newState(0, 1)); a.offline(1800); for (let i = 0; i < 1800; i++) b.tick(1); expect(a.s.matter.div(b.s.matter).toNumber()).toBeCloseTo(1, 1);
    a.offline(-5); a.offline(NaN); expect(a.s.tTotal).toBe(1800);
  });
});
