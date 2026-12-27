import { Rng } from './rng';

/**
 * Das Spielfeld: reine Logik in Bildschirm-nahen Einheiten (Bildbreite = 10).
 * Die Grafik liest nur, die Balance sieht nur die „Einheiten“ in den Ereignissen.
 */
export type Klass = 0 | 1 | 2 | 3 | 4; // Krümel, klein, mittel, groß, Riese
export const RIESE: Klass = 4;

export type Special = '' | 'perle' | 'funkel' | 'nebel' | 'welt' | 'kind' | 'komet' | 'stern' | 'portal' | 'linse' | 'gold' | 'brocken';

export interface Item {
  id: number; k: Klass; sp: Special;
  x: number; y: number; vx: number; vy: number;
  r: number; units: number;
  rot: number; vr: number; seed: number; hue: number;
  age: number;
  /** 0 frei, >0 eingefangen (Fortschritt 0..1) */
  caught: number; dist: number; ang: number; d0: number; spin: number;
  /** Wackeln nach dem Abprallen, klingt ab */
  wob: number;
  /** Risse durch Anstupsen */
  hits: number;
  data: number;
  /** Alter beim letzten Prallfeder-Lohn */
  prall: number;
}

export type FieldEvent =
  | { t: 'catch'; it: Item }
  | { t: 'absorb'; it: Item; units: number; schatz: number; serie: number; by: number }
  | { t: 'bounce'; it: Item; nx: number; ny: number; force: number; units?: number }
  | { t: 'crack'; it: Item; nx: number; ny: number; units?: number }
  | { t: 'break'; it: Item }
  | { t: 'perle'; it: Item; n: number }
  | { t: 'puls' }
  | { t: 'flut' }
  | { t: 'schnuppe'; it: Item }
  | { t: 'dash' } | { t: 'eruption'; power: number }
  | { t: 'birth'; x: number; y: number }
  | { t: 'chain'; hue: number; n: number; x: number; y: number }
  | { t: 'lens'; it: Item }
  | { t: 'portal'; it: Item }
  /** Rausch beginnt; Rausch endet mit einer Explosion, units = Belohnung obendrauf */
  | { t: 'rausch' } | { t: 'rauschEnde'; units: number }
  /** Goldbrocken getroffen (n = übrige Treffer, 0 = zerplatzt); Trümmerschauer zieht durchs Feld */
  | { t: 'gold'; it: Item; n: number; nx: number; ny: number } | { t: 'schauer'; n: number };

export interface FieldParams {
  reach: number; speed: number; serieMax: number; serieHold: number;
  /** Wachstum in der Stufe 0..1 */
  growth: number;
  spawn: number;
  funkel: number; nebel: number; welt: number;
  dash: boolean; crack: boolean; ring: boolean; eruption: boolean; helpers: number;
  chain: boolean; births: boolean; current: boolean; lens: boolean; portal: boolean;
  /** Anziehung auf Entferntes */
  far: number;
  /** Perlenschnüre: ganze Kette einsammeln gibt Bonus */
  perlen: boolean;
  /** Gezeiten ziehen regelmäßig alles heran; in der Lufthülle verglüht beim Schub Gefangenes zu Sternschnuppen */
  flut: boolean; luft: boolean;
  /** Schubdauer, Chance auf Kettenreaktion, Sekunden zwischen Sogpulsen (0 = aus) */
  dashTime: number; wave: number; pulse: number;
  /** Sternenhimmel: Welle nach dem Schub, Schübe am Stück, größeres Maul, Materie beim Abprallen, Häufigkeit der Perlen */
  schubWelle: boolean; schuebe: number; maul: number; feder: boolean; perlenTakt: number;
  /** Serie: fällt nie unter diesen Anteil des Höchststands, Splitter je so viele Dinge, Tempo bei voller Serie, zweiter Anstieg */
  boden: number; funkenJe: number; schwung: number; crescendo: boolean;
  /** Rausch: an, Sekunden zum Aufladen bei laufender Serie; Goldbrocken je Sekunde; Trümmerschauer alle 500 Dinge einer Serie */
  rausch: boolean; laden: number; brocken: number; schauer: boolean;
}
export const baseParams = (): FieldParams => ({
  reach: 1, speed: 1, serieMax: 1, serieHold: 1, growth: 0, spawn: 1, funkel: 0, nebel: 0, welt: 0,
  dash: false, crack: false, ring: false, eruption: false, helpers: 0, chain: false, births: false,
  current: false, lens: false, portal: false, far: 1, perlen: false, flut: false, luft: false, dashTime: 1, wave: 0, pulse: 0,
  schubWelle: false, schuebe: 1, maul: 0, feder: false, perlenTakt: 1, boden: 0, funkenJe: 0, schwung: 0, crescendo: false, rausch: false, laden: 70, brocken: 0, schauer: false,
});

export interface FieldInput { on: boolean; dx: number; dy: number }

const SPAWN_W = [0.46, 0.3, 0.14, 0.065, 0.035];
const KLASS_R: [number, number][] = [[0.1, 0.17], [0.22, 0.36], [0.44, 0.62], [0.78, 1.12], [1.9, 3.1]];
const KLASS_U = [1, 2, 4.6, 11, 30];
/** gemessen mit dem Feld-Bot (tests/field.test.ts): ein ordentlicher Spieler erreicht etwa 2/3 Einheit/s */
export const UNIT_NORM = 0.0259;

/** Rausch: Dauer in Sekunden, wie viel mehr jedes Ding zählt, Anteil der Beute und Einheiten, die die Explosion obendrauf gibt */
export const RAUSCH = { dauer: 8, wert: 1.2, anteil: 0.45, lohn: 26, /** Treffer bis der Goldbrocken zerplatzt, Ladung für den Rausch */ treffer: 3, ladung: 0.35, /** Dinge je Schauer */ schauer: 26, takt: 500 };
/** Jeder Rausch vertieft die laufende Serie: Der Bonus wächst auch am Anschlag weiter, immer langsamer, nie zu Ende */
export const tiefBonus = (n: number): number => 0.07 * Math.log2(1 + n);

/** Der Kern ist der Star: 25 bis 30 % der Bildbreite (10 Einheiten) */
export const coreRadius = (growth: number): number => 1.25 + 0.27 * Math.pow(Math.min(1, Math.max(0, growth)), 0.8);
/** Was er schlucken kann, wächst viel schneller als er selbst: erst Mittleres, am Stufenende auch Großes */
export const canEat = (coreR: number, itemR: number): boolean => itemR <= Math.max(0.36, 0.63 + (coreR - 1.25) * 2);

export class Field {
  items: Item[] = [];
  x = 0; y = 0; vx = 0; vy = 0;
  r = 1.25;
  halfW = 5; halfH = 10.8;
  /** Serie: Wärme, klingt weich ab */
  heat = 0; sinceEat = 9; serieN = 0;
  /** 0..1: wie aktiv gerade gespielt wird */
  swing = 0;
  dashT = -1; dashCd = 0;
  charge = 0;
  ringA = 0;
  chainHue = -1; chainN = 0;
  time = 0;
  events: FieldEvent[] = [];
  helpers: { x: number; y: number; a: number; cd: number }[] = [];
  private nextId = 1;
  private wander = 0;
  private neu: Special[] = []; private luft = false; private flutT = 0; private pulseT = 0; private birthT = 0; private strandT = 6; private strandId = 1;
  /** offene Schnüre: Nummer → übrige Perlen */
  strands = new Map<number, number>();
  constructor(public rng: Rng) {}

  serieBonus(p: FieldParams): number { const voll = 1 - Math.exp(-this.heat / 26); return 1 + p.serieMax * (voll * (1 + tiefBonus(this.tief)) + (p.crescendo ? 0.45 * (1 - Math.exp(-Math.max(0, this.heat - 60) / 70)) : 0)); }
  /** Höchste Wärme der Serie in diesem Run */
  heatMax = 0; private maul = 0; private schuebe = 1;
  /** Passt es ins Maul? */
  /** Rausch wirkt nur, solange man spielt: im Menü ruht er samt Beute */
  get tobt(): boolean { return this.rauschT > 0 && !this.pause; }
  /** Ladung, die beim Speichern oder Urknall vom laufenden Rausch bleibt, samt Ersatz für die ausstehende Explosion */
  restLad(): number { return this.rauschT > 0 ? Math.max(this.lad, Math.min(1, 0.35 + 0.65 * this.rauschT / RAUSCH.dauer)) : this.lad; }
  /** Goldbrocken im Feld: 0 = keiner, sonst 1 + Treffer */
  gejagt(): number { const b = this.items.find((i) => i.sp === 'brocken'); return b ? 1 + b.hits : 0; }
  bringe(gejagt: number): void { if (gejagt > 0 && !this.count('brocken')) this.spawnSpecial('brocken').hits = Math.min(RAUSCH.treffer - 1, gejagt - 1); }
  kann(r: number): boolean { return this.tobt || canEat(this.r, r - this.maul); }
  reachR(p: FieldParams): number { return this.r + 1.15 * p.reach + (this.dashT > 0 ? 0.5 : 0) + (this.tobt ? 1.1 : 0); }

  // ---- Rausch: Eine laufende Serie lädt ihn auf, dann passt für ein paar Sekunden alles ins Maul
  /** Ladung 0..1, übrige Sekunden, Tiefe der Serie (Rausche in Folge), Beute des laufenden Rauschs */
  lad = 0; rauschT = 0; tief = 0; private beute = 0;
  /** Menü offen oder Aufstieg: Der Rausch wartet, nichts läuft davon */
  pause = false;
  private rauschen(dt: number, on: boolean, p: FieldParams): void {
    if (this.heat < 5) this.tief *= Math.exp(-dt * 0.03);
    if (!p.rausch || this.pause) return;
    if (this.rauschT > 0) { if ((this.rauschT -= dt * (on ? 1 : 0.35)) <= 0) this.explodiere(p); return; }
    this.lad = Math.min(1, this.lad + (dt / p.laden) * Math.max(0, Math.min(1, (this.heat - 8) / 24)));
    // beginnt von selbst, aber nur unter dem Finger
    if (this.lad >= 1 && on && this.swing > 0.5) { this.lad = 0; this.rauschT = RAUSCH.dauer; this.beute = 0; this.tief++; this.events.push({ t: 'rausch' }); }
  }
  private explodiere(p: FieldParams): void {
    this.rauschT = 0; const b = UNIT_NORM * this.serieBonus(p); this.events.push({ t: 'rauschEnde', units: RAUSCH.anteil * this.beute + RAUSCH.lohn * b });
    for (const i of this.items) {
      const dx = i.x - this.x, dy = i.y - this.y, d = Math.hypot(dx, dy) || 1;
      // Riesen, die nicht mehr ganz da waren, kommen noch an; alles andere fliegt mit der Druckwelle davon
      if (i.caught === 0) { const v = (i.k === 4 ? 1.2 : 7) * Math.exp(-d / 7); i.vx += (dx / d) * v; i.vy += (dy / d) * v; i.wob = Math.min(1, i.wob + 0.5); }
    }
    for (let n = 0; n < 9; n++) this.goldstueck(this.x, this.y, (n / 9) * 6.28 + this.rng.next() * 0.5, this.r * 1.1, 6 + 3 * this.rng.next());
  }
  private goldstueck(x: number, y: number, a: number, r: number, v: number): void { const it = this.make(0, x + Math.cos(a) * r, y + Math.sin(a) * r, 'gold'); it.vx = Math.cos(a) * v; it.vy = Math.sin(a) * v; }
  /** Der Goldbrocken weicht aus, wird müde und platzt nach ein paar Treffern. Er geht nie verloren. */
  private jage(i: Item, dx: number, dy: number, d: number, dt: number): boolean {
    const zeit = i.age - Math.max(0, i.prall), wach = Math.max(0.22, 1 - 0.09 * zeit), min = this.r + i.r * 0.9;
    if (d < 3.8) { const f = 11 * wach * (1 - d / 3.8); i.vx += (dx / d - (dy / d) * 0.7 * i.spin) * f * dt; i.vy += (dy / d + (dx / d) * 0.7 * i.spin) * f * dt; }
    else if (d > 4.2) { i.vx -= (dx / d) * dt * 1.6; i.vy -= (dy / d) * dt * 1.6; }
    const s = Math.hypot(i.vx, i.vy), mx = i.age - i.prall < 0.5 ? 8 : 3.7 * wach + 0.5; if (s > mx) { i.vx *= mx / s; i.vy *= mx / s; }
    if (d < min && i.age - i.prall > 0.45 && !this.pause) {
      const nx = dx / d, ny = dy / d, n = this.rauschT > 0 ? 0 : RAUSCH.treffer - ++i.hits; i.prall = i.age; i.wob = 1; this.heat = Math.min(200, this.heat + 4); this.sinceEat = 0;
      this.events.push({ t: 'gold', it: i, n, nx, ny });
      for (let k = 0, l = n <= 0 ? 12 : 3; k < l; k++) this.streu.push([i.x, i.y, n <= 0 ? (k / l) * 6.28 : Math.atan2(ny, nx) + (k - 1) * 0.8, i.r * 0.7, 3 + 2 * this.rng.next()]);
      if (n <= 0) { if (this.rauschT <= 0) this.lad = Math.min(1, this.lad + RAUSCH.ladung); return false; }
      i.vx = nx * 8; i.vy = ny * 8; this.vx -= nx * 1.5; this.vy -= ny * 1.5; i.vr = (this.rng.next() - 0.5) * 9;
    }
    i.x += i.vx * dt; i.y += i.vy * dt; return true;
  }
  private streu: [number, number, number, number, number][] = [];
  /** Trümmerschauer: ein dichter Strom kleiner Dinge zieht quer am Kern vorbei */
  private strom = 0; private stromA = 0; private stromT = 0;
  private schauer(dt: number): void {
    if (this.strom <= 0 || (this.stromT -= dt) > 0) return; this.strom--; this.stromT = 0.11;
    const g = this.rng, a = this.stromA, q = g.range(-1.5, 1.5) + g.range(-0.8, 0.8), l = Math.min(this.halfW / Math.max(0.25, Math.abs(Math.cos(a))), this.halfH / Math.max(0.25, Math.abs(Math.sin(a)))) + 1.6, v = g.range(3.6, 5);
    const it = this.make(g.chance(0.6) ? 1 : g.chance(0.4) ? 2 : 0, this.x - Math.cos(a) * l - Math.sin(a) * q, this.y - Math.sin(a) * l + Math.cos(a) * q); it.vx = Math.cos(a) * v; it.vy = Math.sin(a) * v; it.data = 7; it.vr *= 2.5; it.r = Math.min(it.r, 0.55);
  }

  make(k: Klass, x: number, y: number, sp: Special = ''): Item {
    const g = this.rng;
    const [a, b] = KLASS_R[k]!;
    const r = sp === 'funkel' || sp === 'gold' ? 0.17 : sp === 'nebel' ? 0.5 : sp === 'welt' ? 0.5 : sp === 'brocken' ? 0.62 : g.range(a, b);
    const sl = k === 4 ? 0.12 : 0.5;
    const it: Item = {
      id: this.nextId++, k, sp, x, y, vx: g.range(-sl, sl), vy: g.range(-sl, sl), r, units: KLASS_U[k]! * (0.85 + 0.3 * g.next()),
      rot: g.range(0, 6.28), vr: g.range(-0.8, 0.8) * (k === 4 ? 0.15 : 1), seed: g.next(), hue: g.int(3), age: 0,
      caught: 0, dist: 0, ang: 0, d0: 1, spin: g.chance(0.5) ? 1 : -1, wob: 0, hits: 0, data: 0, prall: -9,
    };
    if (sp === 'funkel') it.units = 14;
    if (sp === 'gold') { it.units = 5; it.r = 0.13 + 0.09 * it.seed; }
    if (sp === 'brocken') it.units = 14;
    if (sp === 'perle') { it.r = 0.2; it.units = 1.6; it.vx = it.vy = 0; }
    if (sp === 'komet') { it.units = 9; it.r = 0.26; }
    if (sp === 'nebel' || sp === 'welt' || sp === 'portal' || sp === 'linse') it.units = 0;
    if (sp === 'linse' || sp === 'portal') { it.r = 0.7; it.vx *= 0.2; it.vy *= 0.2; }
    this.items.push(it);
    return it;
  }

  private rimPoint(): [number, number] {
    // bevorzugt vor der Bewegungsrichtung, immer knapp außerhalb des Bildes
    const g = this.rng;
    const w = this.halfW + 2.4, h = this.halfH + 2.4;
    const sp = Math.hypot(this.vx, this.vy);
    for (let n = 0; n < 6; n++) {
      const t = g.next() * (2 * w + 2 * h);
      let px: number, py: number;
      if (t < w * 2) { px = t - w; py = g.chance(0.5) ? h : -h; } else { px = g.chance(0.5) ? w : -w; py = (t - 2 * w) - h; }
      const dot = sp > 0.5 ? (px * this.vx + py * this.vy) / (sp * Math.hypot(px, py)) : 1;
      if (dot > -0.1 || n === 5) return [this.x + px, this.y + py];
    }
    return [this.x + w, this.y];
  }

  /** Feld frisch füllen, z. B. beim Start oder nach dem Zoom */
  populate(p: FieldParams, clearAll = true): void {
    if (clearAll) this.items = [];
    const n = this.target(p);
    let guard = 0;
    while (this.items.length < n && guard++ < 500) {
      const x = this.x + this.rng.range(-1, 1) * (this.halfW + 2), y = this.y + this.rng.range(-1, 1) * (this.halfH + 2);
      const k = this.rollKlass();
      const d = Math.hypot(x - this.x, y - this.y);
      if (d < (k === 4 ? 5.6 : 2.4)) continue;
      if (k === 4 && this.giantNear(x, y)) continue;
      this.make(k, x, y);
    }
  }
  private giantNear(x: number, y: number): boolean {
    return this.items.some((i) => i.k === 4 && Math.hypot(i.x - x, i.y - y) < 7.5);
  }
  private target(p: FieldParams): number {
    const area = (2 * this.halfW + 4.8) * (2 * this.halfH + 4.8);
    return Math.min(150, Math.round(area * 0.185 * p.spawn));
  }
  private rollKlass(): Klass {
    let t = this.rng.next();
    for (let i = 0; i < 5; i++) { t -= SPAWN_W[i]!; if (t < 0) return i as Klass; }
    return 0;
  }

  /** Beim Aufstieg: alles schrumpft weg, neue Größenordnung */
  zoomOut(p: FieldParams): void {
    // Die alten Dinge zeigt die Grafik schrumpfend weiter, das Feld beginnt frisch
    const gold = this.gejagt(); this.strom = 0; this.r = coreRadius(p.growth); this.populate(p); this.bringe(gold); // der Goldbrocken kommt mit
  }

  dash(p: FieldParams): boolean {
    if (this.dashCd <= 0) this.schuebe = p.schuebe;
    if (!p.dash || (this.dashCd > 0 && (this.schuebe < 1 || this.dashT > 0))) return false; this.schuebe--;
    this.events = []; // die Ereignisse des letzten Schritts sind schon verbucht, sonst zählte Gegessenes doppelt
    this.dashT = 0.38 * p.dashTime; this.dashCd = 1.6;
    const s = Math.hypot(this.vx, this.vy);
    const a = s > 0.3 ? Math.atan2(this.vy, this.vx) : this.rng.range(0, 6.28);
    this.vx = Math.cos(a) * 17; this.vy = Math.sin(a) * 17;
    this.events.push({ t: 'dash' });
    return true;
  }

  /** Der eigene Ring kreist immer außerhalb des Sogs, sonst brächte er mit viel Reichweite nichts mehr */
  ringR(p: FieldParams): number { return this.reachR(p) + 0.7; }

  erupt(p: FieldParams): boolean {
    if (!p.eruption || this.charge < 1) return false;
    this.charge = 0; this.events = [];
    this.wave(9, true);
    this.events.push({ t: 'eruption', power: 1 });
    return true;
  }

  /** alles Essbare im Umkreis einfangen */
  wave(radius: number, force = false): number {
    let n = 0;
    for (const i of this.items) {
      const d = Math.hypot(i.x - this.x, i.y - this.y);
      if (i.caught === 0 && i.sp !== 'brocken' && d < radius && (this.kann(i.r) || (force && i.k === 3))) { this.grab(i, d); n++; }
    }
    return n;
  }

  private grab(i: Item, d: number): void {
    i.caught = 1e-4; i.d0 = i.dist = Math.max(d, 0.01);
    i.ang = Math.atan2(i.y - this.y, i.x - this.x);
    // Wirbel passend zur Relativbewegung, damit es natürlich kippt
    const cross = Math.cos(i.ang) * (i.vy - this.vy) - Math.sin(i.ang) * (i.vx - this.vx);
    if (Math.abs(cross) > 0.4) i.spin = Math.sign(cross);
    if (this.luft && this.dashT > -0.25 && i.sp === '') { i.units *= 1.6; this.events.push({ t: 'schnuppe', it: i }); }
    this.events.push({ t: 'catch', it: i });
  }

  private eat(i: Item, p: FieldParams, by: number): void {
    const special = i.sp !== '' && i.units === 0;
    if (!special) {
      this.heat = Math.min(200, this.heat + 0.75 + 0.25 * i.k);
      this.sinceEat = 0; this.serieN++; this.heatMax = Math.max(this.heatMax, this.heat);
      if (p.schauer && this.strom <= 0 && this.serieN % RAUSCH.takt === 0) { this.strom = RAUSCH.schauer; this.stromA = this.rng.range(0, 6.28); this.events.push({ t: 'schauer', n: this.serieN }); }
      if (p.funkenJe && this.serieN % p.funkenJe === 0 && this.count('funkel') < 4) this.neu.push('funkel');
    }
    const bonus = this.serieBonus(p);
    let units = i.units * UNIT_NORM * bonus;
    if (p.lens && i.data === 2) units *= 2;
    if (this.tobt) { units *= RAUSCH.wert; this.beute += units; }
    let schatz = 0;
    if (i.sp === 'perle') {
      const left = (this.strands.get(i.data) ?? 1) - 1; this.strands.set(i.data, left);
      if (left <= 0) { this.strands.delete(i.data); schatz = 26 * UNIT_NORM * bonus; }
      this.events.push({ t: 'perle', it: i, n: left });
    }
    this.events.push({ t: 'absorb', it: i, units, schatz, serie: bonus, by });
    if (p.wave > 0 && by === 0 && !special && this.rng.chance(p.wave)) { this.events.push({ t: 'puls' }); this.wave(this.reachR(p) + 1.6); }
    if (p.chain && i.sp === '' && by === 0) {
      if (i.hue === this.chainHue) {
        this.chainN++;
        if (this.chainN % 4 === 0) {
          this.events.push({ t: 'chain', hue: i.hue, n: this.chainN, x: i.x, y: i.y });
          // Farbkette: alles Gleichfarbige im Bild kommt mit
          for (const o of this.items) if (o !== i && o.sp === '' && o.hue === i.hue && o.caught === 0 && this.kann(o.r)) {
            const d = Math.hypot(o.x - this.x, o.y - this.y);
            if (d < 5) this.grab(o, d);
          }
        }
      } else { this.chainHue = i.hue; this.chainN = 1; }
    }
  }

  step(dt: number, input: FieldInput, p: FieldParams): FieldEvent[] {
    this.events = [];
    dt = Math.min(dt, 0.05);
    this.time += dt; this.luft = p.luft; this.maul = p.maul;
    // Die Wärme der Serie lädt auf: bei laufender Serie voll nach 45 s, danach wartet die Ladung
    if (p.eruption) this.charge = Math.min(1, this.charge + (dt / 45) * Math.min(1, this.heat / 30));
    if (p.flut && input.on && (this.flutT += dt) > 16) {
      this.flutT = 0; this.events.push({ t: 'flut' });
      for (const i of this.items) if (i.caught === 0 && i.sp === '' && this.kann(i.r)) { const dx = this.x - i.x, dy = this.y - i.y, d = Math.hypot(dx, dy) || 1, v = 2.2 + 0.25 * d; i.vx = (dx / d) * v; i.vy = (dy / d) * v; }
    }
    const g = this.rng;
    this.rauschen(dt, input.on, p); const rausch = this.tobt;
    const tr = coreRadius(p.growth) * (rausch ? 1.16 : 1);
    this.r += (tr - this.r) * Math.min(1, dt * 3);
    const R = this.reachR(p);

    // --- Kern bewegen
    const vmax = 5.4 * (rausch ? 1.3 : 1) * p.speed * (1 + p.schwung * (1 - Math.exp(-this.heat / 40)));
    let tx = 0, ty = 0;
    let resp = 7;
    if (input.on) {
      const m = Math.hypot(input.dx, input.dy);
      const f = m > 1 ? 1 / m : 1;
      tx = input.dx * f * vmax; ty = input.dy * f * vmax;
      this.swing = Math.min(1, this.swing + dt * (m > 0.15 ? 1.6 : 0.2));
    } else {
      this.swing = Math.max(0, this.swing - dt * 0.35);
      // sanftes Treiben zum nächsten kleinen Ding
      this.wander += g.range(-1, 1) * dt * 2.2;
      let best: Item | null = null, bd = 6;
      for (const i of this.items) if (i.caught === 0 && i.sp !== 'brocken' && this.kann(i.r)) {
        const d = Math.hypot(i.x - this.x, i.y - this.y);
        if (d < bd) { bd = d; best = i; }
      }
      const a = best ? Math.atan2(best.y - this.y, best.x - this.x) + Math.sin(this.wander) * 0.7 : this.wander;
      tx = Math.cos(a) * 0.75; ty = Math.sin(a) * 0.75;
      resp = 1.2;
    }
    this.dashCd = Math.max(0, this.dashCd - dt);
    if (this.dashT > 0) resp = 1.5; const imSchub = this.dashT > 0; this.dashT = Math.max(-1, this.dashT - dt);
    if (imSchub && this.dashT <= 0 && p.schubWelle) { this.events.push({ t: 'puls' }); this.wave(R + 2.2); }
    if (p.current) {
      // Spiralarm-Strömung trägt in Bewegungsrichtung
      const a = Math.sin(this.x * 0.12 + this.y * 0.07) * 2.4 + this.time * 0.02;
      tx += Math.cos(a) * 1.3 * (input.on ? 1 : 0.4); ty += Math.sin(a) * 1.3 * (input.on ? 1 : 0.4);
    }
    const e = 1 - Math.exp(-resp * dt);
    this.vx += (tx - this.vx) * e; this.vy += (ty - this.vy) * e;
    this.x += this.vx * dt; this.y += this.vy * dt;

    // --- Serie klingt sanft ab
    this.sinceEat += dt;
    const hold = 1.4 * p.serieHold;
    if (this.sinceEat > hold) this.heat = Math.max(Math.min(this.heat, p.boden * this.heatMax), this.heat * Math.exp(-dt * 0.28 / p.serieHold));
    if (this.heat < 0.5) { this.serieN = 0; }

    // --- eigener Ring (Riesenplanet)
    if (p.ring) this.ringA += dt * 1.6;

    // --- Helfer (eigene Planeten)
    while (this.helpers.length < p.helpers) this.helpers.push({ x: this.x, y: this.y, a: this.helpers.length * 2.4, cd: 0 });
    if (this.helpers.length > p.helpers) this.helpers.length = p.helpers;
    this.helpers.forEach((h, n) => {
      h.a += dt * (1.1 - n * 0.12);
      const hr = this.r + 1.5 + n * 0.55;
      const hx = this.x + Math.cos(h.a) * hr, hy = this.y + Math.sin(h.a) * hr;
      const f = 1 - Math.exp(-dt * 8);
      h.x += (hx - h.x) * f; h.y += (hy - h.y) * f; h.cd -= dt;
    });

    // --- Dinge
    const limX = this.halfW + 4.2, limY = this.halfH + 4.2;
    const kept: Item[] = [];
    for (const i of this.items) {
      i.age += dt; i.rot += i.vr * dt; i.wob *= Math.exp(-dt * 3.2);
      if (i.caught > 0) {
        // Spirale: Abstand fällt beschleunigt, Winkel dreht schneller je näher
        i.caught += dt / (0.34 + 0.09 * i.d0 + (i.k === 4 ? 0.4 : 0.06 * i.k));
        const c = Math.min(1, i.caught);
        const wind = c < 0.16 ? -0.35 * Math.sin((c / 0.16) * Math.PI) * 0.12 : 0; // kurzes Zurückweichen
        i.dist = i.d0 * (1 - c * c * (1.6 - 0.6 * c)) - i.d0 * wind;
        i.ang += i.spin * dt * (1.6 + 5.4 * c * c);
        const ox = i.x, oy = i.y;
        i.x = this.x + Math.cos(i.ang) * i.dist; i.y = this.y + Math.sin(i.ang) * i.dist;
        i.vx = (i.x - ox) / dt; i.vy = (i.y - oy) / dt;
        if (c >= 1 || i.dist < this.r * 0.9) { this.eat(i, p, 0); continue; }
        kept.push(i); continue;
      }
      const dx = i.x - this.x, dy = i.y - this.y, d = Math.hypot(dx, dy) || 1e-3;
      if ((i.sp === 'nebel' || i.sp === 'welt' || i.sp === 'brocken') && (Math.abs(dx) > limX || Math.abs(dy) > limY)) { [i.x, i.y] = this.rimPoint(); i.age = 0; i.prall = -9; kept.push(i); continue; } // geht nie verloren, taucht wieder auf
      if (Math.abs(dx) > limX || Math.abs(dy) > limY) { if (i.sp === 'perle') { if (Math.hypot(dx, dy) < limY + 9) { kept.push(i); continue; } this.strands.delete(i.data); } if (i.sp !== 'portal' && i.sp !== 'linse' || i.age > 5) continue; }
      if (i.sp === 'brocken') { if (this.jage(i, dx, dy, d, dt)) kept.push(i); continue; }
      const edible = this.kann(i.r) || (i.sp !== '' && i.sp !== 'portal' && i.sp !== 'linse');

      if (i.sp === 'linse' || i.sp === 'portal') {
        if (d < this.r + i.r && i.data === 0) { i.data = 1; this.events.push(i.sp === 'linse' ? { t: 'lens', it: i } : { t: 'portal', it: i }); if (i.sp === 'portal') continue; }
        if (i.sp === 'linse') for (const o of this.items) if (o.sp === '' && o.data === 0 && Math.hypot(o.x - i.x, o.y - i.y) < 1.7) o.data = 2;
        i.x += i.vx * dt; i.y += i.vy * dt; kept.push(i); continue;
      }

      if (i.sp === 'funkel') {
        // weicht verspielt aus, wird aber müde
        const tired = Math.max(0.25, 1 - i.age * 0.09);
        if (d < 3.4) { const f = 9 * tired * (1 - d / 3.4); i.vx += (dx / d) * f * dt - (dy / d) * f * dt * i.spin; i.vy += (dy / d) * f * dt + (dx / d) * f * dt * i.spin; }
        const s = Math.hypot(i.vx, i.vy), mx = 3.6 * tired;
        if (s > mx) { i.vx *= mx / s; i.vy *= mx / s; }
      } else if (i.sp === 'welt' || i.sp === 'nebel') {
        i.vx *= 1 - dt * 0.4; i.vy *= 1 - dt * 0.4;
        i.vx += Math.cos(i.age * 0.7 + i.seed * 9) * dt * 0.5; i.vy += Math.sin(i.age * 0.6 + i.seed * 7) * dt * 0.5;
        // wartet geduldig und kommt sogar etwas näher
        if (d > 3.5) { i.vx -= (dx / d) * dt * 0.7; i.vy -= (dy / d) * dt * 0.7; }
      }

      if (edible) {
        if (d < R + i.r * 0.5) { this.grab(i, d); kept.push(i); continue; }
        const RF = R * 2.1 * p.far;
        if (d < RF && i.sp !== 'funkel' && i.sp !== 'perle') {
          const f = 5.2 * (1 - d / RF) ** 2 * (0.4 + 0.6 * this.swing);
          i.vx -= (dx / d) * f * dt; i.vy -= (dy / d) * f * dt;
        }
        if (p.ring && Math.abs(d - this.ringR(p)) < 0.3 + i.r * 0.5) { const ra = Math.atan2(dy, dx); if (Math.cos((ra - this.ringA) * 2) > 0) { this.grab(i, d); kept.push(i); continue; } }
        let taken = false;
        for (const h of this.helpers) if (h.cd <= 0 && Math.hypot(i.x - h.x, i.y - h.y) < 0.55 + i.r) { h.cd = 0.25; this.eat(i, p, 1); taken = true; break; }
        if (taken) continue;
      } else {
        // Größeres: sanft abprallen
        const min = this.r + i.r * 0.96;
        if (d < min) {
          const nx = dx / d, ny = dy / d;
          const pen = min - d;
          const rel = this.vx * nx + this.vy * ny;
          this.x -= nx * pen * 0.8; this.y -= ny * pen * 0.8;
          if (rel > 0) {
            const bounce = 1.55 * rel;
            this.vx -= nx * bounce; this.vy -= ny * bounce;
            const push = i.k === 4 ? 0.12 : 0.5;
            i.vx += nx * rel * push; i.vy += ny * rel * push;
            i.vr += (nx * this.vy - ny * this.vx) * 0.1;
            if (rel > 0.6) {
              i.wob = Math.min(1, 0.3 + rel * 0.1); const lohn = p.feder && i.age - i.prall > 1.2 ? (i.prall = i.age, 5 * UNIT_NORM * this.serieBonus(p)) : 0;
              if (p.crack && rel > 1.6) {
                i.hits++;
                const need = i.k === 4 ? 4 : 2;
                if (i.hits >= need) { if (lohn) this.events.push({ t: 'crack', it: i, nx, ny, units: lohn }); this.shatter(i, kept); continue; }
                this.events.push({ t: 'crack', it: i, nx, ny, units: lohn });
              } else this.events.push({ t: 'bounce', it: i, nx, ny, force: rel, units: lohn });
            }
          }
        }
      }
      if (i.sp === 'perle') { i.vx *= 1 - dt; i.vy *= 1 - dt; } else if (i.sp !== 'funkel' && i.sp !== 'komet' && i.data !== 7) { const q = Math.exp(-dt * 0.35); const s = Math.hypot(i.vx, i.vy); if (s > 0.35) { i.vx *= q; i.vy *= q; } }
      i.x += i.vx * dt; i.y += i.vy * dt;
      kept.push(i);
    }
    this.items = kept;
    for (const sp of this.neu.splice(0)) this.spawnSpecial(sp);
    for (const [x, y, a, r, v] of this.streu.splice(0)) this.goldstueck(x, y, a, r, v);
    this.schauer(dt);

    // --- Nachschub
    const want = this.target(p);
    let budget = 4;
    while (this.items.length < want && budget-- > 0) {
      const [x, y] = this.rimPoint();
      const k = this.rollKlass();
      if (k === 4 && this.giantNear(x, y)) continue;
      const it = this.make(k, x, y);
      const a = Math.atan2(this.y - y, this.x - x) + g.range(-1, 1);
      if (k < 4) { it.vx += Math.cos(a) * 0.35; it.vy += Math.sin(a) * 0.35; }
    }
    if (p.brocken > 0 && input.on && !this.pause && g.chance(dt * p.brocken) && this.count('brocken') < 1) this.spawnSpecial('brocken');
    if (p.funkel > 0 && g.chance(dt * p.funkel) && this.count('funkel') < 3) { const [x, y] = this.inner(); this.make(0, x, y, 'funkel'); }
    if (p.lens && g.chance(dt / 14) && this.count('linse') < 1) { const [x, y] = this.rimPoint(); this.make(2, x, y, 'linse'); }
    if (p.portal && g.chance(dt / 40) && this.count('portal') < 1) { const [x, y] = this.rimPoint(); this.make(2, x, y, 'portal'); }
    if (p.perlen && input.on && (this.strandT -= dt) < 0) { this.strandT = g.range(16, 26) * p.perlenTakt; this.strand(); }
    if (p.pulse > 0 && (this.pulseT += dt) > p.pulse) { this.pulseT = 0; this.events.push({ t: 'puls' }); this.wave(this.reachR(p) + 2.4); }
    if (p.births && input.on) {
      this.birthT += dt;
      if (this.birthT > 7) {
        this.birthT = 0;
        const s = Math.hypot(this.vx, this.vy) || 1;
        const bx = this.x - (this.vx / s) * 2.6, by = this.y - (this.vy / s) * 2.6;
        this.events.push({ t: 'birth', x: bx, y: by });
        for (let n = 0; n < 5; n++) { const a = (n / 5) * 6.28; const it = this.make(1, bx + Math.cos(a) * 0.5, by + Math.sin(a) * 0.5, 'stern'); it.vx = Math.cos(a) * 1.4; it.vy = Math.sin(a) * 1.4; it.r = 0.2; it.units = 3; }
      }
    }
    return this.events;
  }

  /** Geschwungene Schnur vor dem Kern auslegen */
  private strand(): void {
    const g = this.rng, n = 9 + g.int(4), id = this.strandId++, s = Math.hypot(this.vx, this.vy) || 1, a0 = Math.atan2(this.vy / s, this.vx / s) + g.range(-0.5, 0.5), bend = g.range(-0.16, 0.16);
    const ext = Math.min(this.halfW / Math.max(0.2, Math.abs(Math.cos(a0))), this.halfH / Math.max(0.2, Math.abs(Math.sin(a0)))) + 0.6;
    let x = this.x + Math.cos(a0) * ext, y = this.y + Math.sin(a0) * ext, a = a0;
    for (let i = 0; i < n; i++) { const it = this.make(0, x, y, 'perle'); it.data = id; it.seed = i / n; a += bend + 0.1 * Math.sin(i * 0.9); x += Math.cos(a) * 0.62; y += Math.sin(a) * 0.62; }
    this.strands.set(id, n);
  }
  private inner(): [number, number] {
    const a = this.rng.range(0, 6.28);
    return [this.x + Math.cos(a) * (this.halfW + 0.8), this.y + Math.sin(a) * (this.halfH * 0.7)];
  }
  count(sp: Special): number { let n = 0; for (const i of this.items) if (i.sp === sp) n++; return n; }

  private shatter(i: Item, kept: Item[]): void {
    this.events.push({ t: 'break', it: i });
    const n = i.k === 4 ? 7 : 4;
    const before = this.items.length;
    for (let q = 0; q < n; q++) {
      const a = (q / n) * 6.28 + this.rng.next();
      const it = this.make(q % 3 === 0 ? 2 : 1, i.x + Math.cos(a) * i.r * 0.6, i.y + Math.sin(a) * i.r * 0.6);
      it.r = Math.min(it.r, this.r * 0.8); it.vx = Math.cos(a) * 3.2; it.vy = Math.sin(a) * 3.2; it.units *= 0.95; it.data = 9;
      kept.push(it);
    }
    this.items.length = before; // make() hat an die alte Liste angehängt
  }

  /** etwas Besonderes am Bildrand erscheinen lassen */
  spawnSpecial(sp: Special): Item { const [x, y] = this.inner(); return this.make(sp === 'brocken' ? 2 : 1, x, y, sp); }
}

/** Einfacher Spieler: steuert das wertvollste nahe Ding an. Für Tests und Kalibrierung. */
export function botInput(f: Field, p: FieldParams): FieldInput {
  let bx = 0, by = 0, best = 0;
  for (const i of f.items) {
    if (i.caught > 0 || i.sp === 'portal' || i.sp === 'linse') continue;
    if (!f.kann(i.r) && i.sp === '') continue;
    const d = Math.hypot(i.x - f.x, i.y - f.y);
    if (d > 7) continue;
    let s = 0;
    for (const o of f.items) if (o.caught === 0 && f.kann(o.r) && Math.hypot(o.x - i.x, o.y - i.y) < f.reachR(p)) s += o.units;
    s = (s + i.units) / (d + 1.2);
    if (s > best) { best = s; bx = i.x - f.x; by = i.y - f.y; }
  }
  const m = Math.hypot(bx, by);
  return m > 0 ? { on: true, dx: bx / m, dy: by / m } : { on: true, dx: 1, dy: 0 };
}
