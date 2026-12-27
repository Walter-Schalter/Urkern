import * as THREE from 'three';
import { stage } from '../core/data/stages';
import type { KindDef } from '../core/data/stages';
import { canEat, Field, Item } from '../core/field';
import { Trails } from './fx';
import { itemGeo } from './geo';
import { col, Glows, ToonMesh } from './mat';
import { FelsMesh, felsSchritte, felsStaub } from './fels';
import { Staub } from './staub';
import type { Fels } from '../core/data/stages';

const NULL = new THREE.Vector3();
interface Slot { mesh: ToonMesh | null; fels: Fels | null; fein: 0 | 1; cap: number; hell: number; a: THREE.Color[]; b: THREE.Color[]; glow: number; n: number }
const shift = (c: string, h: number, s: number, l: number): THREE.Color => col(c).offsetHSL(h, s, l);

const FUNKEL: KindDef = { name: 'Funkelsplitter', geo: 'crystal', pat: 'eis', a: '#fff6b8', b: '#ff9a1a', glow: 0.55 };
const PERLE: KindDef = { name: 'Perle', geo: 'ball', pat: 'hof', a: '#fff0f6', b: '#f07ab0', glow: 0.25 };
const KOMET: KindDef = { name: 'Komet', geo: 'eis', pat: 'eis', a: '#f0fcff', b: '#4ab0ff', glow: 0.5 };
const NEBEL: KindDef = { name: 'Nebel', geo: 'cloud', pat: 'nebel', a: '#ffd0fa', b: '#7a4bff', glow: 0.2 };
const NEBEL1: KindDef = { ...NEBEL, a: '#d8fff8', b: '#1fb8e8', glow: 0.4 }; const NEBEL2: KindDef = { ...NEBEL, a: '#fff6c8', b: '#ff9a2a', glow: 0.55 };
const KEIM: KindDef = { name: 'Welt', geo: 'huelle', pat: 'gelaende', a: '#8af0a0', b: '#2a7aff', glow: 0.1 };
const TOR: KindDef = { name: 'Portal', geo: 'loch', pat: 'loch', a: '#ffe8ff', b: '#a03aff', glow: 1 };
/** Besonderes an realistischen Orten */
const ECHT: Record<string, Fels> = { funkel: 'gold', komet: 'eis', perle: 'perle', brocken: 'nugget', gold: 'nugget' };
const GOLD: KindDef = { name: 'Goldbrocken', geo: 'rock', pat: 'metall', a: '#ffe08a', b: '#b8741a', glow: 0.25 };
const TEIL: KindDef = { name: 'Bruchstück', geo: 'rock', pat: 'facette', a: '#ffffff', b: '#888888', glow: 0 };
const LINSE: KindDef = { name: 'Linse', geo: 'bubble', pat: 'kosmos', a: '#d0fff0', b: '#1fb890', glow: 0.2 };

/** Zeichnet alle Dinge des Feldes: ein Zeichenaufruf je Sorte plus einer für das Leuchten */
export class ItemsView extends THREE.Group {
  private slots = new Map<string, Slot>();
  readonly glows = new Glows(280); readonly spuren = new Trails();
  /** Schein um die Dinge; mit Bloom leuchten sie selbst und brauchen kaum noch einen */
  schein = 1; /** späte Stufen: Beute sichtbar größer, die Regeln bleiben gleich */ private gross = 1; private auch = new Set<string>();
  private halo = new THREE.Color();
  private o = new THREE.Object3D(); private q1 = new THREE.Quaternion(); private m1 = new THREE.Matrix4(); private m2 = new THREE.Matrix4();
  private axis = new THREE.Vector3();
  readonly staub = new Staub(); private fels: [FelsMesh, FelsMesh] | null = null; echt = false;
  constructor() { super(); this.glows.renderOrder = -6; this.add(this.glows, this.spuren, this.staub); }

  /** Bruchstücke nach dem Einschlag: kleine Stücke aus demselben Material */
  private teile: { key: string; hue: number; x: number; y: number; vx: number; vy: number; r: number; s: number; t: number; d: number }[] = [];
  splitter(i: Item, f: Field, n: number): void {
    const a = Math.atan2(i.y - f.y, i.x - f.x), key = this.key(i);
    for (let k = 0; k < n && this.teile.length < 60; k++) { const b = a + ((k + 0.5) / n - 0.5) * 2.5 + (Math.random() - 0.5) * 0.3, v = (3 + 1.6 * i.k) * (0.55 + 0.7 * Math.random()) * (this.echt ? (k ? 1.9 : 1.3) : 1); this.teile.push({ key, hue: i.hue % 3, x: Math.cos(b) * f.r, y: Math.sin(b) * f.r, vx: Math.cos(b) * v, vy: Math.sin(b) * v, r: Math.min(0.42, Math.max(0.1, i.r) * (0.3 + 0.34 * Math.random())) * (this.echt ? (k < 1 + i.k / 3 ? 1.25 : 0.2 + 0.45 * Math.random() ** 2) : 1), s: Math.random(), t: 0, d: (0.5 + 0.35 * Math.random()) * (this.echt ? 2.1 : 1) }); }
  }

  /** Explosion: Trümmer rundum, bunt gemischt aus allem, was der Ort hergibt */
  trumm(f: Field, n: number): void {
    const K = ['1', '2', '3', '4'].flatMap((k) => (this.auch.has(k) ? [k, k + 'b'] : [k])); for (let k = 0; k < n && this.teile.length < 60; k++) { const b = (k / n) * 6.283 + Math.random() * 0.3, v = 6 + 11 * Math.random(); this.teile.push({ key: K[k % K.length]!, hue: k % 3, x: Math.cos(b) * f.r, y: Math.sin(b) * f.r, vx: Math.cos(b) * v, vy: Math.sin(b) * v, r: 0.09 + 0.3 * Math.random() ** 2, s: Math.random(), t: 0, d: (0.8 + 0.7 * Math.random()) * (this.echt ? 1.7 : 1) }); }
  }
  /** Ein Riese zerreißt auf dem Weg zum Kern: Brocken lösen sich und stürzen voraus */
  private reisse(i: Item, f: Field, r: number, key: string): void {
    if (this.teile.length >= 60) return; const b = Math.random() * 6.283, x = i.x - f.x + Math.cos(b) * r * 0.8, y = i.y - f.y + Math.sin(b) * r * 0.8, w = Math.hypot(x, y) || 1, v = 3 + 3 * Math.random();
    this.teile.push({ key, hue: i.hue % 3, x, y, vx: (-x / w) * v + i.vx * 0.3 - (y / w) * 2.5 * i.spin, vy: (-y / w) * v + i.vy * 0.3 + (x / w) * 2.5 * i.spin, r: 0.12 + 0.24 * Math.random(), s: Math.random(), t: 0, d: 0.9 });
  }

  /** Dinge der alten Größenordnung: schrumpfen mit und fallen am Ende in den Kern */
  private past: THREE.Group | null = null; private px = 0; private py = 0;
  dropPast(): void { if (!this.past) return; for (const m of [...this.past.children]) (m as ToonMesh | FelsMesh).free(); this.remove(this.past); this.past = null; }
  shrinkPast(k: number, x: number, y: number): void {
    if (!this.past) return; if (k >= 1) { this.dropPast(); return; }
    const s = 0.13 * (k < 0.55 ? 1 : Math.max(0.001, 1 - ((k - 0.55) / 0.45) ** 2)); this.past.scale.setScalar(s); this.past.rotation.z = Math.max(0, k - 0.5) * 3;
    const c = Math.cos(this.past.rotation.z), q = Math.sin(this.past.rotation.z); this.past.position.set(x - s * (c * this.px - q * this.py), y - s * (q * this.px + c * this.py), 0);
  }
  setStage(n: number, keep = false, x = 0, y = 0): void {
    this.dropPast(); this.teile = [];
    if (keep) { this.past = new THREE.Group(); this.px = x; this.py = y; this.add(this.past); }
    for (const s of this.slots.values()) { if (!s.mesh) continue; this.remove(s.mesh); if (keep && s.n) this.past!.add(s.mesh); else s.mesh.free(); }
    if (this.fels) for (const m of this.fels) { this.remove(m); if (keep && m.n) this.past!.add(m); else m.free(); } this.fels = null;
    this.slots.clear();
    const st = stage(n); this.echt = !!st.echt; if (st.echt) { this.fels = [new FelsMesh(0, 260), new FelsMesh(1, 100)]; this.add(...this.fels); } this.gross = n >= 11 ? 1.35 : 1;
    const crumbSrc = st.krumen ?? (n > 0 ? stage(n - 1).giant : st.kinds[0]);
    const crumb: KindDef = st.krumen || n === 0 ? crumbSrc : { ...crumbSrc, glow: 0.55 };
    const lift = n > 0 && !st.krumen ? 0.24 : 0;
    const list: [string, KindDef, number, number][] = [
      ['0', crumb, 90, lift], ['1', st.kinds[0], 80, 0], ['2', st.kinds[1], 50, 0], ['3', st.kinds[2], 36, 0], ['4', st.giant, 14, 0],
      ['funkel', FUNKEL, 24, 0], ['komet', KOMET, 40, 0], ['perle', PERLE, 40, 0], ['nebel', NEBEL, 6, 0], ['nebel1', NEBEL1, 4, 0], ['nebel2', NEBEL2, 4, 0], ['welt', KEIM, 4, 0], ['portal', TOR, 2, 0], ['linse', LINSE, 2, 0], ['teil', TEIL, 60, 0], ['brocken', GOLD, 2, 0], ['gold', GOLD, 40, 0],
    ];
    this.auch.clear();
    for (const [key, k, cap] of [...list]) if (k.auch) { this.auch.add(key); list.push([key + 'b', k.auch, cap, 0]); }
    for (const [key, k, cap, up] of list) {
      const fels = st.echt ? k.fels ?? ECHT[key] ?? null : null, klein = key[0] === '0' || key[0] === '1' || key === 'teil' || key === 'gold';
      const mesh = fels ? null : new ToonMesh(itemGeo(k.geo, klein), k.pat, cap); if (mesh) { mesh.visible = false; this.add(mesh); }
      const v = [0, 0.05, -0.065], li = [0, -0.07, 0.03];
      this.slots.set(key, { mesh, fels, cap, fein: klein ? 0 : 1, hell: k.pat === 'stern' || k.pat === 'strahl' ? 0.55 : 0, glow: k.glow, n: 0, a: v.map((h, j) => shift(k.a, h, up, up + li[j]!)), b: v.map((h, j) => shift(k.b, h * 1.4, up, up + li[j]!)) });
    }
  }
  /** Bauschritte für die Formen einer Stufe, einzeln abzuarbeiten */
  formen(n: number): (() => void)[] { const s = stage(n); if (s.echt) return felsSchritte(); return [...s.kinds, s.giant, ...(s.krumen ? [s.krumen] : [])].flatMap((k) => (k.auch ? [k, k.auch] : [k])).flatMap((k) => [() => void itemGeo(k.geo), () => void itemGeo(k.geo, true)]); }
  /** Farbkettenstufe: drei klar trennbare Farben */
  chainColors(on: boolean): void {
    if (!on) return;
    const C = [['#8ae6ff', '#1f6cff'], ['#ffe98a', '#ff9a1f'], ['#ff9ad8', '#e0288a']];
    for (const k of ['0', '1', '2', '3', '0b', '1b', '2b', '3b']) { const s = this.slots.get(k); if (!s) continue; s.a = C.map((x) => col(x[0]!)); s.b = C.map((x) => col(x[1]!)); }
  }
  key(i: Item): string { return i.sp === '' ? (this.auch.has(String(i.k)) && (i.seed * 7.3) % 1 > 0.52 ? i.k + 'b' : String(i.k)) : i.sp === 'nebel' && i.hits ? 'nebel' + i.hits : i.sp === 'stern' ? '1' : this.slots.has(i.sp) ? i.sp : '1'; }
  sorte(i: Item): Fels | null { return this.slots.get(this.key(i))?.fels ?? null; }
  color(i: Item): THREE.Color { const s = this.slots.get(this.key(i))!; return s.a[i.hue % 3]!; }

  update(f: Field, t: number, zoom: number, dt: number): void {
    for (const s of this.slots.values()) s.n = 0;
    this.glows.begin(); this.spuren.begin(dt); const F = this.fels; if (F) { F[0].begin(); F[1].begin(); }
    const o = this.o;
    for (const i of f.items) {
      const s = this.slots.get(this.key(i));
      if (!s || s.n >= s.cap) continue;
      const eat = i.sp !== '' || (f.tobt ? true : canEat(f.r, i.r));
      const c = i.caught > 0 ? Math.min(1, i.caught) : 0;
      const born = Math.min(1, i.age * 2.5 + (zoom < 1 ? 1 : 0));
      // Schrumpfen erst ganz am Ende, vorher deutliche Dehnung in Zugrichtung
      const near = i.caught > 0 ? Math.min(1, Math.max(0, i.dist / f.r - 0.75) * 2.4) : 1;
      let r = i.r * born * (i.caught > 0 ? 0.62 + 0.38 * near : 1);
      if (s.fels && c > 0) r = i.r * born * (0.86 + 0.14 * near); // Stein schrumpft nicht, er taucht ein
      if (i.k === 4 && i.sp === '' && c > 0) { r *= 1 - 0.6 * c * c; if (Math.random() < dt * 26) this.reisse(i, f, r, this.key(i)); }
      if (i.sp === '' && i.k < 4) r *= this.gross;
      if (i.data === 7 && i.sp === '' && s.fels && c === 0 && Math.random() < dt * 5) this.staub.puff(i.x, i.y, i.vx * 0.5, i.vy * 0.5, r * 0.8, 0.8, felsStaub(s.fels), 0.2);
      if (i.wob > 0.01 && !s.fels) r *= 1 + 0.1 * i.wob * Math.sin(i.age * 34);
      if (i.sp === 'funkel') r *= 1 + 0.18 * Math.sin(t * 9 + i.seed * 9);
      const sp = Math.hypot(i.vx, i.vy);
      const st = s.fels ? 1 : 1 + Math.min(2.6, (i.caught > 0 ? 0.07 * sp : 0.012 * sp)) + (c > 0 && c < 0.16 ? 0.12 * Math.sin(t * 70) : 0);
      const a = Math.atan2(i.vy, i.vx);
      const z = i.k === 4 && i.sp === '' ? -i.r * 0.9 : ((i.seed - 0.5) * 2.4 - 0.3) * (1 - c);
      // Welt = T(pos) · R(a) · S(Dehnung) · R(-a) · Eigendrehung · r
      o.position.set(i.x, i.y, z); o.rotation.set(0, 0, a); o.scale.set(st, 1 / Math.sqrt(st), 1 / Math.sqrt(st)); o.updateMatrix();
      this.axis.set(Math.sin(i.seed * 30), Math.cos(i.seed * 17), 0.55).normalize();
      this.q1.setFromAxisAngle(this.axis, (i.rot + (s.fels ? 5 * c * c + i.wob * 0.5 * Math.sin(i.age * 26) : 0)) * (s.fels && i.k < 4 ? 1.5 : 1) + i.seed * 6); // gefangener Stein gerät ins Trudeln
      this.m1.makeRotationZ(-a); this.m2.compose(NULL, this.q1, this.axis.set(r, r, r));
      o.matrix.multiply(this.m1).multiply(this.m2);
      if (s.fels && F) {
        const nah = Math.max(0, 1 - (i.dist - f.r) / 1.6); s.n++; F[s.fein].put(o.matrix, s.fels, i.seed, c > 0 ? c * nah * 1.5 : 0, eat ? (i.sp ? 1 : 0.9) : 0, i.wob * 0.02);
        this.halo.copy(s.b[0]!).lerp(s.a[0]!, 0.4);
        if (c > 0) { if (i.k > 0 && Math.random() < dt * 26 * (0.4 + i.k * 0.4)) this.staub.puff(i.x + (Math.random() - 0.5) * r, i.y + (Math.random() - 0.5) * r, i.vx * 0.3, i.vy * 0.3, r * 0.5, 0.7, felsStaub(s.fels), 0.3); }
        if (i.sp === 'funkel' || i.sp === 'komet') this.spuren.mark(i.id, i.x, i.y, r * 0.6, this.halo, 0.35, true);
        if (i.sp) this.glows.put(i.x, i.y, z - 0.05, r * 2.6, this.halo, i.sp === 'gold' || i.sp === 'brocken' ? 0.26 : 0.42); else if (eat) this.glows.put(i.x, i.y, z - 0.05, r * 1.9, this.halo, 0.05 + 0.25 * c);
        continue;
      }
      if (!s.mesh) continue;
      s.mesh.setMatrixAt(s.n, o.matrix);
      const A = s.a[i.hue % 3]!, B = s.b[i.hue % 3]!;
      s.mesh.look(s.n++, A, B, s.glow + c * 0.12 + (i.data === 2 ? 0.6 : 0), i.seed, eat ? 1 : 0, c * c * 0.05 + i.wob * 0.05, c);
      if (c > 0) this.spuren.mark(i.id, i.x - f.x, i.y - f.y, r * 0.8, this.halo.copy(B).lerp(A, 0.5), Math.min(1, c * 4) * (0.8 + 0.08 * i.k));
      else if (i.sp === 'funkel' || i.sp === 'komet') this.spuren.mark(i.id, i.x, i.y, r * 0.8, this.halo.copy(B).lerp(A, 0.5), 0.7, true);
      if (eat) this.glows.put(i.x, i.y, z - 0.05, r * (i.sp ? 4.2 : 2.3) * (1 + c * 0.5), this.halo.copy(B).lerp(A, 0.45), (i.sp ? 0.75 : (0.26 + 0.2 * s.glow) * this.schein + s.hell) * (1 + c));
    }
    this.teile = this.teile.filter((p) => (p.t += dt) < p.d);
    for (const p of this.teile) {
      // fliegen weg, werden langsamer und stürzen wieder in den Kern
      const c = this.slots.get(p.key), s = this.slots.get('teil'); if (!s || !c || s.n >= s.cap) continue;
      if (c.fels && F) { // Bruchstücke fliegen in weitem Bogen, trudeln, ziehen Staub und fallen zurück
        const q = p.t / p.d, w = Math.hypot(p.x, p.y) || 1; const br = 0.7 + 3.4 * Math.exp(-p.t * 5); p.vx += (-p.x / w * 7 - p.vx * br) * dt; p.vy += (-p.y / w * 7 - p.vy * br) * dt; p.x += p.vx * dt; p.y += p.vy * dt; const l = Math.hypot(p.x, p.y); if (l < f.r * 0.82 && p.t > 0.25) { p.t = p.d; continue; }
        o.position.set(f.x + p.x, f.y + p.y, 0.35 * (p.s - 0.3) * 2); o.rotation.set(p.s * 9 + p.t * (4 + 9 * p.s), p.s * 5 + p.t * 5, p.s * 3); o.scale.setScalar(p.r * Math.min(1, (1 - q) * 5)); o.updateMatrix(); F[0].put(o.matrix, c.fels, p.s, 1.5 * Math.exp(-p.t * 6), 1); // nicht am Slot zählen: dessen altes Netz hat keine Matrizen
        if (p.r > 0.16 && Math.random() < dt * 14) this.staub.puff(f.x + p.x, f.y + p.y, p.vx * 0.2, p.vy * 0.2, p.r * 0.7, 0.6, felsStaub(c.fels), 0.24); continue;
      }
      if (!s.mesh) continue; const q = p.t / p.d; p.vx += (-p.x * 9 * q - p.vx * 2.2) * dt; p.vy += (-p.y * 9 * q - p.vy * 2.2) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      o.position.set(f.x + p.x, f.y + p.y, 0.5); o.rotation.set(p.s * 9 + p.t * 9, p.s * 5 + p.t * 7, 0); o.scale.set(p.r * (1 - q * q), p.r * (0.55 + 0.4 * p.s) * (1 - q * q), p.r * 0.7 * (1 - q * q)); o.updateMatrix(); s.mesh.setMatrixAt(s.n, o.matrix); s.mesh.look(s.n++, c.a[p.hue]!, c.b[p.hue]!, 0.75 * (1 - q) ** 2, p.s, 1);
    }
    this.glows.end();
    if (F) for (const m of F) m.end(); this.staub.flush();
    for (const s of this.slots.values()) { if (!s.mesh) continue; s.mesh.count = s.n; s.mesh.visible = s.n > 0; if (s.n) s.mesh.flush(); }
  }
}
