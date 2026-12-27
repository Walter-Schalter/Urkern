import * as THREE from 'three';
import { stage } from '../core/data/stages';
import type { KindDef, Stoff } from '../core/data/stages';
import { canEat, Field, Item } from '../core/field';
import { Trails } from './fx';
import { col, Glows } from './mat';
import { felsSchritte } from './fels';
import { molSchritte } from './molekuel';
import { SCHILDE } from './schild';
import { Staub } from './staub';
import { Bruch, bruch, Zeichner } from './zeichner';

interface Slot { x: Stoff; bruch: Bruch; glut: THREE.Color; /** fester Körper: dehnt sich nicht, trudelt */ hart: boolean; /** leuchtet selbst */ hell: number; fein: 0 | 1; cap: number; n: number }
/** Besonderes, an allen Orten gleich */
const SONDER: [string, Stoff, number][] = [['funkel', { fels: 'gold' }, 24], ['komet', { fels: 'eis' }, 40], ['perle', { fels: 'perle' }, 40], ['nebel', { schild: 'nebel0' }, 6], ['nebel1', { schild: 'nebel1' }, 4], ['nebel2', { schild: 'nebel2' }, 4], ['welt', { schild: 'keim' }, 4], ['portal', { schild: 'tor' }, 2], ['linse', { schild: 'linse' }, 2], ['brocken', { fels: 'nugget' }, 2], ['gold', { fels: 'nugget' }, 40]];
/** Farbketten: drei Lichtfarben, die auch bei kleinen Dingen klar auseinanderliegen */
const KETTE = [['#a8ccff', '#3f7cf0'], ['#ffdc8c', '#e88c1c'], ['#ffb0cc', '#d8407c']] as const;

/** Zeichnet alle Dinge des Feldes, ihre Bruchstücke und Spuren */
export class ItemsView extends THREE.Group {
  private slots = new Map<string, Slot>(); private kette = false; private kF = KETTE.map((x) => col(x[0]));
  readonly glows = new Glows(280); readonly spuren = new Trails();
  /** Schein um die Dinge; mit Bloom leuchten sie selbst und brauchen kaum noch einen */
  schein = 1; /** späte Stufen: Beute sichtbar größer, die Regeln bleiben gleich */ private gross = 1; private auch = new Set<string>();
  private q1 = new THREE.Quaternion(); private e = new THREE.Euler(); private axis = new THREE.Vector3();
  readonly staub = new Staub(); private z = new Zeichner();
  constructor() { super(); this.glows.renderOrder = -6; this.add(this.glows, this.spuren, this.staub, this.z); }

  /** Bruchstücke nach dem Einschlag: kleine Stücke aus demselben Material */
  private teile: { key: string; x: number; y: number; vx: number; vy: number; r: number; s: number; t: number; d: number }[] = [];
  splitter(i: Item, f: Field, n: number): void {
    const a = Math.atan2(i.y - f.y, i.x - f.x), key = this.key(i); if (!this.slots.get(key)?.bruch.fest) return;
    for (let k = 0; k < n && this.teile.length < 60; k++) { const b = a + ((k + 0.5) / n - 0.5) * 2.5 + (Math.random() - 0.5) * 0.3, v = (3 + 1.6 * i.k) * (0.55 + 0.7 * Math.random()) * (k ? 1.9 : 1.3); this.teile.push({ key, x: Math.cos(b) * f.r, y: Math.sin(b) * f.r, vx: Math.cos(b) * v, vy: Math.sin(b) * v, r: Math.min(0.42, Math.max(0.1, i.r) * (0.3 + 0.34 * Math.random())) * (k < 1 + i.k / 3 ? 1.25 : 0.2 + 0.45 * Math.random() ** 2), s: Math.random(), t: 0, d: (0.5 + 0.35 * Math.random()) * 2.1 }); }
  }

  /** Explosion: Trümmer rundum, bunt gemischt aus allem, was der Ort hergibt */
  trumm(f: Field, n: number): void {
    const K = ['1', '2', '3', '4'].flatMap((k) => (this.auch.has(k) ? [k, k + 'b'] : [k])).filter((k) => this.slots.get(k)?.bruch.fest); if (!K.length) return; for (let k = 0; k < n && this.teile.length < 60; k++) { const b = (k / n) * 6.283 + Math.random() * 0.3, v = 6 + 11 * Math.random(); this.teile.push({ key: K[k % K.length]!, x: Math.cos(b) * f.r, y: Math.sin(b) * f.r, vx: Math.cos(b) * v, vy: Math.sin(b) * v, r: 0.09 + 0.3 * Math.random() ** 2, s: Math.random(), t: 0, d: (0.8 + 0.7 * Math.random()) * 1.7 }); }
  }
  /** Ein Riese zerreißt auf dem Weg zum Kern: Brocken lösen sich und stürzen voraus */
  private reisse(i: Item, f: Field, r: number, key: string): void {
    if (this.teile.length >= 60 || !this.slots.get(key)?.bruch.fest) return; const b = Math.random() * 6.283, x = i.x - f.x + Math.cos(b) * r * 0.8, y = i.y - f.y + Math.sin(b) * r * 0.8, w = Math.hypot(x, y) || 1, v = 3 + 3 * Math.random();
    this.teile.push({ key, x, y, vx: (-x / w) * v + i.vx * 0.3 - (y / w) * 2.5 * i.spin, vy: (-y / w) * v + i.vy * 0.3 + (x / w) * 2.5 * i.spin, r: 0.12 + 0.24 * Math.random(), s: Math.random(), t: 0, d: 0.9 });
  }

  /** Dinge der alten Größenordnung: schrumpfen mit und fallen am Ende in den Kern */
  private past: Zeichner | null = null; private px = 0; private py = 0;
  dropPast(): void { if (!this.past) return; this.past.free(); this.remove(this.past); this.past = null; }
  shrinkPast(k: number, x: number, y: number): void {
    if (!this.past) return; if (k >= 1) { this.dropPast(); return; }
    const s = 0.13 * (k < 0.55 ? 1 : Math.max(0.001, 1 - ((k - 0.55) / 0.45) ** 2)); this.past.scale.setScalar(s); this.past.rotation.z = Math.max(0, k - 0.5) * 3;
    const c = Math.cos(this.past.rotation.z), q = Math.sin(this.past.rotation.z); this.past.position.set(x - s * (c * this.px - q * this.py), y - s * (q * this.px + c * this.py), 0);
  }
  setStage(n: number, keep = false, x = 0, y = 0): void {
    this.dropPast(); this.teile = [];
    if (keep && this.z.voll) { this.past = this.z; this.px = x; this.py = y; this.z = new Zeichner(); this.add(this.z); }
    this.slots.clear(); this.auch.clear(); const st = stage(n); this.gross = n >= 11 ? 1.35 : 1;
    const slot = (key: string, x: Stoff, cap: number): void => { const b = bruch(x); this.slots.set(key, { x, bruch: b, glut: col(b.glut), hart: !!x.fels || (!!x.schild && !SCHILDE[x.schild].art), hell: x.schild && /stern|sonne|puls|quasar/.test(x.schild) ? 0.4 : 0, fein: key[0] === '0' || key[0] === '1' || key === 'gold' ? 0 : 1, cap, n: 0 }); };
    const L: [string, KindDef, number][] = [['0', st.krumen ?? stage(n - 1).giant, 90], ['1', st.kinds[0], 80], ['2', st.kinds[1], 50], ['3', st.kinds[2], 36], ['4', st.giant, 14]];
    for (const [key, k, cap] of L) { slot(key, k, cap); if (k.auch) { this.auch.add(key); slot(key + 'b', k.auch, cap); } }
    for (const [key, x, cap] of SONDER) slot(key, x, cap);
  }
  /** Bauschritte für alle Formen, einzeln abzuarbeiten */
  formen(): (() => void)[] { return [...felsSchritte(), ...molSchritte()]; }
  /** Farbkettenstufe: drei klar trennbare Farben */
  chainColors(on: boolean): void { this.kette = on; }
  key(i: Item): string { return i.sp === '' ? (this.auch.has(String(i.k)) && (i.seed * 7.3) % 1 > 0.52 ? i.k + 'b' : String(i.k)) : i.sp === 'nebel' && i.hits ? 'nebel' + i.hits : i.sp === 'stern' ? '1' : this.slots.has(i.sp) ? i.sp : '1'; }
  bruch(i: Item): Bruch { return this.slots.get(this.key(i))!.bruch; }
  color(i: Item): THREE.Color { return this.kette && i.sp === '' && i.k < 4 ? this.kF[i.hue % 3]! : this.slots.get(this.key(i))!.glut; }

  update(f: Field, t: number, zoom: number, dt: number): void {
    for (const s of this.slots.values()) s.n = 0;
    this.glows.begin(); this.spuren.begin(dt); const Z = this.z, S = this.staub; Z.begin();
    for (const i of f.items) {
      const key = this.key(i), s = this.slots.get(key); if (!s || s.n >= s.cap) continue; s.n++;
      const eat = i.sp !== '' || (f.tobt ? true : canEat(f.r, i.r)), c = i.caught > 0 ? Math.min(1, i.caught) : 0, born = Math.min(1, i.age * 2.5 + (zoom < 1 ? 1 : 0));
      const near = i.caught > 0 ? Math.min(1, Math.max(0, i.dist / f.r - 0.75) * 2.4) : 1, nah = c > 0 ? Math.max(0, 1 - (i.dist - f.r) / 1.6) : 0;
      // Festes taucht ein, Gas wird beim Einsaugen lang und dünn
      let r = i.r * born * (i.caught > 0 ? (s.hart ? 0.86 + 0.14 * near : 0.62 + 0.38 * near) : 1);
      if (i.k === 4 && i.sp === '' && c > 0) { r *= 1 - 0.6 * c * c; if (Math.random() < dt * 26) { if (s.bruch.fest) this.reisse(i, f, r, key); else S.puff(i.x + (Math.random() - 0.5) * r, i.y + (Math.random() - 0.5) * r, (f.x - i.x) * 1.6, (f.y - i.y) * 1.6, r * 0.4, 0.8, s.bruch.staub, 0.3); } }
      if (i.sp === '' && i.k < 4) r *= this.gross;
      if (i.data === 7 && i.sp === '' && c === 0 && Math.random() < dt * 5) S.puff(i.x, i.y, i.vx * 0.5, i.vy * 0.5, r * 0.8, 0.8, s.bruch.staub, 0.2);
      if (i.wob > 0.01 && !s.hart) r *= 1 + 0.06 * i.wob * Math.sin(i.age * 30);
      if (i.sp === 'funkel') r *= 1 + 0.18 * Math.sin(t * 9 + i.seed * 9);
      const sp = Math.hypot(i.vx, i.vy), a = Math.atan2(i.vy, i.vx), z = i.k === 4 && i.sp === '' ? -i.r * 0.9 : ((i.seed - 0.5) * 2.4 - 0.3) * (1 - c);
      const wackel = i.wob * 0.5 * Math.sin(i.age * 26), dreh = (i.rot + 5 * c * c + wackel) * (i.k < 4 ? 1.5 : 1) + i.seed * 6; // Gefangenes gerät ins Trudeln
      this.q1.setFromAxisAngle(this.axis.set(Math.sin(i.seed * 30), Math.cos(i.seed * 17), 0.55).normalize(), dreh);
      const kf = this.kette && i.sp === '' && i.k < 4 && s.x.schild ? KETTE[i.hue % 3]! : null;
      Z.put(s.x, s.fein, i.x, i.y, z, r, this.q1, s.x.schild && !s.hart ? i.rot * 0.35 + i.seed * 6 + wackel * 0.4 : dreh * 0.6, i.seed, t, c, c * nah * 1.5, eat ? (i.sp || !s.x.fels ? 1 : 0.9) : 0, s.hart ? 0 : Math.min(1.4, i.caught > 0 ? 0.05 * sp : 0.006 * sp), a, i.wob * 0.02, kf?.[0], kf?.[1]);
      const farbe = this.color(i); if (c > 0 && i.k > 0 && Math.random() < dt * 26 * (0.4 + i.k * 0.4)) S.puff(i.x + (Math.random() - 0.5) * r, i.y + (Math.random() - 0.5) * r, i.vx * 0.3, i.vy * 0.3, r * 0.5, 0.7, s.bruch.staub, 0.3);
      if (i.sp === 'funkel' || i.sp === 'komet') this.spuren.mark(i.id, i.x, i.y, r * 0.6, farbe, 0.35, true);
      else if (c > 0 && !s.hart) this.spuren.mark(i.id, i.x - f.x, i.y - f.y, r * 0.5, farbe, Math.min(1, c * 4) * 0.3);
      if (i.sp) this.glows.put(i.x, i.y, z - 0.05, r * 2.6, farbe, i.sp === 'gold' || i.sp === 'brocken' ? 0.26 : 0.4); else if (eat) this.glows.put(i.x, i.y, z - 0.05, r * 1.9, farbe, (0.06 + s.hell * this.schein + 0.22 * c) * (kf ? 1.6 : 1));
    }
    this.teile = this.teile.filter((p) => (p.t += dt) < p.d);
    for (const p of this.teile) { // Bruchstücke fliegen in weitem Bogen, trudeln, ziehen Staub und fallen zurück
      const c = this.slots.get(p.key); if (!c?.bruch.fest) continue;
      const q = p.t / p.d, w = Math.hypot(p.x, p.y) || 1, br = 0.7 + 3.4 * Math.exp(-p.t * 5); p.vx += (-p.x / w * 7 - p.vx * br) * dt; p.vy += (-p.y / w * 7 - p.vy * br) * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (Math.hypot(p.x, p.y) < f.r * 0.82 && p.t > 0.25) { p.t = p.d; continue; }
      this.q1.setFromEuler(this.e.set(p.s * 9 + p.t * (4 + 9 * p.s), p.s * 5 + p.t * 5, p.s * 3)); Z.put(c.bruch.fest, 0, f.x + p.x, f.y + p.y, 0.35 * (p.s - 0.3) * 2, p.r * Math.min(1, (1 - q) * 5), this.q1, 0, p.s, t, 0, 1.5 * Math.exp(-p.t * 6), 1);
      if (p.r > 0.16 && Math.random() < dt * 14) S.puff(f.x + p.x, f.y + p.y, p.vx * 0.2, p.vy * 0.2, p.r * 0.7, 0.6, c.bruch.staub, 0.24);
    }
    this.glows.end(); Z.end(); S.flush();
  }
}
