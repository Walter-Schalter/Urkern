import { describe, expect, it } from 'vitest';
import { GROESSEN, MUTATIONEN, NEBEL, SELTEN } from '../src/core/data/welt';
import { WELTEN, WELT } from '../src/core/data/welten';
import { Game } from '../src/core/game';
import { lg } from '../src/core/num';
import { Rng } from '../src/core/rng';
import { deserialize, serialize } from '../src/core/save';
import { newState } from '../src/core/state';
import { ablegen, albumBonus, chanceGroesse, chanceSelten, staerke, wertvoll, ziehe } from '../src/core/welten';

const spiel = (st = 6, seed = 1): Game => { const s = newState(0, seed); s.stage = s.bestStage = st; s.mass = s.mass.add(1e6); return new Game(s); };
describe('Welten', () => {
  it('haben eindeutige Schlüssel, Namen und Texte', () => {
    expect(new Set(WELTEN.map((w) => w.id)).size).toBe(WELTEN.length); expect(new Set(WELTEN.map((w) => w.name.toLowerCase())).size).toBe(WELTEN.length);
    for (const w of WELTEN) { expect(w.text.length, w.id).toBeGreaterThan(8); expect(w.text.length, w.id).toBeLessThan(110); expect(SELTEN[w.selten], w.id).toBeTruthy(); }
    expect(MUTATIONEN.filter((m) => !m.geheim).length).toBeGreaterThanOrEqual(10); expect(new Set(MUTATIONEN.map((m) => m.id)).size).toBe(MUTATIONEN.length); expect(NEBEL.reduce((a, n) => a + n.w, 0)).toBeCloseTo(100);
  });
  it('fallen so oft, wie es im Spiel steht', () => {
    const g = spiel(), z = new Rng(9), n = 30000, gr = GROESSEN.map(() => 0); let mut = 0;
    for (let i = 0; i < n; i++) { const f = ziehe(g.s, z, g.glueck()); gr[f.g]!++; if (f.m.length) mut++; }
    chanceGroesse(1).forEach((p, i) => expect(Math.abs(gr[i]! / n - p)).toBeLessThan(0.012)); expect(mut / n).toBeGreaterThan(0.065); expect(mut / n).toBeLessThan(0.1);
    const a = chanceSelten(1), b = chanceSelten(3); expect(a.reduce((x, y) => x + y)).toBeCloseTo(1); expect(b[4]! / a[4]!).toBeGreaterThan(1.8);
  });
  it('kennen keine langen Pechsträhnen', () => {
    for (let seed = 1; seed < 12; seed++) { const g = spiel(6, seed), z = new Rng(seed * 31); let pech = 0, max = 0; for (let i = 0; i < 3000; i++) { if (ziehe(g.s, z, g.glueck()).m.length) pech = 0; else max = Math.max(max, ++pech); } expect(max).toBeLessThan(30); }
  });
  it('stapeln Gleiches, lösen Lieblinge und verlieren nichts', () => {
    const g = spiel(), s = g.s, w = WELTEN[0]!.id; s.nebel = [0, 0, 0]; for (let i = 0; i < 5; i++) ablegen(s, { w, g: 1, m: [] }); expect(s.welten.length).toBe(1); expect(s.album[w]!.n).toBe(5);
    g.beste(); expect(s.umlauf.length).toBe(Math.min(5, g.plaetze())); const l = g.liebling(s.welten[0]!.i), alle = (): number => s.welten.reduce((a, x) => a + x.n, 0); expect(alle()).toBe(5); expect(s.welten.find((x) => x.i === l)!.f).toBe(true);
    for (const id of s.umlauf) expect(s.welten.some((x) => x.i === id)).toBe(true);
    const vor = staerke(s.welten.find((x) => x.i === l)!), rest = g.uebrig(5, l), n = rest.reduce((a, x) => a + x.n, 0); g.krache(l, rest); expect(alle()).toBe(5 - n); expect(staerke(s.welten.find((x) => x.i === l)!)).toBeGreaterThan(vor);
  });
  it('schützen Lieblinge und Seltenes beim Verkaufen und Krachen', () => {
    const g = spiel(), s = g.s, z = new Rng(4); for (let i = 0; i < 400; i++) ablegen(s, ziehe(s, z, g.glueck(2))); g.beste(); const schutz = s.welten.filter(wertvoll).reduce((a, x) => a + x.n, 0), f = g.liebling(s.welten.find((x) => !wertvoll(x))!.i), vor = s.matter;
    g.verkaufe(g.uebrig(5)); expect(s.matter.gt(vor)).toBe(true); expect(s.welten.some((x) => x.i === f)).toBe(true); expect(s.welten.filter(wertvoll).reduce((a, x) => a + x.n, 0)).toBe(schutz + 1); expect(s.umlauf.length).toBe(g.plaetze());
    for (const id of s.umlauf) expect(s.umlauf.filter((i) => i === id).length).toBeLessThanOrEqual(s.welten.find((x) => x.i === id)!.n);
    g.verkaufe([{ x: s.welten.find((x) => x.i === f)!, n: 1 }]); expect(s.welten.some((x) => x.i === f)).toBe(true);
  });
  it('setzen ein, tauschen das Schwächste und melden, wenn es besser geht', () => {
    const g = spiel(), s = g.s, z = new Rng(8); for (let i = 0; i < 60; i++) ablegen(s, ziehe(s, z, g.glueck())); expect(g.besser()).toBe(true); g.beste(); expect(g.besser()).toBe(false); const w = g.welt;
    const frei = s.welten.find((x) => !s.umlauf.includes(x.i))!; expect(g.setze(frei.i, true)).toBe(true); expect(s.umlauf.length).toBe(g.plaetze()); expect(g.welt).toBeLessThanOrEqual(w); expect(g.setze(frei.i, false)).toBe(true); expect(s.umlauf.includes(frei.i)).toBe(false); g.beste(); expect(g.welt).toBeCloseTo(w);
  });
  it('heben den Ertrag aktiv und in Ruhe gleich stark, das Album gibt Kraft für immer', () => {
    const g = spiel(), a = g.matterPerMass(), k = g.kraftLg(); g.s.nebel = [40, 0, 0]; while (g.oeffne()); expect(lg(g.matterPerMass()) - lg(a)).toBeCloseTo(Math.log10(1 + g.welt)); expect(g.welt).toBeGreaterThan(0); expect(g.kraftLg()).toBeGreaterThan(k); const b = albumBonus(g.s); g.verkaufe(g.uebrig(5)); expect(albumBonus(g.s)).toBe(b);
  });
  it('sammeln auch bei geschlossenem Spiel Nebel und bleiben im Spielstand', () => {
    const g = spiel(); g.s.nebel = [0, 0, 0]; const r = g.offline(8 * 3600); expect(r.nebel).toBeGreaterThan(20); expect(g.s.nebel.reduce((a, b) => a + b)).toBe(r.nebel); while (g.oeffne()); g.liebling(g.s.welten[0]!.i);
    const s = deserialize(serialize(g.s)); expect(s.welten).toEqual(g.s.welten); expect(s.umlauf).toEqual(g.s.umlauf); expect(s.album).toEqual(g.s.album); const h = new Game(s); expect(h.welt).toBeCloseTo(g.welt); for (const x of s.welten) expect(WELT[x.w]).toBeTruthy();
  });
});
import { FAM } from '../src/render/welten';
describe('Aussehen der Welten', () => {
  it('gibt es zu jeder Welt und umgekehrt', () => { const da = Object.entries(FAM).flatMap(([f, x]) => Object.keys(x.welten).map((w) => f + '.' + w)).sort(); expect(da).toEqual(WELTEN.map((w) => w.id).sort()); });
});
