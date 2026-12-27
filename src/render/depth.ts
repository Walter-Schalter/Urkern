import * as THREE from 'three';
import type { KindDef } from '../core/data/stages';
import { itemGeo } from './geo';
import { NOISE } from './glsl';
import { col, ToonMesh, U } from './mat';

const wrap = (v: number, half: number): number => ((((v + half) % (2 * half)) + 2 * half) % (2 * half)) - half;

/** Weit hinten: dieselbe Welt, aber klein, dunstig und träge. Echte Perspektive, kein Trick. */
export class Far extends THREE.Group {
  private sets: { mesh: ToonMesh; list: { x: number; y: number; z: number; r: number; s: number; a: THREE.Color; b: THREE.Color }[] }[] = [];
  private o = new THREE.Object3D();
  setStage(kinds: KindDef[]): void {
    for (const s of this.sets) { this.remove(s.mesh); s.mesh.free(); } this.sets = [];
    for (const [i, k] of kinds.entries()) {
      const n = i === 0 ? 12 : 5, mesh = new ToonMesh(itemGeo(k.geo, true), k.pat, n); mesh.renderOrder = -40; this.add(mesh);
      this.sets.push({ mesh, list: Array.from({ length: n }, (_, j) => { const q = (j + 0.5) / n, z = -26 - 60 * q; return { x: (((j * 0.618 + i * 0.37) % 1) - 0.5) * 2, y: (((j * 0.383 + i * 0.71) % 1) - 0.5) * 2, z, r: 0.3 + 0.8 * ((j * 0.77 + i * 0.3) % 1) ** 3, s: (j * 0.29 + i * 0.13) % 1, a: col(k.a), b: col(k.b) }; }) });
    }
  }
  update(cx: number, cy: number, dist: number, halfW: number, halfH: number, t: number): void {
    const o = this.o;
    for (const { mesh, list } of this.sets) {
      list.forEach((i, n) => {
        const f = (dist - i.z) / dist, w = halfW * f + 3, h = halfH * f + 3;
        o.position.set(cx + wrap(i.x * w * 1.7 - cx, w), cy + wrap(i.y * h * 1.7 - cy, h), i.z); o.rotation.set(t * 0.05 + i.s * 9, t * 0.08 + i.s * 5, i.s * 7); o.scale.setScalar(i.r); o.updateMatrix();
        mesh.setMatrixAt(n, o.matrix); mesh.look(n, i.a, i.b, 0, i.s, 0.4);
      });
      mesh.count = list.length; mesh.flush();
    }
  }
}

/** Ganz vorne: große unscharfe Brocken am Bildrand. Sie weichen dem Kern aus, damit nie etwas Wichtiges verdeckt ist. */
export class Near extends THREE.InstancedMesh {
  private p: THREE.InstancedBufferAttribute; private o = new THREE.Object3D();
  private list = Array.from({ length: 9 }, (_, j) => ({ x: ((j * 0.618 + 0.21) % 1 - 0.5) * 2, y: ((j * 0.43 + 0.13) % 1 - 0.5) * 2, z: 11 + 1.6 * j, r: 1.1 + 0.3 * ((j * 4) % 9), s: (j * 0.37 + 0.11) % 1 }));
  readonly u = { ca: { value: new THREE.Color() }, cb: { value: new THREE.Color() } };
  constructor() {
    const u = { ca: { value: new THREE.Color() }, cb: { value: new THREE.Color() } };
    super(new THREE.PlaneGeometry(2.6, 2.6), new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, uniforms: { ...U, ...u },
      vertexShader: `attribute vec2 iP; varying vec2 v; varying vec2 k; void main(){ v=position.xy; k=iP; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform vec3 ca,cb,uRim,uDeep; varying vec2 v,k; ${NOISE} void main(){ float a=atan(v.y,v.x); vec2 q=vec2(cos(a),sin(a)); float R=.82+.26*(n2(q*1.5+k.x*20.)-.5)+.1*(n2(q*4.+k.x*50.)-.5); float d=length(v)/R;
        float al=smoothstep(1.14,.8,d); vec3 n=normalize(vec3(v/R,sqrt(max(.05,1.-min(d*d,1.))))); float l=smoothstep(-.3,1.,dot(n,normalize(vec3(-.45,.65,.5))));
        float w=f2(v*1.6+k.x*9.); vec3 c=mix(uDeep*.6+cb*.22,mix(cb,ca,smoothstep(.3,.7,w))*.85,l); c+=uRim*.3*smoothstep(.6,1.05,d)*(.15+l); gl_FragColor=vec4(c,al*k.y); }`,
    }), 9);
    this.u = u; this.p = new THREE.InstancedBufferAttribute(new Float32Array(18), 2); this.geometry.setAttribute('iP', this.p); this.frustumCulled = false; this.renderOrder = 60;
  }
  setStage(k: KindDef): void { this.u.ca.value.set(k.a); this.u.cb.value.set(k.b); }
  update(cx: number, cy: number, dist: number, halfW: number, halfH: number, zoom: number): void {
    const o = this.o;
    this.list.forEach((i, n) => {
      const z = i.z * zoom, f = (dist * zoom - z) / (dist * zoom), w = halfW * f * zoom + i.r * 1.6, h = halfH * f * zoom * 1.15 + i.r * 1.6;
      const x = wrap(i.x * w * 1.9 - cx, w), y = wrap(i.y * h * 1.9 - cy, h);
      // Abstand zur Bildmitte in halben Bildbreiten; sichtbar nur, wenn auch der Rand den Kern frei lässt
      const m = Math.hypot(x / f, y / f) / (halfW * zoom), a = Math.max(0, Math.min(1, (m - (i.r / f) / (halfW * zoom) * 1.1 - 0.3) / 0.22));
      o.position.set(cx + x, cy + y, z); o.rotation.set(0, 0, i.s * 6); o.scale.setScalar(i.r * zoom); o.updateMatrix(); this.setMatrixAt(n, o.matrix); this.p.setXY(n, i.s, a * 0.94);
    });
    this.instanceMatrix.needsUpdate = this.p.needsUpdate = true;
  }
}
