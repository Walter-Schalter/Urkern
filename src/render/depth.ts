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

/** Ganz vorne: große unscharfe Brocken als dunkle Silhouetten mit Lichtkante. Nur unten und an den Seiten, nie vor dem Kern oder der Anzeige, höchstens zwei. */
export class Near extends THREE.InstancedMesh {
  private p: THREE.InstancedBufferAttribute; private o = new THREE.Object3D(); private an = new Float32Array(9);
  private list = Array.from({ length: 9 }, (_, j) => ({ x: ((j * 0.618 + 0.21) % 1 - 0.5) * 2, y: ((j * 0.43 + 0.13) % 1 - 0.5) * 2, z: 11 + 1.6 * j, g: 0.3 + 0.035 * ((j * 4) % 9), r: 1, s: (j * 0.37 + 0.11) % 1 }));
  readonly u: { ca: { value: THREE.Color }; cb: { value: THREE.Color } };
  constructor() {
    const u = { ca: { value: new THREE.Color() }, cb: { value: new THREE.Color() } };
    super(new THREE.PlaneGeometry(2.6, 2.6), new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, uniforms: { ...U, ...u },
      vertexShader: `attribute vec2 iP; varying vec2 v; varying vec2 k; void main(){ v=position.xy; k=iP; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform vec3 ca,cb,uRim,uDeep; varying vec2 v,k; ${NOISE} void main(){ if(k.y<.004) discard; float a=atan(v.y,v.x); vec2 q=vec2(cos(a),sin(a)); float R=.86+.3*(n2(q*1.4+k.x*20.)-.5)+.13*(n2(q*3.6+k.x*50.)-.5); float d=length(v)/R;
        float al=smoothstep(1.12,.84,d); vec3 n=normalize(vec3(v/R,sqrt(max(.04,1.-min(d*d,1.))))); float l=max(0.,dot(n,normalize(vec3(-.55,.75,.12))));
        float w=n2(v*2.2+k.x*9.); vec3 c=uDeep*.7+cb*(.2+.16*w)+ca*.2*l*l; c+=mix(uRim,ca,.35)*.7*pow(l,1.6)*smoothstep(.5,1.,d); gl_FragColor=vec4(c,al*k.y); }`,
    }), 9);
    this.u = u; this.p = new THREE.InstancedBufferAttribute(new Float32Array(18), 2); this.geometry.setAttribute('iP', this.p); this.frustumCulled = false; this.renderOrder = 60;
  }
  setStage(k: KindDef): void { this.u.ca.value.set(k.a); this.u.cb.value.set(k.b); }
  update(cx: number, cy: number, dist: number, halfW: number, halfH: number, zoom: number, dt: number): void {
    const o = this.o; let frei = 2;
    this.list.forEach((i, n) => {
      const z = i.z * zoom, f = (dist * zoom - z) / (dist * zoom); i.r = i.g * f * halfW; const w = halfW * f * zoom + i.r * 1.6, h = halfH * f * zoom * 1.15 + i.r * 1.6;
      const x = wrap(i.x * w * 1.9 - cx, w), y = wrap(i.y * h * 1.9 - cy, h), X = x / f / (halfW * zoom), Y = y / f / (halfW * zoom), R = i.g * 1.08;
      // Lage in halben Bildbreiten: Mitte frei, oberes Bild frei, wirklich im Bild
      const da = Math.abs(X) - R < 1 && Math.abs(Y) * halfW < halfH + R * halfW, gut = da && frei > 0 && Math.hypot(X, Y - 0.15) - R > 0.42 && Y + R < 0.75 && Math.abs(X) > 0.62; if (gut) frei--;
      this.an[n]! += ((gut ? 1 : 0) - this.an[n]!) * Math.min(1, dt * 5);
      o.position.set(cx + x, cy + y, z); o.rotation.set(0, 0, 0); o.scale.setScalar(i.r * zoom); o.updateMatrix(); this.setMatrixAt(n, o.matrix); this.p.setXY(n, i.s, da ? this.an[n]! : 0);
    });
    this.instanceMatrix.needsUpdate = this.p.needsUpdate = true;
  }
}
