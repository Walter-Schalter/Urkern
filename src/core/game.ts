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

export interface OfflineReport { sec: number; matter: D; mass: D; fromStage: number; toStage: number }

/** Alle Spielregeln über dem Zustand. Kennt weder Uhr noch Grafik. */
/** Vergoldetes zählt so oft */
export const GOLD = 5;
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
  unitMass(): D { return this.s.mass.add(1).pow(BAL.alpha).mul(pow10(this.kraftLg())).mul(BAL.base); }
  matterPerMass(): D { return pow10(this.matterLg()); }
  /**
   * Erwartete Einheiten/s eines ordentlichen Spielers. Dieselbe Formel nutzt die Simulation;
   * tests/field.test.ts misst sie gegen das echte Feld, auch mit gekauften Skills.
   */
  expected(): number {
    const t = this.st, n = this.s.stage, F = BAL.field;
    const serie = (1 + 0.97 * (1 + t.serie)) / 1.97, sweep = Math.pow(1 + t.reach, 0.45) * (1 + t.speed);
    let u = sweep * (1 + F.kette * t.kette + F.puls * t.puls + F.fern * t.fern);
    if (n >= 2) u += F.funkel * (1 + t.funkel) * (1 + t.funkelWert);
    if (n >= 3) u += F.perle * (1 + F.perleSchatz * (1 + t.perlenWert));
    if (n >= 5) u += F.bruch * Math.sqrt(sweep) * (1 + t.brocken);
    return BAL.activeUnits * serie * u * (1 + t.echo) * (1 + (GOLD - 1) * t.gold);
  }
  activeUnits(): number { return this.expected() * (1 + this.st.aktiv); }
  /** Ohne Finger und geschlossen: fest gekoppelt, damit aktiv immer etwa dreimal so schnell bleibt */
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

  /** Einheiten einnehmen: Masse und Materie */
  gain(units: number): { mass: D; matter: D } {
    const mass = this.unitMass().mul(units);
    const matter = mass.mul(this.matterPerMass());
    this.addMass(mass); this.addMatter(matter);
    return { mass, matter };
  }
  /** Ein eingesaugtes Ding verbuchen: Zufallseffekte je Ding */
  eat(units: number, sp: string, bonusUnits = 0): { matter: D; echo: boolean; gold: boolean } {
    const t = this.st, r = this.rng;
    const echo = t.echo > 0 && r.chance(t.echo), gold = sp === '' && t.gold > 0 && r.chance(t.gold);
    let u = units * (1 + (sp === 'funkel' ? t.funkelWert : sp === 'bruch' ? t.brocken : 0)) + bonusUnits * (1 + t.perlenWert);
    u *= (1 + t.aktiv) * (echo ? 2 : 1) * (gold ? GOLD : 1);
    return { matter: this.gain(u).matter, echo, gold };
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
  addMass(m: D): void {
    const s = this.s;
    const r0 = this.rank(), st0 = s.stage;
    s.mass = s.mass.add(m);
    if (s.mass.gt(s.bestMass)) s.bestMass = s.mass;
    const to = Math.max(s.stage, stageAt(this.lgMass()));
    if (to > st0) {
      s.stage = to;
      const first = to > s.bestStage;
      if (first) s.bestStage = to;
      this.emit({ t: 'stage', from: st0, to, first });
    } else if (this.rank() > r0) this.emit({ t: 'rank', stage: s.stage, rank: this.rank() });
  }

  /** Zeit vergeht (offen). swing sagt, ob aktiv gespielt wird. */
  tick(dt: number, swing = 0): void {
    const s = this.s;
    this.swing = swing;
    s.tTotal += dt; s.run.t += dt;
    if (swing > 0.3) { s.tActive += dt; s.run.active += dt; }
    this.gain(this.passiveUnits() * dt);
  }

  /** Vergangene Zeit bei geschlossenem Spiel nachrechnen */
  offline(sec: number): OfflineReport {
    const s = this.s;
    const rep: OfflineReport = { sec, matter: D0, mass: D0, fromStage: s.stage, toStage: s.stage };
    if (!(sec > 0) || !isFinite(sec)) return rep;
    const m0 = s.runMatter, a0 = s.mass;
    const n = Math.min(400, Math.max(1, Math.ceil(sec / 30)));
    for (let i = 0; i < n; i++) { this.swing = 0; this.gain(this.passiveUnits() * (sec / n)); }
    s.tTotal += sec; s.run.t += sec;
    rep.matter = Decimal.max(D0, s.runMatter.sub(m0)); rep.mass = Decimal.max(D0, s.mass.sub(a0)); rep.toStage = s.stage;
    return rep;
  }
}
