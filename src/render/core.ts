import * as THREE from 'three';
import { stage } from '../core/data/stages';
import type { Fels, Schild } from '../core/data/stages';
import { Rng } from '../core/rng';
import { FELSTREFFER, FelsMesh, felsKern } from './fels';
import { NOISE } from './glsl';
import type { Typ } from './himmel';
import { additive, col, U } from './mat';
import { kernPlan, MolekuelMesh } from './molekuel';
import { SchildMesh } from './schild';
import type { Tief } from './tief';

const V3 = THREE.Vector3;
const corona = (a: string, b: string): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    ...additive, uniforms: { ...U, a: { value: col(a) }, b: { value: col(b) }, k: { value: 1 } },
    vertexShader: `varying vec2 u; void main(){ u=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uT,k; uniform vec3 a,b; varying vec2 u; ${NOISE} void main(){ float d=length(u)*2.6; float an=atan(u.y,u.x); float f=n2(vec2(cos(an),sin(an))*3.+vec2(uT*.25,d*.7-uT*.4))*.6+n2(vec2(cos(an),sin(an))*8.-vec2(uT*.3,d))*.4; float g=exp(-(d-1.)*(2.4-1.6*f))*smoothstep(2.6,1.3,d); gl_FragColor=vec4(mix(b,a,g)*clamp(g,0.,1.)*k*.8,1.); }`,
  }));
  m.scale.setScalar(2.6); m.renderOrder = -5; return m;
};

/** Punktwolke für Haufen, Nebel, Galaxien */
function points(n: number, f: (i: number, v: THREE.Vector3, c: THREE.Color, z: () => number) => number, spin = 0): THREE.Points {
  const rg = new Rng(n * 7919 + 11), zu = (): number => rg.next();
  const p = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n);
  const v = new V3(), k = new THREE.Color();
  for (let i = 0; i < n; i++) { s[i] = f(i, v, k, zu); p.set([v.x, v.y, v.z], i * 3); c.set([k.r, k.g, k.b], i * 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('c', new THREE.BufferAttribute(c, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    ...additive, uniforms: { ...U, px: PX, spin: { value: spin } },
    vertexShader: `attribute vec3 c; attribute float s; uniform float uT,px,spin; varying vec3 v; varying float z; void main(){ z=s; vec3 p=position; float r=length(p.xy)+.15; float a=uT*spin/r; p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy; v=c*(.75+.25*sin(uT*2.+position.x*40.)); vec4 m=modelViewMatrix*vec4(p,1.); float sc=length(modelMatrix[0].xyz); gl_PointSize=max(1.,s*sc*px/-m.z); gl_Position=projectionMatrix*m; }`,
    fragmentShader: `varying vec3 v; varying float z; void main(){ float d=length(gl_PointCoord*2.-1.); float g=exp(-d*d*3.8)*(1.-smoothstep(.7,1.,d)); if(z>.2){ vec2 q=abs(gl_PointCoord*2.-1.); g=exp(-d*d*26.)*1.1+(exp(-q.x*22.)*exp(-q.y*3.2)+exp(-q.y*22.)*exp(-q.x*3.2))*.75*(1.-smoothstep(.6,1.,d)); } gl_FragColor=vec4(mix(v,vec3(1.),clamp(g*g*.6,0.,1.))*g,1.); }`,
  }));
  m.frustumCulled = false; return m;
}
export const PX = { value: 1000 };

type Up = (t: number, dt: number, energy: number) => void;

/** Sichtbarer Kern einer Stufe. Radius der Form etwa 1. Festes rollt mit der Bewegung, Gas dreht sich träge. */
export class CoreView extends THREE.Group {
  private ups: Up[] = [];
  readonly shape = new THREE.Group();
  hit = 0; /** Hitze vor und im Rausch, 0..1 */ glut = 0;
  /** Was mit der Bewegung rollt, und wie willig */
  private stein: THREE.Object3D | null = null; private willig = 1; private drall = new V3(0.05, 0.16, 0.03); private dreh = new THREE.Quaternion(); private achse = new V3();
  /** Treffer bei Winkel a mit Wucht k: Der Kern bekommt einen Stoß zur Seite */
  stoss(a: number, k: number): void { const q = (Math.random() - 0.5) * k; this.drall.x += Math.sin(a) * k * 0.5; this.drall.y -= Math.cos(a) * k * 0.5; this.drall.z += q; if (this.drall.length() > 1.6) this.drall.setLength(1.6); }
  rolle(vx: number, vy: number, dt: number): void {
    if (!this.stein) return; const d = this.drall; d.x += (0.05 - vy * 0.13 - d.x) * Math.min(1, dt * 1.3); d.y += (0.16 + vx * 0.13 - d.y) * Math.min(1, dt * 1.3); d.z += (0.03 - d.z) * Math.min(1, dt * 1.3);
    const w = d.length(); if (w > 1e-4) this.stein.quaternion.premultiply(this.dreh.setFromAxisAngle(this.achse.copy(d).divideScalar(w), w * dt * this.willig));
  }
  constructor(readonly n: number) {
    super(); this.add(this.shape); const s = stage(n);
    (this as unknown as Record<string, (a: string, b: string, c: string) => void>)['b_' + s.core]!(s.coreA, s.coreB, s.coreC);
  }
  update(t: number, dt: number, energy: number): void { this.hit = Math.max(0, this.hit - dt * 4.5); for (const u of this.ups) u(t, dt, energy); }

  /** Körper aus echtem Gestein; glut = wie stark Hitze im Rausch durchschlägt */
  private felsig(m: ReturnType<typeof felsKern>, willig = 1): void { this.shape.add(m); this.stein = m; this.willig = willig; const k = m.material.uniforms.kI!.value as THREE.Vector4; this.ups.push(() => { k.y = 0.1 + 1.25 * this.glut * this.glut + 0.15 * this.hit; }); }
  /** Kugel mit Oberfläche: Mond, Planet, Stern */
  private kugel(t: Typ, a: string, b: string, r: number, s: number, ring = 0, willig = 0.5): void {
    const m = new SchildMesh(0, 1, true); m.renderOrder = -2; this.shape.add(m); const o = this.stein = new THREE.Object3D(); this.willig = willig; const Q = m.material.uniforms.uQ!.value as THREE.Matrix3, M = new THREE.Matrix4();
    this.ups.push(() => { Q.setFromMatrix4(M.makeRotationFromQuaternion(o.quaternion)); m.begin(); m.put(0, 0, r, r, 'mond', s, 0, 0, 2, 0, 0, { t, a, b, ring }, undefined, undefined, 0.9 * this.glut * this.glut); m.end(); });
  }
  /** Gas, Licht und Staub: mehrere Schichten übereinander, jede (x, y, z, Größe, Art, Farben, Drehung) */
  private gas(L: { x?: number; y?: number; z?: number; r: number; t: Tief; a: string; b: string; s: number; w?: number; bahn?: number; tempo?: number }[], order = -2): SchildMesh {
    const m = new SchildMesh(1, L.length); m.renderOrder = order; this.shape.add(m);
    this.ups.push((t) => { m.begin(); L.forEach((l, i) => { const w = l.bahn ? t * (l.tempo ?? 0.3) + i * 2.4 : 0, x = l.bahn ? Math.cos(w) * l.bahn : l.x ?? 0, y = l.bahn ? Math.sin(w) * l.bahn * 0.42 + 0.2 * l.bahn * Math.cos(w) : l.y ?? 0, z = l.bahn ? Math.sin(w) * -0.8 : l.z ?? 0; m.put(x, y, z, l.r, 'galaxie', l.s, t * (l.w ?? 0), 0, 2, 0, 0, { t: l.t, a: l.a, b: l.b }, undefined, undefined, 0.8 * this.glut); }); m.end(); });
    return m;
  }
  /** Himmelskörper auf geneigten Bahnen, vorn vor dem Kern, hinten dahinter */
  private monde(L: { S: Schild; fest?: { t: Typ; a: string; b: string; ring?: number }; r: number; sp: number; size: number; tilt: number; turn: number; s: number }[]): void {
    const v = new SchildMesh(0, L.length), h = new SchildMesh(0, L.length); v.renderOrder = -1; h.renderOrder = -4; this.shape.add(v, h); const Q = L.map((l) => new THREE.Quaternion().setFromEuler(new THREE.Euler(l.tilt, 0, l.turn, 'ZXY'))), p = new V3();
    this.ups.push((t) => { v.begin(); h.begin(); L.forEach((l, i) => { const a = t * l.sp + i * 2.1; p.set(Math.cos(a) * l.r, Math.sin(a) * l.r, 0).applyQuaternion(Q[i]!); (p.z > 0 ? v : h).put(p.x, p.y, p.z, l.size, l.S, l.s, t * 0.3, 0, 1, 0, 0, l.fest); }); v.end(); h.end(); });
  }
  /** Lose Brocken, die um den Kern treiben */
  private brocken(n: number, sorte: Fels, r: number, size: number): void {
    const m = new FelsMesh(0, n), o = new THREE.Object3D(); this.shape.add(m);
    this.ups.push((t) => { m.begin(); for (let i = 0; i < n; i++) { const a = t * (0.22 + 0.04 * (i % 4)) + i * 2.4, d = r + 0.1 * (i % 3); o.position.set(Math.cos(a) * d, Math.sin(a) * d * 0.32 + 0.12 * Math.sin(i * 3), Math.sin(a) * d * 0.9); o.rotation.set(t * 0.6 + i, t * 0.4, i); o.scale.setScalar(size * (0.35 + 0.9 * ((i * 0.618) % 1) ** 2)); o.updateMatrix(); m.put(o.matrix, sorte, (i * 0.377) % 1, 0, 2); } m.end(); });
  }
  /** Feiner Staub oder ferne Sterne ringsum */
  private flimmer(n: number, a: string, b: string, r: number, weit: number, size: number, spin: number): void { this.shape.add(points(n, (i, v, c, z) => { v.setFromSphericalCoords(r + weit * z(), Math.acos(1 - 2 * z()), z() * 6.283); c.set(i % 3 ? a : b).multiplyScalar(0.35 + 0.6 * z()); return size * (0.5 + z()); }, spin)); }
  private molekuel(was: 'atomkern' | 'eiweiss', r: number, zitter: number): void {
    const p = kernPlan(was), m = new MolekuelMesh(p.n), o = this.stein = new THREE.Object3D(); this.shape.add(m);
    this.ups.push((t, _d, e) => { m.begin(); m.bau(p, 0, 0, 0, r, o.quaternion, t, 0.3, 0.9 * this.glut, 2, zitter * (1 + e + 2 * this.glut)); m.end(); });
  }

  b_atom(): void {
    this.molekuel('atomkern', 0.46, 0.03); this.gas([{ r: 0.98, t: 'orbital', a: '#7cc8d0', b: '#c08898', s: 0.31, w: 0.12, z: -0.1 }, { r: 0.92, t: 'wolke', a: '#8fd0dc', b: '#3c6c94', s: 0.7, w: -0.1, z: -0.4 }]);
    this.gas([{ r: 0.1, t: 'wolke', a: '#d0f2ff', b: '#5a9cc8', s: 0.2, bahn: 1.02, tempo: 1.7 }, { r: 0.085, t: 'wolke', a: '#d0f2ff', b: '#5a9cc8', s: 0.6, bahn: 0.88, tempo: -2.1 }], -1);
  }
  b_molekuel(): void { this.molekuel('eiweiss', 1.02, 0.012); }
  b_staub(A: string, B: string): void { this.felsig(felsKern('staub', 'staub', 'regolith', 0.32, '#cbb296', FELSTREFFER, 0.5)); this.flimmer(50, A, B, 1.05, 0.5, 0.035, 0.2); }
  b_kiesel(): void { this.felsig(felsKern('kiesel', 'granit', 'bruch', 0.22, '#eadcd2', FELSTREFFER, 0.55)); this.brocken(7, 'kiesel', 1.32, 0.07); }
  b_meteorit(A: string, B: string, C: string): void {
    // Ein echter Brocken: Schmelzkruste mit Daumenmulden, darunter Glut in den Rissen. Er rollt träge und bekommt bei Treffern Drall.
    const m = felsKern('meteorit', 'glut', 'kruste', 0.72, '#968a86', FELSTREFFER); this.shape.add(m); this.stein = m;
    const c = corona(C, B), k = (c.material as THREE.ShaderMaterial).uniforms.k!; c.scale.setScalar(2.2); this.add(c);
    this.ups.push((_t, _dt, e) => { k.value = 0.1 + 0.14 * e + 0.12 * this.hit; (m.material.uniforms.kI!.value as THREE.Vector4).y = Math.min(1.15, 0.8 + 0.4 * e + 0.3 * this.hit) + 0.28 * this.glut; });
    this.shape.add(points(26, (i, v, k) => { v.setFromSphericalCoords(1.1 + 0.45 * ((i * 0.37) % 1), i * 2.4, i * 1.1); k.set(i % 3 ? B : C); return 0.05 + 0.08 * ((i * 0.61) % 1); }, 0.5));
  }
  b_asteroid(): void { this.felsig(felsKern('asteroid', 'regolith', 'chondrit', 0.36, '#c4b4a2', FELSTREFFER, 0.5)); this.brocken(11, 'splitt', 1.34, 0.09); }
  b_mond(): void { this.kugel('mond', '#c2beb8', '#66656a', 1, 0.42); this.brocken(12, 'mondstein', 1.36, 0.06); }
  b_planet(): void {
    this.kugel('erde', '#8fa06a', '#27619c', 1, 0.27, 0, 0.4);
    this.monde([{ S: 'mond', r: 1.72, sp: 0.6, size: 0.17, tilt: 1.18, turn: 0.42, s: 0.61 }, { S: 'mond', r: 1.42, sp: -0.95, size: 0.08, tilt: 1.32, turn: -0.5, s: 0.13 }]);
  }
  b_riese(): void {
    this.kugel('gas', '#dcc6a2', '#a26a48', 0.94, 0.36, 1, 0.35);
    this.monde([{ S: 'eiswelt', r: 1.74, sp: 0.55, size: 0.1, tilt: 1.3, turn: 0.2, s: 0.4 }, { S: 'glutwelt', r: 1.5, sp: -0.8, size: 0.065, tilt: 1.25, turn: -0.35, s: 0.2 }, { S: 'mond', r: 1.95, sp: 0.4, size: 0.075, tilt: 1.35, turn: 0.55, s: 0.8 }]);
  }
  b_stern(): void { this.kugel('stern', '#ffdc98', '#f08a2a', 1, 0.44, 0, 0.3); }
  b_system(): void {
    this.kugel('stern', '#ffe4b4', '#f0a04a', 0.46, 0.2, 0, 0.3); const T = 1.16, W = 0.25;
    this.monde([{ S: 'glutwelt', r: 0.68, sp: 1.5, size: 0.075, tilt: T, turn: W, s: 0.3 }, { S: 'erde', r: 0.9, sp: 0.95, size: 0.12, tilt: T, turn: W, s: 0.5 }, { S: 'wueste', r: 1.1, sp: 0.7, size: 0.085, tilt: T, turn: W, s: 0.1 }, { S: 'ringplanet', r: 1.42, sp: 0.45, size: 0.18, tilt: T, turn: W, s: 0.7, fest: { t: 'gas', a: '#dcc89c', b: '#a8865a', ring: 1 } }, { S: 'ozean', r: 1.7, sp: 0.32, size: 0.11, tilt: T, turn: W, s: 0.9 }]);
    const g = points(260, (i, v, c, z) => { const a = z() * 6.283, r = 1.24 + 0.06 * (z() + z() - 1); v.set(Math.cos(a) * r, Math.sin(a) * r, 0.03 * (z() - 0.5)); c.set(i % 3 ? '#8a7460' : '#c8b08c').multiplyScalar(0.5 + 0.5 * z()); return 0.012 + 0.016 * z(); }, 0.25); g.quaternion.setFromEuler(new THREE.Euler(T, 0, W, 'ZXY')); this.shape.add(g);
  }
  b_haufen(): void { this.gas([{ r: 1.3, t: 'offen', a: '#7c9cd8', b: '#34508c', s: 0.3, w: 0.02, z: -0.3 }, { r: 1.12, t: 'haufen', a: '#fff0dc', b: '#9cbcff', s: 0.62, w: 0.05 }]); this.flimmer(110, '#c4d8ff', '#ffd8a8', 0.7, 0.75, 0.04, 0.06); }
  b_nebel(): void { this.gas([{ r: 1.42, t: 'nebel', a: '#6cb0b4', b: '#2c5078', s: 0.71, w: -0.015, z: -0.4 }, { r: 1.24, t: 'nebel', a: '#f49c88', b: '#94384c', s: 0.23, w: 0.02 }, { r: 0.7, t: 'offen', a: '#ffd8c8', b: '#a05878', s: 0.5, w: 0.03, z: 0.2, y: 0.1 }]); this.flimmer(40, '#ffeee4', '#c8e0ff', 0.2, 1, 0.045, 0.02); }
  b_galaxie(): void { this.gas([{ r: 1.42, t: 'spirale', a: '#ffdcae', b: '#7c9cf0', s: 0.37, w: 0.05 }]); this.gas([{ r: 0.2, t: 'ellipse', a: '#ffdcb4', b: '#b88054', s: 0.4, bahn: 1.34, tempo: 0.25 }], -1); this.flimmer(60, '#ffe4c8', '#c8d4ff', 0.8, 0.8, 0.03, 0.03); }
  b_netz(): void {
    this.gas([{ r: 1.42, t: 'netz', a: '#f0c494', b: '#3c5c90', s: 0.44, w: 0.015, z: -0.2 }, { r: 0.34, t: 'spirale', a: '#ffdcb0', b: '#80a0f0', s: 0.12, x: 0.36, y: 0.38, w: 0.08 }, { r: 0.26, t: 'ellipse', a: '#ffd8a8', b: '#b07c54', s: 0.52, x: -0.46, y: -0.12 }, { r: 0.28, t: 'spirale', a: '#ffe4c4', b: '#a090e8', s: 0.83, x: 0.16, y: -0.54, w: -0.07 }, { r: 0.22, t: 'spirale', a: '#ffd0a0', b: '#70b0d8', s: 0.31, x: -0.3, y: 0.6, w: 0.06 }, { r: 0.18, t: 'quasar', a: '#fff0dc', b: '#90a0f0', s: 0.7, x: 0.02, y: 0.04 }]);
  }
  b_multi(): void {
    this.gas([{ r: 1.3, t: 'blase', a: '#dccce8', b: '#4c3c84', s: 0.36, w: 0.015, z: -0.2 }, { r: 0.44, t: 'spirale', a: '#ffe0b8', b: '#8c98f0', s: 0.21, w: 0.09 }, { r: 0.26, t: 'spirale', a: '#ffd4a4', b: '#c088c8', s: 0.57, x: 0.52, y: 0.32, w: -0.07 }, { r: 0.24, t: 'ringgalaxie', a: '#ffd4a0', b: '#74a8e8', s: 0.4, x: -0.5, y: 0.38 }, { r: 0.22, t: 'ellipse', a: '#ffe0bc', b: '#b88858', s: 0.9, x: -0.4, y: -0.48 }, { r: 0.24, t: 'spirale', a: '#e8f0ff', b: '#6c98d8', s: 0.75, x: 0.42, y: -0.5, w: 0.08 }]);
    this.flimmer(50, '#f0e4ff', '#ffe4c8', 0.3, 0.8, 0.035, 0.03);
  }
  /** Endlos: Hülle, Inneres und Begleiter aus demselben Baukasten, in den Farben der Stufe */
  b_endlos(A: string, B: string, C: string): void {
    const j = this.n, H = (['blase', 'netz', 'nebel', 'offen', 'ringnebel'] as const)[j % 5]!, I = (['spirale', 'quasar', 'haufen', 'loch', 'ringgalaxie', 'falte', 'paar'] as const)[(j * 3) % 7]!, s = (k: number): number => (j * 0.377 + k * 0.29) % 1;
    this.gas([{ r: 1.36, t: H, a: A, b: B, s: s(0), w: 0.015, z: -0.3 }, { r: 0.78, t: I, a: C, b: A, s: s(1), w: 0.06 }]); this.gas([{ r: 0.17, t: 'spirale', a: C, b: B, s: s(2), bahn: 1.3, tempo: 0.4 }, { r: 0.13, t: 'haufen', a: A, b: C, s: s(3), bahn: 1.1, tempo: -0.55 }], -1); this.flimmer(60, A, C, 0.6, 0.8, 0.035, 0.05);
  }
  free(): void { this.traverse((o) => { if (o instanceof SchildMesh || o instanceof MolekuelMesh || o instanceof FelsMesh) o.free(); else if (o instanceof THREE.Mesh || o instanceof THREE.Points) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); }
}
