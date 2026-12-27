import * as THREE from 'three';
import type { Field } from '../core/field';
import { GROESSEN } from '../core/data/welt';
import { additive, U } from './mat';
import type { WeltView } from './welten/kit';
import { weltView, zeigbar } from './welten';

export interface Bahnwelt { w: string; g: number; m: number[]; col: string; /** durch Krachen gewachsen */ k: number }
export const SICHTBAR = 8;
interface Platz { key: string; v: WeltView | null; s: number; a: number; t: number }
/** Eingesetzte Welten kreisen auf geneigten Bahnen um den Kern, vorn wie hinten. Gezeigt werden die stärksten. */
export class Umlauf extends THREE.Group {
  /** fertige Welten kommen einzeln dazu: Das erste Zeichnen einer Familie kostet schwache Handys spürbar Zeit */
  private neu: [Platz, WeltView][] = []; private pause = 0;
  private p: Platz[] = []; private bahn: THREE.InstancedMesh; private inf: THREE.InstancedBufferAttribute; private col: THREE.InstancedBufferAttribute; private o = new THREE.Object3D();
  constructor(private bereit: (v: WeltView, ok: () => void) => void) {
    super(); const g = new THREE.RingGeometry(0.982, 1.018, 90, 1); this.inf = new THREE.InstancedBufferAttribute(new Float32Array(SICHTBAR * 2), 2); this.col = new THREE.InstancedBufferAttribute(new Float32Array(SICHTBAR * 3), 3); g.setAttribute('inf', this.inf); g.setAttribute('col', this.col);
    this.bahn = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ ...additive, side: THREE.DoubleSide, uniforms: { uT: U.uT },
      vertexShader: `attribute vec2 inf; attribute vec3 col; varying vec3 c; varying vec2 v; void main(){ float d=mod(inf.x-atan(position.y,position.x)+12.5664,6.28318); v=vec2(d,(length(position.xy)-1.)/.018); c=col*inf.y; gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec3 c; varying vec2 v; void main(){ float s=.07+.62*exp(-v.x*1.9); gl_FragColor=vec4(c*s*(1.-v.y*v.y),1.); }` }), SICHTBAR);
    this.bahn.frustumCulled = false; this.bahn.count = 0; this.bahn.renderOrder = 1; this.add(this.bahn);
  }
  set(list: Bahnwelt[]): void {
    const l = list.filter((x) => zeigbar(x.w)).slice(0, SICHTBAR), alt = this.p; this.p = l.map((x, i) => {
      const key = x.w + ':' + x.g + ':' + x.m.join(), j = alt.findIndex((q) => q.key === key); new THREE.Color(x.col).toArray(this.col.array, i * 3);
      const s = (0.26 + (GROESSEN[x.g]!.mass - 0.6) * 0.15) * x.k; if (j >= 0) { const q = alt.splice(j, 1)[0]!; q.s = s; return q; }
      const q: Platz = { key, v: null, s, a: i * 2.4, t: 0 }, v = weltView(x.w, 0.3, false, x.m); this.bereit(v, () => { this.neu.push([q, v]); }); return q;
    });
    for (const q of alt) if (q.v) { this.remove(q.v); q.v.free(); }
    this.col.needsUpdate = true;
  }
  /** Anstoß: alle Welten machen einen kleinen Satz */
  huepf(): void { for (const q of this.p) q.t = Math.min(q.t, 0.35); }
  /** klein = winzige Weltkeime in frühen Stufen, 1 = volle Größe */
  update(f: Field, dt: number, grow: number, klein: number, energy: number): void {
    const o = this.o; let n = 0; this.pause -= dt;
    while (this.neu.length && this.pause <= 0) { const [q, v] = this.neu.shift()!; if (!this.p.includes(q)) { v.free(); continue; } q.v = v; this.add(v); this.pause = 0.3; }
    this.p.forEach((q, i) => {
      if (q.v) q.t = Math.min(1, q.t + dt * 1.6); const R = (1.62 + 0.235 * i) * f.r, k = q.t < 1 ? 1 - (1 - q.t) ** 3 * Math.cos(q.t * 9) : 1; q.a += dt * (0.62 + energy * 0.25) * Math.pow(1.7 / (1.62 + 0.235 * i), 1.5) * (i % 3 === 1 ? -1 : 1);
      o.position.set(f.x, f.y, 0); o.rotation.set(-1.12 + 0.14 * Math.sin(i * 2.1), 0, 0); o.rotation.order = 'ZXY'; o.rotation.z = [0.35, -0.42, 0.95, -1.05, 0.05, 1.45, -0.75, 0.62][i]!; o.scale.setScalar(R * grow); o.updateMatrix(); this.bahn.setMatrixAt(n, o.matrix); this.inf.setXY(n++, i % 3 === 1 ? -99 : q.a % 6.28318, i % 3 === 1 ? 0.5 : q.t);
      if (q.v) { q.v.position.set(Math.cos(q.a), Math.sin(q.a), 0).applyMatrix4(o.matrix); q.v.scale.setScalar(Math.max(0.001, f.r * q.s * k * grow * klein)); q.v.update(dt); }
    });
    this.bahn.count = n; this.bahn.instanceMatrix.needsUpdate = true; this.inf.needsUpdate = true;
  }
}
