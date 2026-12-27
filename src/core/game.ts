import { BAL } from './balance';
import { Decimal, D, D0, lg, pow10 } from './num';
import { Rng } from './rng';
import { State } from './state';
import { STAGES, stage, stageAt, stageProgress, Rule } from './data/stages';
import { baseParams, FieldParams } from './field';

export type GameEvent =
  | { t: 'stage'; from: number; to: number; first: boolean }
  | { t: 'rank'; stage: number; rank: number };

export interface OfflineReport { sec: number; matter: D; mass: D; fromStage: number; toStage: number }

/** Alle Spielregeln über dem Zustand. Kennt weder Uhr noch Grafik. */
export class Game {
  rng: Rng;
  events: GameEvent[] = [];
  /** 0..1, wie aktiv gerade gespielt wird */
  swing = 0;
  constructor(public s: State) { this.rng = new Rng(s.rng); }

  private emit(e: GameEvent): void { this.events.push(e); }
  drain(): GameEvent[] { const e = this.events; this.events = []; return e; }

  // ---- Raten
  kraftLg(): number { return 0; }
  matterLg(): number { return 0; }
  afkMult(): number { return 1; }
  /** Masse je Einheit */
  unitMass(): D { return this.s.mass.add(1).pow(BAL.alpha).mul(pow10(this.kraftLg())).mul(BAL.base); }
  matterPerMass(): D { return pow10(this.matterLg()); }
  /** erwartete aktive Einheiten/s – dieselbe Formel nutzt die Simulation */
  activeUnits(): number {
    const p = this.fieldParams();
    return BAL.activeUnits * ((1 + 0.97 * p.serieMax) / 1.97) * Math.pow(p.reach, 0.45) * p.speed;
  }
  passiveUnits(): number { return this.activeUnits() * BAL.passive * this.afkMult(); }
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
    p.dash = st >= 4;
    p.crack = st >= 5;
    p.perlen = st >= 3;
    p.funkel = st >= 2 ? 1 / 22 : 0;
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
