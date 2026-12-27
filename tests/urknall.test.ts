import { describe, expect, it } from 'vitest';
import { STERN, STERNE } from '../src/core/data/sterne';
import { WELTEN } from '../src/core/data/welten';
import { SKILLS } from '../src/core/data/skills';
import { advice } from '../src/core/goal';
import { stage } from '../src/core/data/stages';
import { Game } from '../src/core/game';
import { d, lg } from '../src/core/num';
import { deserialize, serialize } from '../src/core/save';
import { newState } from '../src/core/state';
import { ablegen } from '../src/core/welten';
import { gewinnLg } from '../src/core/urknall';
import { measure } from '../src/sim/fieldbot';

const spiel = (sterne: Record<string, number> = {}, lgM = 10): Game => { const s = newState(0, 3); s.bestStage = 7; s.stage = 7; s.tActive = 5000; s.mass = d(10).pow(lgM); s.matter = d(5e8); s.sterne = { ...sterne }; s.skills = { ur: 1, s1: 9, w1: 1 }; for (let i = 0; i < 6; i++) ablegen(s, { w: WELTEN[i < 4 ? i : i * 20]!.id, g: 1 + (i % 4), m: i === 5 ? [4] : [] }); return new Game(s); };
const ALLE = Object.fromEntries(STERNE.map((k) => [k.id, k.max || 3]));
describe('Sternenhimmel', () => {
  it('hat genug Sterne mit neuen Regeln, alle erreichbar und mit dem Daumen zu treffen', () => {
    expect(STERNE.length).toBeGreaterThanOrEqual(80); expect(STERNE.filter((k) => k.regel).length).toBeGreaterThanOrEqual(50); expect(new Set(STERNE.map((k) => k.name)).size).toBe(STERNE.length); expect(STERNE.filter((k) => k.max === 0).length).toBeGreaterThanOrEqual(3);
    const da = new Set<string>(); for (let i = 0; i < STERNE.length; i++) for (const k of STERNE) if (!k.req.length || k.req.some((r) => da.has(r))) da.add(k.id); expect(da.size).toBe(STERNE.length);
    for (const a of STERNE) for (const b of STERNE) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y), a.id + ' ' + b.id).toBeGreaterThan(74);
  });
  it('kostet Urkraft, nie mehr als da ist, und bleibt beim Urknall', () => {
    const g = spiel(); expect(g.kaufStern('a0')).toBe(false); g.s.urkraft = d(1000); const p = g.sternPreis(STERN.a0!); expect(g.kaufStern('a0')).toBe(true); expect(g.s.urkraft.toNumber()).toBe(1000 - p.toNumber()); expect(g.kaufStern('a7')).toBe(false);
    g.urknall(); expect(g.hat('a0')).toBe(1);
  });
  it('jede Regel ändert etwas im Spiel', () => {
    const bild = (id: string): string => {
      const s = { ...ALLE }; if (id) delete s[id]; const g = spiel(s); g.s.urknalle = 5; g.s.wege = ['w2']; g.liebling(g.s.welten[0]!.i); g.beste(); g.s.stage = 1; const frueh = g.fieldParams(); g.s.stage = 7; g.refresh(); g.s.kennt = ['s1', 's2']; g.s.auto = { kauf: true, nebel: true, beste: true, verkauf: true, krach: true, weg: true, urknall: 1.5 }; const o: unknown[] = [frueh, g.fieldParams(), g.st, g.welt, g.expected(), g.matterLg(), g.wege(), g.mitPlaetze(), g.glueck(), g.urGewinn().toString(), g.nebelRate(1)];
      return JSON.stringify(o);
    };
    const voll = bild(''), still = STERNE.filter((k) => k.regel && bild(k.id) === voll).map((k) => k.id);
    // Diese wirken nur in Abläufen und werden unten oder in der Oberfläche geprüft
    expect(still.filter((x) => !['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'a10', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'd2', 'd6', 'd7', 'e6', 'e7', 'e8', 'f4', 'f6', 'f7', 'f8', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6'].includes(x))).toEqual([]);
  });
  it('trifft das echte Feld auch mit allen Sternen', () => {
    for (const st of [2, 5, 8]) { const g = spiel(ALLE); g.s.stage = st; g.s.mass = d(10).pow(stage(st).lg + 0.4 * (stage(st + 1).lg - stage(st).lg)); g.s.skills = {}; g.refresh(); const r = (measure(g, 100, 1) + measure(g, 100, 2)) / 2 / g.activeUnits() * (1 + g.st.echo) ** 0; expect(r, 'Stufe ' + st).toBeGreaterThan(0.75); expect(r, 'Stufe ' + st).toBeLessThan(1.3); }
  }, 30000);
});
describe('Sterne, die erst im Ablauf wirken', () => {
  const zug = (n: number, sterne: Record<string, number>, f: (g: Game) => number): [number, number] => { let a = 0, b = 0; for (let i = 0; i < n; i++) { const x = spiel(sterne), y = spiel(); x.rng.s = y.rng.s = 77 + i * 991; a += f(x); b += f(y); } return [a, b]; };
  it('Zeitraffer und Sphärenmusik', () => {
    const k = (id: Record<string, number>, n: number, t: number): number => { const g = spiel(id); g.s.run.n = n; g.s.run.t = t; return g.kraftLg(); }; expect(k({ a8: 1 }, 2, 10) - k({}, 2, 10)).toBeCloseTo(Math.log10(2)); expect(k({ a8: 1 }, 2, 400)).toBeCloseTo(k({}, 2, 400)); expect(k({ a8: 1 }, 1, 10)).toBeCloseTo(k({}, 1, 10));
    const m = (id: Record<string, number>): number => { const g = spiel(id); g.beste(); g.serie = 1; return g.matterLg(); }; expect(m({ d6: 1 })).toBeGreaterThan(m({}));
  });
  it('Wegweiser wählt nur eingeschaltet den alten Weg', () => { for (const an of [true, false]) { const g = spiel({ b5: 1 }); g.s.skills = { ur: 1, s1: 1, e1: 1, e2: 1, e4: 1 }; g.s.wege = ['w1']; g.s.auto.weg = an; g.tick(1, 1); expect(g.level('w1')).toBe(an ? 1 : 0); } });
  it('Schmelzer stärkt den Liebling, ohne Liebling verkauft der Händler', () => {
    for (const lieb of [true, false]) { const g = spiel({ b4: 1, b7: 1 }), s = g.s; for (let i = 0; i < 40; i++) ablegen(s, { w: WELTEN[0]!.id, g: 1, m: [] }); if (lieb) g.liebling(s.welten[1]!.i); s.auto.verkauf = s.auto.krach = true; for (let i = 0; i < 6; i++) g.tick(0.6, 1); expect(s.stats.gekracht > 0).toBe(lieb); expect(s.stats.verkauft > 0).toBe(!lieb); if (lieb) expect(s.welten.find((x) => x.f)!.k).toBeGreaterThan(0); }
  });
  it('Zwillingsnebel, Nachglühen und Ansteckung', () => {
    const [a, b] = zug(1, { e7: 1 }, (g) => { g.s.nebel = [200, 0, 0]; let n = 0; while (g.oeffne()) n++; return n; }); expect(b).toBe(200); expect(a).toBeGreaterThan(210);
    const [c, e] = zug(1, { e8: 1 }, (g) => { g.s.nebel = [0, 0, 0]; for (let i = 0; i < 200; i++) ablegen(g.s, { w: WELTEN[0]!.id, g: 1, m: [] }); const z = g.s.welten[1]!.i; g.krache(z, g.uebrig(1, z)); return g.nebelZahl; }); expect(e).toBe(0); expect(c).toBeGreaterThan(3);
    const [f, h] = zug(1, { f8: 1 }, (g) => { const x = ablegen(g.s, { w: WELTEN[0]!.id, g: 1, m: [1] }), z = g.s.welten.find((q) => !q.m.length)!; void x; return g.krache(z.i, g.s.welten.filter((q) => q.m.length).map((q) => ({ x: q, n: 1 })))!.m.length; }); expect([f, h]).toEqual([1, 0]);
  });
  it('Leuchtfeuer, Keimruf und Traumfänger', () => {
    const lauf = (g: Game): [number, number] => { let gut = 0, keim = 0; for (let i = 0; i < 6000; i++) { g.tick(5, 1); for (const e of g.drain()) if (e.t === 'nebel' && e.art > 0) gut++; else if (e.t === 'keim') keim++; } return [gut, keim]; }; const x = lauf(spiel({ f4: 1, f6: 1 })), y = lauf(spiel()); expect(x[0] / y[0]).toBeGreaterThan(1.4); expect(x[1] / y[1]).toBeCloseTo(2, 0);
    const [a, b] = zug(20, { g4: 1 }, (g) => { g.s.nebel = [0, 0, 0]; g.offline(200000); return g.s.nebel[1]! + g.s.nebel[2]!; }); expect(a).toBeGreaterThan(b * 1.5);
  });
  it('Tiefschlaf, Morgenlicht, Schlafwandler und Grenzgänger', () => {
    const weg = (st: Record<string, number>, sec: number): Game => { const g = spiel(st); g.offline(sec); return g; };
    const v = weg({ g1: 1 }, 7200).s.runMatter.div(weg({}, 7200).s.runMatter).toNumber(); expect(v).toBeGreaterThan(1.8); expect(v).toBeLessThan(2.6);
    expect(weg({ g2: 1 }, 7200).s.morgen).toBe(300); expect(weg({ g2: 1 }, 60).s.morgen).toBe(0); const m = weg({ g2: 1 }, 7200), u = m.activeUnits(); m.s.morgen = 0; expect(u / m.activeUnits()).toBeCloseTo(2);
    expect(Object.keys(weg({ g3: 1 }, 36000).s.skills).length).toBeGreaterThan(Object.keys(weg({}, 36000).s.skills).length + 5);
    const voll = (st: Record<string, number>): number => { const g = spiel(st, 12); g.s.dauer = 30; g.refresh(); g.s.stufeT = 0; g.offline(3e5); return g.progress(); }; expect(voll({ g5: 1 })).toBeGreaterThan(voll({}) + 0.01); expect(voll({ g5: 1 })).toBeLessThan(1);
  });
  it('Gedächtnis schenkt keinen Weg, bringt aber dessen Knoten zurück, sobald er gewählt ist', () => {
    const g = spiel({ a9: 1, a10: 1 }, 14); g.s.skills = { ur: 1, s1: 9, e1: 3, e2: 3, e4: 3, w1: 1, w1a: 4, w1b: 30 }; g.s.kennt = ['w2a', 'w2b']; g.urknall(); for (const id of ['w1', 'w1a', 'w1b', 'w2a', 'w2b']) expect(g.level(id), id).toBe(0); expect(g.level('s1')).toBe(5);
    g.s.stage = 6; g.s.matter = d(1e9); expect(g.buySkill('w1')).toBe(1); expect([g.level('w1a'), g.level('w1b'), g.level('w2a')]).toEqual([5, 5, 0]);
  });
  it('Prallfeder zahlt auf jeder Stufe', () => { for (const st of [2, 5, 8]) { const lohn = (sterne: Record<string, number>): number => { const g = spiel(sterne); g.s.stage = st; g.s.mass = d(10).pow(stage(st).lg + 0.4 * (stage(st + 1).lg - stage(st).lg)); g.s.skills = {}; g.refresh(); return measure(g, 80, 1) + measure(g, 80, 2) + measure(g, 80, 3); }; expect(lohn({ c6: 1 }) / lohn({}), 'Stufe ' + st).toBeGreaterThan(1.05); } }, 30000);
  it('Schalter sind nach dem Kauf aus', () => { const g = spiel(); g.s.urkraft = d(1e30); g.s.auto.kauf = true; g.s.sterne = { a0: 1, b0: 1 }; g.kaufStern('b1'); expect(g.s.auto.kauf).toBe(false); });
});
describe('Urknall', () => {
  it('der erste braucht gespielte Zeit, danach nie wieder', () => { const g = spiel({}, 16); g.s.tActive = 1800; expect(g.urBereit()).toBe(false); expect(advice(g).panel).not.toBe('urknall'); g.s.tActive = 4300; expect(g.urBereit()).toBe(true); g.s.tActive = 100; g.s.urknalle = 1; expect(g.urBereit()).toBe(true); });
  it('wird früher empfohlen, wenn der nächste Kauf weit weg ist', () => { let m = 2; const g = (x: number): Game => spiel({}, x); while (g(m).urFaktor() < 1.5) m += 0.05; const a = g(m); a.s.matter = d(0); a.s.skills = Object.fromEntries(SKILLS.map((k) => [k.id, k.max || 900])); a.refresh(); expect(a.urFaktor()).toBeLessThan(2.5); expect(a.bisKauf()).toBeGreaterThan(240); expect(a.urRat()).toBe(true); const b = g(m); b.s.skills = {}; b.refresh(); expect(b.urRat()).toBe(false); });
  it('wird in langen Runs leichter empfohlen', () => { const g = spiel({}, 14); g.s.run.active = 600; expect(g.urZiel()).toBeCloseTo(2.5); g.s.run.active = 3000; expect(g.urZiel()).toBeCloseTo(1.9); g.s.run.active = 9000; expect(g.urZiel()).toBeCloseTo(1.3); });
  it('schreibt Treibendes nur einmal gut', () => { const g = spiel({}, 14); g.s.nebel = [0, 0, 0]; g.treibt(2); g.treibt(2); g.urknall(); expect(g.s.nebel[2]).toBe(2); g.gefangen(2); expect(g.s.nebel[2]).toBe(2); });
  it('gibt erst ab dem Gesteinsplaneten und ab dem nötigen Faktor etwas, mehr Masse gibt immer mehr', () => {
    const g = spiel({}, 1); expect(g.urBereit()).toBe(false); expect(g.urknall()).toBeNull(); const h = spiel({}, 14); h.s.bestStage = 6; expect(h.urBereit()).toBe(false);
    for (const p of [0, 0.5, 5, 100]) { let v = -1; for (let m = 0; m < 400; m += 5) { const x = gewinnLg(m, p); expect(x).toBeGreaterThanOrEqual(v); expect(x).toBeLessThan(0.7); v = x; } }
  });
  it('behält, was bleiben soll, und beginnt den Rest neu', () => {
    const g = spiel({ e1: 1 }, 12), s = g.s; s.nebel = [3, 1, 0]; s.stau = d(1e13); s.stats.eaten = 77; g.liebling(s.welten[2]!.i); const album = JSON.stringify(s.album), lieb = s.welten.find((x) => x.f)!, f = g.urFaktor(), stark = g.unitMass();
    expect(g.mitPlaetze()).toBe(4); const mit = g.mitVorschlag(); expect(mit).toContain(lieb.i); expect(mit.length).toBe(4); const r = g.urknall(mit)!;
    expect(r.faktor).toBeCloseTo(f); expect(r.faktor).toBeGreaterThan(1.3); expect(s.urkraft.toString()).toBe(r.gewinn.toString()); expect(s.dauer).toBeCloseTo(Math.log10(f)); expect(s.urknalle).toBe(1); expect(s.run.n).toBe(2);
    expect(JSON.stringify(s.album)).toBe(album); expect(s.nebel).toEqual([3, 1, 0]); expect(s.bestStage).toBe(7); expect(s.stats.eaten).toBe(77); expect(s.welten.reduce((a, x) => a + x.n, 0)).toBe(4); expect(s.welten.some((x) => x.i === lieb.i && x.f)).toBe(true); for (const i of s.umlauf) expect(s.welten.some((x) => x.i === i)).toBe(true);
    expect([s.stage, s.mass.toNumber(), s.stau.toNumber(), s.matter.toNumber()]).toEqual([0, 0, 0, 0]); expect(s.skills).toEqual({}); expect(g.unitMass().lt(stark)).toBe(true); expect(g.urBereit()).toBe(false);
  });
  it('kommt nie von allein, solange die Zündschnur aus ist', () => {
    const lauf = (sterne: Record<string, number>, ab: number): number => { const g = spiel(sterne, 14); g.s.auto.urknall = ab; let n = 0; for (let i = 0; i < 20; i++) { g.tick(0.3, 1); n += g.drain().filter((e) => e.t === 'zuendung').length; } g.offline(7200); return n + g.s.urknalle; };
    expect(lauf(ALLE, 0)).toBe(0); expect(lauf({}, 1.5)).toBe(0); expect(lauf({ b6: 1 }, 1.5)).toBeGreaterThan(0); const g = spiel({ b6: 1 }, 14); g.s.auto.urknall = 1.5; g.offline(7200); expect(g.s.urknalle).toBe(0); g.s.sterne.g6 = 1; g.s.run.t = 400; expect(g.offline(7200).urknalle).toBeGreaterThan(0);
  });
  it('spätere Anfänge: Stufe, Mitgift und Gedächtnis', () => {
    const g = spiel({ a1: 1, a2: 2, a3: 1, a4: 1, a5: 1, a9: 1, a10: 1, f7: 1, e6: 1 }, 14), u = g.s.nebel[2]!; g.s.welten[0]!.f = true; g.urknall(); expect(g.s.stage).toBe(6); expect(stage(6).name).toBe('Mond'); expect(g.s.matter.gt(100)).toBe(true); expect(g.s.skills.s1).toBe(5); expect(g.s.skills.w1).toBeUndefined(); expect(g.s.nebel[2]).toBe(u + 1); expect(g.s.welten.every((x) => x.k > 0)).toBe(true);
    const h = spiel({ a7: 1 }, 14); h.urknall(); expect(h.s.stage).toBe(7); // nie weiter als schon erlebt
  });
  it('Automatik tut nur, was eingeschaltet ist, und rührt Geschütztes nicht an', () => {
    const lauf = (an: boolean): Game => { const g = spiel({ b1: 1, b2: 1, b3: 1, b4: 1, b5: 1 }); const s = g.s; for (const k of ['kauf', 'nebel', 'beste', 'verkauf', 'weg'] as const) s.auto[k] = an; s.skills = { ur: 1 }; s.nebel = [5, 0, 0]; for (let i = 0; i < 30; i++) ablegen(s, { w: WELTEN[0]!.id, g: 1, m: [] }); g.liebling(s.welten[1]!.i); for (let i = 0; i < 40; i++) g.tick(0.3, 1); return g; };
    const a = lauf(true), b = lauf(false); expect(Object.keys(a.s.skills).length).toBeGreaterThan(3); expect(b.s.skills).toEqual({ ur: 1 }); expect(a.nebelZahl).toBeLessThan(b.nebelZahl); expect(b.s.welten.reduce((n, x) => n + x.n, 0)).toBe(36); expect(a.s.welten.reduce((n, x) => n + x.n, 0)).toBeLessThan(34); expect(a.s.welten.filter((x) => x.f).length).toBe(1); expect(a.s.welten.some((x) => x.m.length)).toBe(true);
  });
  it('ein Weg, zwei Wege, drei Wege', () => { for (const [st, n] of [[{}, 1], [{ h2: 1 }, 2], [{ h2: 1, h6: 1 }, 3]] as const) { const g = spiel(st); g.s.skills = Object.fromEntries(SKILLS.filter((k) => !k.weg).map((k) => [k.id, 1])); g.s.matter = d(1e60); g.refresh(); expect(['w1', 'w2', 'w3'].filter((w) => g.buySkill(w)).length).toBe(n); } });
  it('das Spiel empfiehlt den Urknall, sobald er sich lohnt', () => { const g = spiel({}, 16); expect(advice(g)).toMatchObject({ panel: 'urknall', now: true }); });
  it('übersteht Speichern und riesige Zahlen', () => {
    const g = spiel(ALLE, 14); g.urknall(); g.s.dauer = 5000; g.s.urkraft = d('1e6000'); g.s.mass = d('1e13000'); g.s.bestStage = 40; g.s.stage = 40; g.s.run.p = 5000; g.s.eich = 0; const s = deserialize(serialize(g.s)); expect(s.sterne).toEqual(g.s.sterne); expect(s.urkraft.eq(g.s.urkraft)).toBe(true); expect(s.auto).toEqual(g.s.auto);
    const h = new Game(s); h.gain(5, true); h.tick(1, 1); expect(Number.isFinite(lg(h.s.mass))).toBe(true); expect(Number.isFinite(h.urFaktor())).toBe(true); expect(h.urknall()).not.toBeNull(); expect(Number.isFinite(h.s.dauer)).toBe(true); deserialize(serialize(h.s));
  });
});
