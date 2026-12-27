import { BAL } from './balance';
import { Decimal, D, D0, lg, pow10 } from './num';
import { Rng } from './rng';
import { State } from './state';
import { STAGES, stage, stageAt, stageProgress, Rule } from './data/stages';
import { baseParams, FieldParams } from './field';
import { SKILL, Skill, SKILLS } from './data/skills';
import { computeStats, Stats } from './stats';

export type GameEvent =
  | { t: 'stage'; from: number; to: number; first: boolean }
  | { t: 'rank'; stage: number; rank: number };

export interface OfflineReport { sec: number; matter: D; mass: D; fromStage: number; toStage: number; fromP: number; toP: number }

/** Vergoldetes zählt so oft */
export const GOLD = 5;
/** So viele Sekunden dauert eine noch nie erlebte Stufe mindestens. Überschuss staut sich und geht nicht verloren. */
export const STAU_SEC = 180;
/** Nachfluss je Sekunde ohne Finger; aktives Einsaugen zieht den Rest nach, bis STAU_SEC erreicht ist */
const FLOW_IDLE = 1 / 360;
/** Alle Spielregeln über dem Zustand. Kennt weder Uhr noch Grafik. */
export class Game {
  rng: Rng;
  events: GameEvent[] = [];
  /** 0..1, wie aktiv gerade gespielt wird */
  swing = 0;
  st: Stats;
  constructor(public s: State) { this.rng = new Rng(s.rng); this.st = computeStats(s); }
  /** nach jeder Änderung an Käufen oder Welten */
  refresh(): void { this.st = computeStats(this.s); }

  private emit(e: GameEvent): void { this.events.push(e); }
  drain(): GameEvent[] { const e = this.events; this.events = []; return e; }

  // ---- Raten
  kraftLg(): number { const sp = this.st.spar; return this.st.kraftLg + (sp > 0 ? Math.log10(1 + sp * Math.max(0, lg(this.s.matter.add(1)))) : 0); }
  matterLg(): number { return this.st.materieLg; }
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
    const serie = (1 + 0.97 * (1 + t.serie)) / 1.97, sweep = Math.pow(1 + t.reach, 0.45) * (1 + t.speed);
    let u = sweep * (1 + F.kette * t.kette + F.puls * t.puls + F.fern * t.fern) * (1 + (GOLD - 1) * t.gold);
    if (n >= 2) u += F.funkel * (1 + t.funkel) * (1 + t.funkelWert);
    if (n >= 3) u += F.perle * (1 + F.perleSchatz * (1 + t.perlenWert));
    if (n >= 5) u += F.bruch * Math.sqrt(sweep) * (1 + t.brocken);
    return BAL.activeUnits * serie * u * (1 + t.echo);
  }
  activeUnits(): number { return this.expected() * (1 + this.st.aktiv); }
  /** Ohne Finger und geschlossen: fest gekoppelt, damit aktiv je nach Weg 2,4- bis 3,6-mal so schnell ist */
  passiveUnits(): number { return this.expected() * BAL.passive * this.afkMult(); }
  matterPerSec(): D { return this.unitMass().mul(this.matterPerMass()).mul(this.passiveUnits() + this.swing * this.activeUnits()); }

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
    p.dash = st >= 4;
    p.crack = st >= 5;
    p.perlen = st >= 3;
    p.funkel = st >= 2 ? (1 + t.funkel) / 22 : 0;
    // ab Stufe 9 prägt vor allem die eigene Regel den Ort
    const rs = stage(st).rules;
    p.ring = rs.includes('ring');
    p.eruption = st >= 9;
    p.helpers = rs.includes('helfer') ? 3 : 0;
    p.chain = rs.includes('kette');
    p.births = rs.includes('geburt');
    p.current = rs.includes('strom');
    p.lens = rs.includes('linse');
    p.portal = rs.includes('portal');
    return p;
  }

  /** Einheiten einnehmen: Masse und Materie. active = selbst eingesaugt, das zieht Angestautes nach */
  gain(units: number, active = false): { mass: D; matter: D } {
    const mass = this.unitMass().mul(units);
    if (active) this.flow = Math.min(0.12, this.flow + (units / this.activeUnits()) * (1 / STAU_SEC - FLOW_IDLE));
    const matter = mass.mul(this.matterPerMass());
    this.addMass(mass); this.addMatter(matter);
    return { mass, matter };
  }
  /** Ein eingesaugtes Ding verbuchen: Zufallseffekte je Ding */
  eat(units: number, sp: string, bonusUnits = 0, idle = false): { matter: D; echo: boolean; gold: boolean } {
    const t = this.st, r = this.rng;
    const echo = t.echo > 0 && r.chance(t.echo), gold = sp === '' && t.gold > 0 && r.chance(t.gold);
    let u = units * (1 + (sp === 'funkel' ? t.funkelWert : sp === 'bruch' ? t.brocken : 0)) + bonusUnits * (1 + t.perlenWert);
    u *= (1 + t.aktiv) * (echo ? 2 : 1) * (gold ? GOLD : 1);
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
  wege(): number { return 1; }
  buySkill(id: string, n = 1): number {
    const k = SKILL[id]; if (!k) return 0; let got = 0;
    while (got < n && this.skillState(k) === 'kaufbar') { this.s.matter = this.s.matter.sub(this.skillCost(k)).max(0); this.s.skills[id] = this.level(id) + 1; got++; }
    if (got) { this.s.stats.skills += got; this.refresh(); }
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
    if (n) { this.s.stats.skills += n; this.refresh(); }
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

  /** Anteil der Stufe, der gerade noch sofort einfließen darf (nur in nie erlebten Stufen) */
  private flow = 0;
  /** true, solange ein Menü den Kern verdeckt: Dann wartet jeder Aufstieg, bis man hinsieht */
  hold = false;
  private span(): D { const n = this.s.stage; return pow10(stage(n + 1).lg).sub(n ? pow10(stage(n).lg) : D0); }
  addMass(m: D, free = false): void {
    const s = this.s;
    if (!free && m.gt(0) && (this.hold || s.stage >= s.bestStage)) {
      let take = m;
      if (s.stage >= s.bestStage) { const span = this.span(); take = Decimal.min(m, span.mul(this.flow)); this.flow = Math.max(0, this.flow - take.div(span).toNumber()); }
      if (this.hold) take = Decimal.min(take, pow10(stage(s.stage + 1).lg - 0.004).sub(s.mass).max(0));
      s.stau = s.stau.add(m.sub(take)); m = take;
    }
    const r0 = this.rank(), st0 = s.stage;
    s.mass = s.mass.add(m);
    if (s.mass.gt(s.bestMass)) s.bestMass = s.mass;
    const to = Math.max(s.stage, stageAt(this.lgMass()));
    if (to > st0) {
      s.stage = to;
      const first = to > s.bestStage;
      if (first) { s.bestStage = to; s.stufeT = 0; }
      this.emit({ t: 'stage', from: st0, to, first });
    } else if (this.rank() > r0) this.emit({ t: 'rank', stage: s.stage, rank: this.rank() });
  }

  /** Zeit vergeht (offen). swing sagt, ob aktiv gespielt wird. */
  tick(dt: number, swing = 0): void {
    const s = this.s;
    this.swing = swing;
    s.tTotal += dt; s.run.t += dt;
    if (swing > 0.3) { s.tActive += dt; s.run.active += dt; }
    const pas = this.passiveUnits() * dt; this.idleDebt = Math.min(this.idleDebt, this.passiveUnits() * 60);
    const pay = Math.min(pas, this.idleDebt); this.idleDebt -= pay; if (pas > pay) this.gain(pas - pay);
    this.flow = Math.min(0.12, this.flow + dt * FLOW_IDLE);
    if (!this.hold) s.stufeT += dt;
    if (!this.hold && s.stau.gt(0)) { const m = s.stau; s.stau = D0; this.addMass(m, s.stage < s.bestStage); if (s.stau.lt(s.mass.mul(1e-9))) s.stau = D0; }
  }

  /** Vergangene Zeit bei geschlossenem Spiel nachrechnen */
  offline(sec: number): OfflineReport {
    const s = this.s;
    const rep: OfflineReport = { sec, matter: D0, mass: D0, fromStage: s.stage, toStage: s.stage, fromP: this.progress(), toP: this.progress() };
    if (!(sec > 0) || !isFinite(sec)) return rep;
    const m0 = s.runMatter, a0 = s.mass;
    // In einer eben erst betretenen neuen Stufe füllt sich der Balken nur so weit, wie sie schon gespielt wurde
    const lo = s.bestStage ? pow10(stage(s.bestStage).lg) : D0, reif = lo.add(pow10(stage(s.bestStage + 1).lg).sub(lo).mul(Math.min(1, s.stufeT / STAU_SEC)));
    const n = Math.min(400, Math.max(1, Math.ceil(sec / 30)));
    for (let i = 0; i < n; i++) { 
      // Materie voll, Masse nur bis kurz vor eine noch nie erlebte Stufe: Der Aufstieg wartet auf den Spieler
      this.swing = 0; const mass = this.unitMass().mul(this.passiveUnits() * (sec / n)); this.addMatter(mass.mul(this.matterPerMass()));
      const room = Decimal.min(pow10(stage(s.bestStage + 1).lg - 0.004), reif).sub(s.mass).max(0), take = Decimal.min(mass, room); this.addMass(take, true); s.stau = s.stau.add(mass.sub(take));
    }
    s.tTotal += sec; s.run.t += sec;
    rep.matter = Decimal.max(D0, s.runMatter.sub(m0)); rep.mass = Decimal.max(D0, s.mass.sub(a0)); rep.toStage = s.stage; rep.toP = this.progress();
    return rep;
  }
}
