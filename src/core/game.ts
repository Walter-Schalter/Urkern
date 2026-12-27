import { BAL } from './balance';
import { Decimal, D, D0, lg, pow10 } from './num';
import { Rng } from './rng';
import { State } from './state';
import { STAGES, stage, stageAt, stageProgress, Rule } from './data/stages';
import { baseParams, FieldParams, RAUSCH, tiefBonus } from './field';
import { SKILL, Skill, SKILLS, WEG_VON } from './data/skills';
import { computeStats, Stats } from './stats';
import { AUTO, STERN, Stern, STERNE, sternLg } from './data/sterne';
import { eiche, ganz, gewinnLg, urkraftFuer } from './urknall';
import { NEBEL } from './data/welt';
import { WELT } from './data/welten';
import { ablegen, albumBonus, albumZahl, einzeln, Fund, Glueck, grundPlaetze, nebelArt, staerke, Welt, geschuetzt, ziehe } from './welten';

export type GameEvent =
  | { t: 'stage'; from: number; to: number; first: boolean }
  | { t: 'rank'; stage: number; rank: number }
  /** Ein Nebel oder Weltkeim taucht auf; aktiv = er schwebt durchs Feld, sonst ist er schon verwahrt */
  | { t: 'nebel'; art: number } | { t: 'keim' }
  /** von allein geöffneter Nebel; von allein gezündeter Urknall */
  | { t: 'fund'; f: Fund } | { t: 'zuendung' };

export interface OfflineReport { sec: number; matter: D; mass: D; fromStage: number; toStage: number; fromP: number; toP: number; nebel: number; /** Urknalle der Zündschnur in dieser Zeit */ urknalle: number }

/** Vergoldetes zählt so oft */
export const GOLD = 5;
/** Anteil der Prallfeder, gemessen am echten Feld */
const FEDER = 1.15;
/** So viele Sekunden muss man eine noch nie erlebte Stufe mindestens spielen. Überschuss staut sich und geht nicht verloren. */
export const reifSec = (n: number): number => Math.min(420, 150 + 30 * n);
/** So weit darf der Balken schon beim Betreten springen */
const VORSPRUNG = 0.08;
const SELTENHEIT = (x: Welt): number => WELT[x.w]?.selten ?? 0;
/** Alle Spielregeln über dem Zustand. Kennt weder Uhr noch Grafik. */
export class Game {
  rng: Rng;
  events: GameEvent[] = [];
  /** 0..1, wie aktiv gerade gespielt wird */
  swing = 0;
  st: Stats;
  constructor(public s: State) { this.rng = new Rng(s.rng); this.st = computeStats(s); this.refresh(); }
  /** nach jeder Änderung an Käufen oder Welten */
  /** nurSkill: Album und Sammlung sind unverändert, das spart beim Kaufen die meiste Rechnung */
  refresh(nurSkill = false): void { const p = this.st.plaetze; this.st = computeStats(this.s); this.zaehleWelten(nurSkill && this.st.plaetze === p); }

  // ---- Sternenhimmel
  /** Rang eines Sterns, 0 = nicht da */
  hat(id: string): number { return this.s.sterne[id] ?? 0; }
  sternPreis(k: Stern, l = this.hat(k.id)): D { return ganz(pow10(sternLg(k, l)).ceil()); }
  sternState(k: Stern): 'voll' | 'kaufbar' | 'teuer' | 'zu' {
    const l = this.hat(k.id); if (k.max > 0 && l >= k.max) return 'voll'; if (k.req.length && !k.req.some((r) => this.hat(r) > 0)) return 'zu';
    return this.s.urkraft.gte(this.sternPreis(k)) ? 'kaufbar' : 'teuer';
  }
  kaufStern(id: string): boolean { const k = STERN[id]; if (!k || this.sternState(k) !== 'kaufbar') return false; this.s.urkraft = this.s.urkraft.sub(this.sternPreis(k)).max(0); this.s.sterne[id] = this.hat(id) + 1; const a = AUTO[id]; if (a && this.hat(id) === 1) this.s.auto[a] = false; /* erst der Spieler schaltet ein */ this.refresh(); this.fuelle(); this.refresh(); return true; }
  /** nächster lohnender Stern: günstigster offener, neue Regeln vor reinen Zahlen */
  naechsterStern(): Stern | null { let b: Stern | null = null, bl = Infinity; for (const k of STERNE) { const z = this.sternState(k); if (z !== 'kaufbar' && z !== 'teuer') continue; const c = sternLg(k, this.hat(k.id)) - (k.regel ? 0.5 : 0); if (c < bl) { bl = c; b = k; } } return b; }

  // ---- Urknall
  /** log10 des dauerhaften Faktors, den ein Urknall jetzt brächte. Angestaute Masse zählt mit. */
  private urLg(): number { return gewinnLg(lg(this.s.mass.add(this.s.stau).add(1)), this.s.run.p, this.s.eich); }
  /** Urkraft, die ein Urknall jetzt brächte */
  urGewinn(): D {
    const s = this.s; let k = this.st.urkraft; const wege = this.gewaehlt();
    if (this.hat('h3') && wege.some((w) => !s.wege.includes(w))) k *= 1.25;
    if (this.hat('h4') && lg(s.mass.add(s.stau).add(1)) > s.rekord + 0.01) k *= 1.5;
    if (this.hat('h5')) k *= 1 + 0.4 * (1 - Math.exp(-Math.max(0, lg(s.matter.add(1))) / 60));
    return ganz(urkraftFuer(s.dauer, this.urLg()).mul(k));
  }
  /** So viel stärker wird man für immer */
  urFaktor(): number { return 10 ** this.urLg(); }
  /** Der allererste Urknall braucht etwas gespielte Zeit, damit niemand die frühen Stufen überspringt. Ruhe zählt ein wenig mit. */
  urReif(): boolean { const s = this.s; return s.urknalle > 0 || s.tActive + Math.max(0, s.tTotal - s.tActive) * BAL.urknall.reif1Ruhe >= BAL.urknall.reif1; }
  urBereit(): boolean { return this.s.bestStage >= 7 && this.urReif() && this.urFaktor() >= BAL.urknall.moeglich; }
  /** Sekunden bis zum nächsten Kauf beim jetzigen Tempo, aktiv gespielt */
  bisKauf(): number { const c = this.cheapest(); if (!c) return 1e9; const need = this.skillCost(c).sub(this.s.matter); if (need.lte(0)) return 0; const rate = this.unitMass().mul(this.matterPerMass()).mul(this.passiveUnits() + this.activeUnits()); return rate.gt(0) ? 10 ** Math.min(9, lg(need.div(rate))) : 1e9; }
  /** aktive Sekunden seit dem letzten Kauf */
  kaufT = 0;
  /** Ab welchem Faktor sich der Urknall lohnt. Nach 40 aktiven Minuten im Run sinkt er binnen 20 Minuten bis zum Mindestwert. */
  urZiel(): number { const u = BAL.urknall, k = Math.max(0, Math.min(1, (this.s.run.active - u.lang) / 1200)); return u.rat - (u.rat - u.moeglich) * k; }
  /** Das Spiel rät zum Urknall: wenn er viel bringt, oder schon früher, wenn der nächste Kauf weit weg ist */
  urRat(): boolean { return this.urBereit() && (this.urFaktor() >= this.urZiel() || this.kaufT + this.bisKauf() > BAL.urknall.warte); }
  /** so viele Welten dürfen mitkommen */
  mitPlaetze(): number { return BAL.urknall.plaetze + this.hat('e1'); }
  /** Vorschlag: Lieblinge zuerst, dann die stärksten */
  mitVorschlag(): number[] { const l: number[] = []; for (const x of [...this.s.welten].sort((a, b) => Number(b.f) - Number(a.f) || staerke(b) - staerke(a))) { if (l.length >= this.mitPlaetze()) break; l.push(x.i); } return l; }
  private gewaehlt(): string[] { return SKILLS.filter((k) => k.weg && this.level(k.id) > 0).map((k) => k.id); }
  urknall(mit = this.mitVorschlag()): { gewinn: D; faktor: number } | null {
    if (!this.urBereit()) return null; const s = this.s, gewinn = this.urGewinn(), faktor = this.urFaktor();
    s.eich = eiche(s, lg(s.mass.add(s.stau).add(1))); s.rekord = Math.max(s.rekord, lg(s.mass.add(s.stau).add(1))); s.wege = this.gewaehlt(); s.kennt = [...new Set([...s.kennt, ...Object.keys(s.skills)])];
    s.urkraft = s.urkraft.add(gewinn); s.dauer += Math.log10(faktor); s.urknalle++; this.kaufT = 0;
    this.bergen();
    // Mitgenommene Welten einzeln aus ihren Stapeln lösen, der Rest bleibt zurück
    const da = mit.slice(0, this.mitPlaetze()).map((i) => einzeln(s, i)).filter((x): x is Welt => !!x); s.welten = da; s.umlauf = [];
    if (this.hat('e6')) for (const x of da) x.k += staerke({ ...x, k: 0 });
    const start = this.hat('a7') ? 9 : this.hat('a6') ? 8 : this.hat('a5') ? 6 : this.hat('a4') ? 4 : this.hat('a3') ? 2 : 0, st = Math.min(start, s.bestStage);
    s.stage = st; s.mass = st ? pow10(stage(st).lg + 0.001) : D0; s.stau = D0; s.runMatter = D0; s.skills = {}; this.idleDebt = 0;
    const g = this.hat('a2'); s.matter = g ? pow10(1.2 + 1.3 * g) : D0;
    if (this.hat('a1')) s.skills.ur = 1;
    if (this.hat('a9')) for (const id of s.kennt) if (SKILL[id] && !WEG_VON[id]) this.erinnere(id);
    if (this.hat('f7')) s.nebel[2]!++;
    s.run = { n: s.run.n + 1, t: 0, active: 0, p: 0, e: 0 }; this.fuelle(); this.refresh(); s.run.p = this.st.dauerLg + this.albumLg; return { gewinn, faktor };
  }
  private erinnere(id: string): void { const k = SKILL[id]!; this.s.skills[id] = Math.max(this.level(id), Math.min(k.max || 99, this.hat('a10') ? 5 : 1)); }
  private autoT = 0;
  /** Was von allein läuft, etwa zweimal je Sekunde */
  private automatik(dt: number, weg = false): void {
    if ((this.autoT += dt) < 0.5) return; this.autoT = 0; const s = this.s, a = s.auto;
    if (a.weg && this.hat('b5')) for (const id of s.wege) { const k = SKILL[id]; if (k && !this.level(id) && this.skillState(k) === 'kaufbar') this.buySkill(id); }
    if (weg ? this.hat('g3') : a.kauf && this.hat('b1')) this.buyAll();
    if (weg) return;
    if (a.nebel && this.hat('b2') && !this.hold && this.nebelZahl > 0) { const f = this.oeffne(); if (f) this.emit({ t: 'fund', f }); }
    if (a.beste && this.hat('b3') && this.stand !== this.besteS) { if (this.besser()) this.beste(); this.besteS = this.stand; }
    const z = a.krach && this.hat('b7') ? [...s.welten].filter((x) => x.f).sort((x, y) => staerke(y) - staerke(x))[0] : undefined;
    if (z) { const u = this.uebrig(1, z.i); if (u.reduce((n, x) => n + x.n, 0) >= 12) this.krache(z.i, u); }
    else if (a.verkauf && this.hat('b4')) { const u = this.uebrig(1); if (u.reduce((n, x) => n + x.n, 0) >= 12) this.verkaufe(u); }
    if (!this.hold && this.zuender()) this.emit({ t: 'zuendung' });
  }
  private zuender(): boolean { const f = this.s.auto.urknall; return f > 0 && this.hat('b6') > 0 && this.urBereit() && this.urFaktor() >= f; }
  private besteS = -1;

  // ---- Welten
  /** Summe der eingesetzten Welten: Ertrag als Vielfaches der eigenen Materie */
  welt = 0; private albumLg = 0; /** zählt hoch, sobald sich am Umlauf etwas geändert haben kann */ stand = 0;
  private album = { bonus: 0, arten: 0 };
  private zaehleWelten(nurSkill = false): void {
    if (!nurSkill) { this.stand++; this.album = { bonus: albumBonus(this.s), arten: albumZahl(this.s).arten }; }
    const da = this.s.umlauf.map((id) => this.s.welten.find((y) => y.i === id)).filter((x): x is Welt => !!x), fam = new Map<string, number>(); let w = 0;
    for (const x of da) { const f = WELT[x.w]?.fam.id ?? ''; fam.set(f, (fam.get(f) ?? 0) + 1); }
    for (const x of da) w += staerke(x) * (this.hat('e5') && x.f ? 1.5 : 1) * (this.hat('e3') ? 1 + 0.15 * (fam.get(WELT[x.w]?.fam.id ?? '')! - 1) : 1);
    if (this.hat('e4')) w *= 1 + 0.06 * Math.max(0, fam.size - 1);
    this.welt = w * BAL.welt * this.st.welt; this.albumLg = Math.log10(1 + this.album.bonus) + Math.log10(1 + this.st.stolz * this.album.arten);
  }
  plaetze(): number { return this.s.stage < 3 && this.s.bestStage < 3 ? 0 : grundPlaetze(this.s.bestStage) + this.st.plaetze; }
  glueck(art = 0): Glueck { return { glueck: this.st.glueck * NEBEL[art]!.glueck, groesse: this.st.groesse * Math.sqrt(NEBEL[art]!.glueck), mutation: this.st.mutation * Math.sqrt(NEBEL[art]!.glueck), doppel: this.hat('e2') * 0.12, keinTiny: !!this.hat('f1'), zweiWurf: !!this.hat('f3'), neugier: !!this.hat('f2'), geduld: !!this.hat('f5'), fluestern: !!this.hat('f9') }; }
  /** Nebel je Sekunde, aktiv und in Ruhe */
  nebelRate(swing: number): number { return this.s.bestStage < 3 ? 0 : (swing * BAL.nebelAktiv + BAL.nebelRuhe) * this.st.nebel; }
  /** Etwas treibt sichtbar durchs Feld (Art 0–2 Nebel, 3 Weltkeim). Bis zum Einfangen ist es nur vorgemerkt. */
  treibt(art: number): void { this.s.treib[art]!++; }
  gefangen(art: number): void { if (!(this.s.treib[art]! > 0)) return; /* schon geborgen */ this.s.treib[art]!--; if (art < 3) this.s.nebel[art]!++; }
  /** Was beim Aufstieg, Beenden oder Neuladen noch trieb, kommt von selbst in die Sammlung */
  bergen(): number { const t = this.s.treib, n = t.reduce((a, b) => a + b, 0); for (let i = 0; i < 3; i++) this.s.nebel[i]! += t[i]!; this.s.nebel[1]! += t[3]!; this.s.treib = [0, 0, 0, 0]; return n; }
  get nebelZahl(): number { return this.s.nebel.reduce((a, b) => a + b, 0); }
  /** einen Nebel öffnen, seltenste zuletzt */
  oeffne(art = this.s.nebel.findIndex((n) => n > 0)): Fund | null {
    const s = this.s; if (art < 0 || !(s.nebel[art]! > 0)) return null; if (!(this.hat('e7') && this.rng.chance(0.12))) s.nebel[art]!--; /* Zwillingsnebel: eine Welt bleibt noch darin */ s.stats.nebel++; const f = ablegen(s, ziehe(s, this.rng, this.glueck(art))); this.fuelle(); this.refresh(); return f;
  }
  /** Ein gefangener Weltkeim ist sofort eine Welt, mit mehr Glück als ein Nebel */
  keim(): Fund { const f = ablegen(this.s, ziehe(this.s, this.rng, this.glueck(1))); this.fuelle(); this.refresh(); return f; }
  /** freie Plätze sofort besetzen: neue Welten arbeiten ohne Umweg */
  private fuelle(): void {
    const s = this.s; let frei = this.plaetze() - s.umlauf.length; if (frei <= 0) return;
    for (const x of [...s.welten].sort((a, b) => staerke(b) - staerke(a))) for (let k = x.n - s.umlauf.filter((i) => i === x.i).length; k > 0 && frei > 0; k--, frei--) s.umlauf.push(x.i);
  }
  /** Die stärksten Welten einsetzen; Lieblinge bleiben, wo sie sind */
  beste(): void {
    const s = this.s, fest = s.umlauf.filter((i) => s.welten.find((x) => x.i === i)?.f), da = new Map<number, number>(); for (const i of fest) da.set(i, (da.get(i) ?? 0) + 1);
    s.umlauf = fest.slice(0, this.plaetze()); this.fuelle(); this.refresh();
  }
  /** bringt „Beste einsetzen" etwas? */
  besser(): boolean { const s = this.s, n = this.plaetze(), ein = s.umlauf.map((i) => s.welten.find((x) => x.i === i)).filter((x): x is Welt => !!x); if (ein.length < Math.min(n, s.welten.reduce((a, x) => a + x.n, 0))) return true; const min = Math.min(...ein.filter((x) => !x.f).map(staerke)); return s.welten.some((x) => x.n > s.umlauf.filter((i) => i === x.i).length && staerke(x) > min * 1.0001); }
  setze(id: number, an: boolean): boolean {
    const s = this.s, x = s.welten.find((y) => y.i === id); if (!x) return false; const n = s.umlauf.filter((i) => i === id).length;
    if (!an) { if (!n) return false; s.umlauf.splice(s.umlauf.indexOf(id), 1); this.refresh(); return true; }
    if (n >= x.n) return false; if (s.umlauf.length >= this.plaetze()) { let w = 0, k = -1; s.umlauf.forEach((i, j) => { const y = s.welten.find((q) => q.i === i); const st = y ? (y.f ? Infinity : staerke(y)) : -1; if (k < 0 || st < w) { w = st; k = j; } }); if (k < 0 || w === Infinity) return false; s.umlauf.splice(k, 1); }
    s.umlauf.push(id); this.refresh(); return true;
  }
  /** Liebling an oder aus; gibt die Nummer zurück, unter der die Welt jetzt steht */
  liebling(id: number): number { const x = einzeln(this.s, id); if (!x) return id; x.f = !x.f; return x.i; }
  /** Verkaufswert: ein Stück der eigenen Rate */
  preis(x: Welt): D { return this.unitMass().mul(this.matterPerMass()).mul(this.passiveUnits() * BAL.verkauf * Math.pow(staerke(x), 0.6) * this.st.verkauf); }
  /** Ungeschützte Welten bis zu dieser Seltenheit. Eingesetzte, Lieblinge und Wertvolles bleiben immer außen vor, von `ausser` bleibt eine übrig. */
  uebrig(bis: number, ausser = -1, auchMut = false): { x: Welt; n: number }[] {
    const s = this.s, ein = new Map<number, number>(); for (const i of s.umlauf) ein.set(i, (ein.get(i) ?? 0) + 1);
    return s.welten.map((x) => { const e = ein.get(x.i) ?? 0; return { x, n: x.n - (x.i === ausser ? Math.max(1, e) : e) }; }).filter(({ x, n }) => n > 0 && !geschuetzt(x, auchMut) && SELTENHEIT(x) <= bis);
  }
  private nimm(id: number, n: number): number { const s = this.s, x = s.welten.find((y) => y.i === id); if (!x) return 0; const k = Math.min(n, x.n); x.n -= k; while (s.umlauf.filter((i) => i === id).length > x.n) s.umlauf.splice(s.umlauf.lastIndexOf(id), 1); if (x.n <= 0) s.welten.splice(s.welten.indexOf(x), 1); return k; }
  verkaufe(list: { x: Welt; n: number }[]): D { let sum = D0; for (const { x, n } of list) { if (x.f) continue; const p = this.preis(x), k = this.nimm(x.i, n); sum = sum.add(p.mul(k)); this.s.stats.verkauft += k; } this.addMatter(sum); this.fuelle(); this.refresh(); return sum; }
  /** Welten in eine andere krachen lassen: Ihre Stärke geht in das Wachstum der Zielwelt */
  krache(ziel: number, list: { x: Welt; n: number }[]): Welt | null {
    const z = einzeln(this.s, ziel); if (!z) return null; let k = 0; const mut = this.hat('f8') && !z.m.length ? list.filter((q) => q.x.i !== z.i && q.x.m.length).sort((p, q) => staerke(q.x) - staerke(p.x))[0]?.x.m[0] : undefined;
    for (const { x, n } of list) { if (x.i === z.i || x.f) continue; const st = staerke(x); k += st * this.nimm(x.i, n); }
    if (mut) { z.m = [mut]; const a = this.s.album[z.w]; if (a) a.m |= 1 << mut; }
    if (this.hat('e8')) for (const q of list) for (let i = 0; i < q.n; i++) if (this.rng.chance(0.06)) this.s.nebel[0]!++;
    z.k += k * this.st.krachen; this.s.stats.gekracht += list.reduce((a, b) => a + b.n, 0); this.fuelle(); this.refresh(); return z;
  }

  private emit(e: GameEvent): void { this.events.push(e); }
  drain(): GameEvent[] { const e = this.events; this.events = []; return e; }

  // ---- Raten
  kraftLg(): number { const sp = this.st.spar; return this.st.kraftLg + this.albumLg + (sp > 0 ? Math.log10(1 + sp * Math.max(0, lg(this.s.matter.add(1)))) : 0) + (this.s.run.n > 1 && this.s.run.t < 300 && this.hat('a8') ? Math.log10(2) : 0); }
  /** Welten fachen den ganzen Materiestrom an, aktiv wie in Ruhe */
  matterLg(): number { return this.st.materieLg + Math.log10(1 + this.welt * (this.hat('d6') ? 1 + 0.5 * this.serie : 1)); }
  /** wie voll die Serie gerade ist, 0..1 */
  serie = 0;
  afkMult(): number { return 1 + this.st.afk; }
  /** Masse je Einheit */
  /** Masse je Einheit. Angestautes zählt schon mit, damit offen und geschlossen gleich viel bringen. */
  unitMass(): D { return this.s.mass.add(this.s.stau).add(1).pow(BAL.alpha).mul(pow10(this.kraftLg())).mul(BAL.base); }
  matterPerMass(): D { return pow10(this.matterLg()); }
  /**
   * Erwartete Einheiten/s eines ordentlichen Spielers. Dieselbe Formel nutzt die Simulation;
   * tests/field.test.ts misst sie gegen das echte Feld, auch mit gekauften Skills.
   */
  expected(): number {
    const t = this.st, n = this.s.stage, F = BAL.field;
    const hat = (id: string): boolean => this.hat(id) > 0, serie = (1 + 0.97 * (1 + t.serie) * (hat('d5') ? 1.36 : 1)) / 1.97, sweep = Math.pow(1 + t.reach, 0.45) * (1 + t.speed);
    let u = sweep * (1 + F.kette * t.kette + F.puls * t.puls + F.fern * t.fern) * (1 + (GOLD - 1) * t.gold);
    if (n >= 2) u += F.funkel * (1 + t.funkel) * (1 + t.funkelWert);
    if (hat('d3')) u += F.funkenJe * (1 + t.funkelWert) * u;
    if (n >= 3 || hat('c9')) u += F.perle * (1 + F.perleSchatz * (1 + t.perlenWert));
    if (n >= 5) u += F.bruch * Math.sqrt(sweep) * (1 + t.brocken);
    if (n >= 6) u += F.flut * Math.sqrt(sweep);
    if (n >= 9) u += F.eruption * sweep; else if (hat('c11')) u += F.eruption * 0.5 * sweep;
    if (stage(n).rules.includes('ring')) u += F.ring * Math.sqrt(sweep); else if (hat('c8')) u += F.ring * 0.4 * Math.sqrt(sweep);
    // Regeln vom Sternenhimmel, gemessen am echten Feld
    u *= (hat('c5') ? 1.21 : 1) * (hat('d4') ? 1.16 : 1) * (hat('c6') ? FEDER : 1) * (1 + 0.075 * (this.hat('c1') + this.hat('c7')));
    return BAL.activeUnits * serie * u * (1 + t.echo);
  }
  /** Schnitt über einen ganzen Kreislauf aus Aufladen und Rausch, Goldbrocken und Schauer eingerechnet */
  activeUnits(): number { return this.grundUnits() * this.rauschMittel(); }
  /** Zwischen zwei Rauschen */
  grundUnits(): number { return this.expected() * this.einsaug() * this.fundAnteil(); }
  /** Faktor auf alles selbst Eingesaugte. Mit dem Rausch kommt vieles auf einmal, dafür zählt das Einzelne etwas weniger: Das Tempo im Ganzen bleibt. */
  einsaug(): number { return (1 + this.st.aktiv) * this.morgen() * (this.rauschDa() ? BAL.rausch.netto / (this.rauschMittel() * this.fundAnteil()) : 1); }
  rauschDa(): boolean { return this.s.bestStage >= 1; }
  private fundAnteil(): number { return 1 + (this.s.bestStage >= 2 ? BAL.rausch.gold * BAL.rausch.goldTakt * 0.9 : 0) + (this.s.bestStage >= 3 ? BAL.rausch.schauer : 0); }
  /** Schatz eines zerplatzten Goldbrockens, vor allen Faktoren aufs Einsaugen */
  goldUnits(): number { return this.expected() / (1 + this.st.echo) * BAL.rausch.gold; } // das Echo würfelt eat() selbst
  /** Im Rausch strömt so viel mehr herein, und so viele Sekunden Grundstrom ist die Explosion wert. Gemessen am echten Feld: Wo sich Großes ohnehin zerbrechen lässt, ist der Unterschied kleiner. */
  rauschWert(): { rate: number; lohn: number } { const n = this.s.stage, rate = 1 + (n < 5 ? 2.9 : n < 9 ? 2.05 : 1.55) * Math.pow(1 + this.st.reach, -0.3); return { rate, lohn: RAUSCH.anteil * RAUSCH.dauer * rate + BAL.rausch.lohn }; }
  rauschMittel(): number { if (!this.rauschDa()) return 1; const w = this.rauschWert(), z = BAL.rausch.laden; return (z + RAUSCH.dauer * w.rate + w.lohn) / (z + RAUSCH.dauer); }
  /** Serie vertieft durch n Rausche in Folge */
  tiefe(n: number): number { const m = 1 + this.st.serie; return (1 + 0.97 * m * (1 + tiefBonus(n))) / (1 + 0.97 * m); }
  /** läuft gerade ein Rausch? für die Anzeige */ rausch = false;
  private morgen(): number { return this.s.morgen > 0 ? 2 : 1; }
  /** Ohne Finger und geschlossen: fest gekoppelt, damit aktiv je nach Weg 2,4- bis 3,6-mal so schnell ist */
  passiveUnits(): number { return this.expected() * BAL.passive * this.afkMult(); }
  matterPerSec(): D { return this.unitMass().mul(this.matterPerMass()).mul(this.passiveUnits() + this.swing * this.grundUnits() * (this.rausch ? this.rauschWert().rate : 1)); }

  // ---- Fortschritt
  lgMass(): number { return Math.max(0, lg(this.s.mass)); }
  progress(): number { return stageProgress(this.lgMass(), this.s.stage); }
  rank(): number { return Math.min(4, Math.floor(this.progress() * 5)); }
  rules(): Set<Rule> {
    const r = new Set<Rule>();
    for (let i = 0; i <= Math.min(this.s.stage, STAGES.length - 1); i++) for (const x of STAGES[i]!.rules) r.add(x);
    return r;
  }

  fieldParams(): FieldParams {
    const p = baseParams();
    const st = this.s.stage;
    p.growth = this.progress();
    const t = this.st;
    p.reach = 1 + t.reach; p.speed = 1 + t.speed; p.serieMax = 1 + t.serie; p.serieHold = 1 + t.halten; p.far = 1 + t.fern;
    p.dashTime = 1 + t.schub; p.wave = t.kette; p.pulse = t.puls > 0 ? 26 - 3 * t.puls : 0;
    // Mehr Können zieht mehr heran: Das Feld wird dichter, statt leergefegt zu wirken
    // Der kleine Kern am Stufenanfang bekommt mehr Dinge um sich, damit jede Stufe gleich lebendig beginnt
    p.spawn = (BAL.field.klein - BAL.field.gross * p.growth) * (1 + 0.22 * ((1 + t.reach) ** 0.45 * (1 + t.speed) * (1 + 2.5 * t.kette) - 1));
    p.spawn *= 1 + 0.09 * (this.hat('c1') + this.hat('c7'));
    p.flut = st >= 6; p.luft = st >= 7;
    p.dash = st >= 4 || !!this.hat('c2');
    p.crack = st >= 5;
    p.perlen = st >= 3 || !!this.hat('c9'); p.perlenTakt = this.hat('c9') ? 0.5 : 1;
    p.funkel = st >= 2 ? (1 + t.funkel) / 22 : 0;
    // ab Stufe 9 prägt vor allem die eigene Regel den Ort
    const rs = stage(st).rules;
    p.ring = rs.includes('ring') || !!this.hat('c8');
    p.eruption = st >= 9 || !!this.hat('c11');
    p.helpers = (rs.includes('helfer') ? 3 : 0) + this.hat('c1') + this.hat('c7');
    p.chain = rs.includes('kette') || !!this.hat('c10');
    p.schubWelle = !!this.hat('c3'); p.schuebe = 1 + this.hat('c4'); p.maul = this.hat('c5') ? 0.3 : 0; p.feder = !!this.hat('c6');
    p.boden = this.hat('d1') ? 1 / 3 : 0; p.funkenJe = this.hat('d3') ? 40 : 0; p.schwung = this.hat('d4') ? 0.3 : 0; p.crescendo = !!this.hat('d5');
    const best = this.s.bestStage; p.rausch = this.rauschDa(); p.laden = BAL.rausch.laden; p.brocken = best >= 2 ? BAL.rausch.goldTakt : 0; p.schauer = best >= 3;
    p.births = rs.includes('geburt');
    p.current = rs.includes('strom');
    p.lens = rs.includes('linse');
    p.portal = rs.includes('portal');
    return p;
  }

  /** Einheiten einnehmen: Masse und Materie. active = selbst eingesaugt, das zieht Angestautes nach */
  gain(units: number, active = false): { mass: D; matter: D } {
    const mass = this.unitMass().mul(units);
    if (active) this.reifen((0.5 * units) / this.activeUnits());
    const matter = mass.mul(this.matterPerMass());
    this.addMass(mass); this.addMatter(matter);
    return { mass, matter };
  }
  /** Ein eingesaugtes Ding verbuchen: Zufallseffekte je Ding */
  eat(units: number, sp: string, bonusUnits = 0, idle = false): { matter: D; echo: boolean; gold: boolean } {
    const t = this.st, r = this.rng;
    const echo = t.echo > 0 && r.chance(t.echo), gold = sp === '' && t.gold > 0 && r.chance(t.gold);
    let u = units * (1 + (sp === 'funkel' ? t.funkelWert : sp === 'bruch' ? t.brocken : 0)) + bonusUnits * (1 + t.perlenWert);
    u *= this.einsaug() * (echo ? 2 : 1) * (gold ? GOLD : 1);
    if (idle) this.idleDebt += u;
    return { matter: this.gain(u, !idle).matter, echo, gold };
  }

  // ---- Skilltree
  level(id: string): number { return this.s.skills[id] ?? 0; }
  skillCost(k: Skill, lvl = this.level(k.id)): D { return pow10(k.lg + k.g * lvl); }
  /** sichtbar, sobald ein Vorgänger gekauft ist */
  skillState(k: Skill): 'voll' | 'kaufbar' | 'teuer' | 'stufe' | 'weg' | 'zu' {
    const l = this.level(k.id);
    if (k.max > 0 && l >= k.max) return 'voll';
    if (k.req.length && !k.req.some((r) => this.level(r) > 0)) return 'zu';
    if (k.weg && l === 0 && SKILLS.filter((o) => o.weg === k.weg && this.level(o.id) > 0).length >= this.wege()) return 'weg';
    if (this.s.stage < k.stage) return 'stufe';
    return this.s.matter.gte(this.skillCost(k)) ? 'kaufbar' : 'teuer';
  }
  /** so viele Wege darf man pro Run gehen */
  wege(): number { return 1 + this.hat('h2') + this.hat('h6'); }
  buySkill(id: string, n = 1): number {
    const k = SKILL[id]; if (!k) return 0; let got = 0;
    while (got < n && this.skillState(k) === 'kaufbar') { this.s.matter = this.s.matter.sub(this.skillCost(k)).max(0); this.s.skills[id] = this.level(id) + 1; got++; }
    // Gedächtnis: Mit dem Weg kommen auch seine bekannten Knoten zurück
    if (got && k.weg && this.hat('a9')) for (const x of this.s.kennt) if (x !== id && WEG_VON[x] === id) this.erinnere(x);
    if (got) { this.kaufT = 0; this.s.stats.skills += got; this.refresh(true); }
    return got;
  }
  /** Alles Bezahlbare kaufen, Günstiges zuerst. Wege wählt man selbst. */
  buyAll(): number {
    let n = 0;
    for (let guard = 0; guard < 20000; guard++) {
      let best: Skill | null = null, bl = Infinity;
      for (const k of SKILLS) { if (k.weg && this.level(k.id) === 0) continue; const c = k.lg + k.g * this.level(k.id); if (c < bl && this.skillState(k) === 'kaufbar') { best = k; bl = c; } }
      if (!best) break;
      this.s.matter = this.s.matter.sub(this.skillCost(best)).max(0); this.s.skills[best.id] = this.level(best.id) + 1; n++;
    }
    if (n) { this.kaufT = 0; this.s.stats.skills += n; this.refresh(true); }
    return n;
  }
  /** nächster bezahlbarer oder günstigster Knoten */
  cheapest(): Skill | null {
    let best: Skill | null = null, bl = Infinity;
    for (const k of SKILLS) { const s = this.skillState(k); if (s !== 'kaufbar' && s !== 'teuer') continue; const c = k.lg + k.g * this.level(k.id); if (c < bl) { bl = c; best = k; } }
    return best;
  }

  addMatter(m: D): void {
    const s = this.s;
    s.matter = s.matter.add(m); s.runMatter = s.runMatter.add(m); s.allMatter = s.allMatter.add(m);
  }
  /** Was der Kern ohne Finger selbst einsaugt, gehört zur AFK-Rate und kommt nicht obendrauf */
  private idleDebt = 0;

  /** true, solange ein Menü den Kern verdeckt: Dann wartet jeder Aufstieg, bis man hinsieht */
  hold = false;
  /** Gespielte Zeit in der neuesten Stufe. Ohne Finger zählt sie halb, Einsaugen gibt die andere Hälfte dazu. */
  private reifen(sec: number): void { if (!this.hold && this.s.stage >= this.s.bestStage) this.s.stufeT += sec; }
  /** Bis zu dieser Masse darf der Kern gerade wachsen: in der neuesten Stufe nur so weit, wie sie gespielt wurde */
  private grenze(wait: boolean, ganzVoll = false): D {
    const s = this.s, at = (n: number, p: number): D => pow10(stage(n).lg + p * (stage(n + 1).lg - stage(n).lg));
    const p = ganzVoll ? 1 : s.stufeT / reifSec(s.bestStage) + VORSPRUNG;
    return at(s.bestStage, wait ? Math.min(p, 0.99) : p >= 1 ? 1.001 : p);
  }
  addMass(m: D, voll = false): void {
    const s = this.s;
    let max = this.grenze(this.hold || voll, voll); if (this.hold && s.stage < s.bestStage) max = Decimal.min(max, pow10(stage(s.stage + 1).lg - 0.004));
    const take = Decimal.min(m, max.sub(s.mass).max(0)); if (take.lt(m)) s.stau = s.stau.add(m.sub(take)); m = take;
    const r0 = this.rank(), st0 = s.stage;
    s.mass = s.mass.add(m);
    if (s.mass.gt(s.bestMass)) s.bestMass = s.mass;
    const to = Math.max(s.stage, stageAt(this.lgMass()));
    if (to > st0) {
      s.stage = to;
      const first = to > s.bestStage;
      if (first) { s.bestStage = to; s.stufeT = 0; if (to >= 3 && s.stats.nebel === 0 && s.nebel.every((n) => !n)) s.nebel[0] = 3; this.fuelle(); this.refresh(); }
      this.emit({ t: 'stage', from: st0, to, first });
    } else if (this.rank() > r0) this.emit({ t: 'rank', stage: s.stage, rank: this.rank() });
  }

  /** Zeit vergeht (offen). swing sagt, ob aktiv gespielt wird. */
  tick(dt: number, swing = 0): void {
    const s = this.s;
    this.swing = swing; if (swing > 0.3) s.morgen = Math.max(0, s.morgen - dt); this.automatik(dt);
    s.tTotal += dt; s.run.t += dt;
    if (swing > 0.3) { s.tActive += dt; s.run.active += dt; this.kaufT += dt; }
    s.run.e += dt * (swing > 0.3 ? 1 : 1 / 3);
    const pas = this.passiveUnits() * dt; this.idleDebt = Math.min(this.idleDebt, this.passiveUnits() * 60);
    const pay = Math.min(pas, this.idleDebt); this.idleDebt -= pay; if (pas > pay) this.gain(pas - pay);
    this.reifen(dt / 2);
    s.nebelT += dt * this.nebelRate(swing); while (s.nebelT >= 1) { s.nebelT -= 1; const art = nebelArt(this.rng, this.hat('f4') ? 2 : 1); if (swing > 0.2) this.emit({ t: 'nebel', art }); else s.nebel[art]!++; }
    if (s.bestStage >= 3) { s.keimT += dt * swing * BAL.keim * (this.hat('f6') ? 2 : 1); if (s.keimT >= 1) { s.keimT -= 1; this.emit({ t: 'keim' }); } }
    if (!this.hold && s.stau.gt(0)) { const m = s.stau; s.stau = D0; this.addMass(m); if (s.stau.lt(s.mass.mul(1e-9))) s.stau = D0; }
  }

  /** Vergangene Zeit bei geschlossenem Spiel nachrechnen */
  offline(sec: number): OfflineReport {
    const s = this.s;
    const rep: OfflineReport = { sec, matter: D0, mass: D0, fromStage: s.stage, toStage: s.stage, fromP: this.progress(), toP: this.progress(), nebel: 0, urknalle: 0 };
    if (!(sec > 0) || !isFinite(sec)) return rep;
    const m0 = s.allMatter, a0 = s.mass;
    // Der nächste nie erlebte Aufstieg wartet auf den Spieler, bekannte Stufen laufen durch
    let max = this.grenze(true, !!this.hat('g5')); if (this.hat('g2') && sec > 1200) s.morgen = 300; let t = 0;
    const n = Math.min(400, Math.max(1, Math.ceil(sec / 30)));
    for (let i = 0; i < n; i++) { 
      // Materie voll, Masse nur bis kurz vor eine noch nie erlebte Stufe: Der Aufstieg wartet auf den Spieler
      this.swing = this.serie = 0; const tief = this.hat('g1') ? Math.max(0, Math.min(sec / n, 7200 - t)) : 0; const mass = this.unitMass().mul(this.passiveUnits() * (sec / n + tief)); t += sec / n; s.run.t += sec / n; s.run.e += sec / n / 3; if (this.hat('g3')) { this.autoT = 1; this.automatik(0, true); } this.addMatter(mass.mul(this.matterPerMass()));
      const take = Decimal.min(mass, max.sub(s.mass).max(0)); this.addMass(take, !!this.hat('g5')); s.stau = s.stau.add(mass.sub(take));
      if (this.hat('g6') && s.run.t > 300 && this.zuender()) { this.urknall(); rep.urknalle++; max = this.grenze(true, !!this.hat('g5')); }
    }
    const nb = s.nebelT + sec * this.nebelRate(0); rep.nebel = Math.floor(nb); s.nebelT = nb - rep.nebel; for (let i = 0; i < rep.nebel; i++) s.nebel[nebelArt(this.rng, (this.hat('g4') ? 3 : 1) * (this.hat('f4') ? 2 : 1))]!++;
    s.tTotal += sec;
    rep.matter = Decimal.max(D0, s.allMatter.sub(m0)); rep.mass = Decimal.max(D0, s.mass.sub(a0)); rep.toStage = s.stage; rep.toP = this.progress();
    return rep;
  }
}
