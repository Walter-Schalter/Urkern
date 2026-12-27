import * as THREE from 'three';
import type { KindDef } from '../core/data/stages';
import { NOISE } from './glsl';
import { U } from './mat';
import { bruch, Zeichner } from './zeichner';

const wrap = (v: number, half: number): number => ((((v + half) % (2 * half)) + 2 * half) % (2 * half)) - half;

/** Weit hinten: dieselbe Welt, aber klein, dunstig und träge. Echte Perspektive, kein Trick. */
export class Far extends THREE.Group {
  private z = new Zeichner(40, 1, 40, 1400, -40); private q = new THREE.Quaternion(); private e = new THREE.Euler();
  private list: { k: KindDef; x: number; y: number; z: number; r: number; s: number }[] = [];
  constructor() { super(); this.add(this.z); }
  setStage(kinds: KindDef[]): void { this.list = kinds.flatMap((k, i) => { const n = i === 0 ? 12 : 5; return Array.from({ length: n }, (_, j) => ({ k, x: (((j * 0.618 + i * 0.37) % 1) - 0.5) * 2, y: (((j * 0.383 + i * 0.71) % 1) - 0.5) * 2, z: -26 - 60 * ((j + 0.5) / n), r: 0.3 + 0.8 * ((j * 0.77 + i * 0.3) % 1) ** 3, s: (j * 0.29 + i * 0.13) % 1 })); }); }
  update(cx: number, cy: number, dist: number, halfW: number, halfH: number, t: number): void {
    const Z = this.z; Z.begin();
    for (const i of this.list) { const f = (dist - i.z) / dist, w = halfW * f + 3, h = halfH * f + 3; this.q.setFromEuler(this.e.set(t * 0.05 + i.s * 9, t * 0.08 + i.s * 5, i.s * 7)); Z.put(i.k, 0, cx + wrap(i.x * w * 1.7 - cx, w), cy + wrap(i.y * h * 1.7 - cy, h), i.z, i.r, this.q, t * 0.05 + i.s * 9, i.s, t, 0, 0, 1); }
    Z.end();
  }
}

/** Ganz vorne: große unscharfe Brocken als dunkle Silhouetten mit Lichtkante. Nur unten und an den Seiten, nie vor dem Kern oder der Anzeige, höchstens zwei. */
export class Near extends THREE.InstancedMesh {
  private p: THREE.InstancedBufferAttribute; private o = new THREE.Object3D(); private an = new Float32Array(9);
  private list = Array.from({ length: 9 }, (_, j) => ({ x: ((j * 0.618 + 0.21) % 1 - 0.5) * 2, y: ((j * 0.43 + 0.13) % 1 - 0.5) * 2, z: 11 + 1.6 * j, g: 0.3 + 0.035 * ((j * 4) % 9), r: 1, s: (j * 0.37 + 0.11) % 1 }));
  private form = [0, 0]; private c = new THREE.Color();
  readonly u: { ca: { value: THREE.Color }; cb: { value: THREE.Color } };
  constructor() {
    const u = { ca: { value: new THREE.Color() }, cb: { value: new THREE.Color() } };
    super(new THREE.PlaneGeometry(2.6, 2.6), new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, uniforms: { ...U, ...u },
      vertexShader: `attribute vec3 iP; varying vec2 v; varying vec3 k; void main(){ v=position.xy; k=iP; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform vec3 ca,cb,uRim,uDeep; varying vec2 v; varying vec3 k; ${NOISE}
        void main(){ if(k.y<.004) discard; float w0=k.x*6.28,cs=cos(w0),sn=sin(w0); vec2 r=mat2(cs,sn,-sn,cs)*v; float a=atan(v.y,v.x); vec2 q=vec2(cos(a),sin(a)); float R,d;
        // 0 Brocken aus Gestein, 1 Planet als schmale Sichel, 2 Schwade aus Gas
        if(k.z>.5&&k.z<1.5){ d=length(v)/.92; vec3 n=vec3(v/.92,sqrt(max(.02,1.-min(d*d,1.)))); float l=max(0.,dot(n,normalize(vec3(-.62,.62,.12)))); float w=n2(vec2(r.x*1.2,r.y*4.)+k.x*9.); vec3 c=uDeep*.5+cb*.04+mix(ca,uRim,.3)*l*l*(.28+.3*w)+uRim*.22*pow(l,2.)*smoothstep(.7,.98,d); gl_FragColor=vec4(c,smoothstep(1.08,.93,d)*.95*k.y); return; }
        R=.8+.2*n2(q*1.6+k.x*17.)+.07*n2(q*5.+k.x*9.); d=length(v)/R; float li=smoothstep(.2,.95,dot(v/R,normalize(vec2(-.7,.7)))),g=step(1.5,k.z); float al=smoothstep(1.16,mix(.72,.2,g),d)*mix(.93,.5,g); vec3 c=uDeep*.45+cb*.05+ca*.2*li*smoothstep(.25,.85,d)*(.6+.8*n2(v*2.6+k.x*7.))+cb*.16*g*n2(v*1.7+k.x*5.); gl_FragColor=vec4(c,al*k.y); }`,
    }), 9);
    this.u = u; this.p = new THREE.InstancedBufferAttribute(new Float32Array(27), 3); this.geometry.setAttribute('iP', this.p); this.frustumCulled = false; this.renderOrder = 60;
  }
  setStage(k: KindDef): void { const f = (x: KindDef): number => (x.fels || x.mol ? 0 : /stern|sonne|netz|blase|falte|orbital|helium|wolke|saeule|galaxie|haufen/.test(x.schild!) ? 2 : 1); this.form = [f(k), f(k.auch ?? k)]; const b = bruch(k); this.u.ca.value.set(b.glut).lerp(this.c.set(b.staub), 0.5); this.u.cb.value.set(b.staub); }
  update(cx: number, cy: number, dist: number, halfW: number, halfH: number, zoom: number, dt: number): void {
    const o = this.o; let frei = 2;
    this.list.forEach((i, n) => {
      const z = i.z * zoom, f = (dist * zoom - z) / (dist * zoom); i.r = i.g * f * halfW; const w = halfW * f * zoom + i.r * 1.6, h = halfH * f * zoom * 1.15 + i.r * 1.6;
      const x = wrap(i.x * w * 1.9 - cx, w), y = wrap(i.y * h * 1.9 - cy, h), X = x / f / (halfW * zoom), Y = y / f / (halfW * zoom), R = i.g * 1.08;
      // Lage in halben Bildbreiten: Mitte frei, oberes Bild frei, wirklich im Bild
      const da = Math.abs(X) - R < 1 && Math.abs(Y) * halfW < halfH + R * halfW, gut = da && frei > 0 && Math.hypot(X, Y - 0.15) - R > 0.42 && Y + R < 0.75 && Math.abs(X) > 0.62; if (gut) frei--;
      this.an[n]! += ((gut ? 1 : 0) - this.an[n]!) * Math.min(1, dt * 5);
      o.position.set(cx + x, cy + y, z); o.rotation.set(0, 0, 0); o.scale.setScalar(i.r * zoom); o.updateMatrix(); this.setMatrixAt(n, o.matrix); this.p.setXYZ(n, i.s, da ? this.an[n]! : 0, this.form[n % 2]!);
    });
    this.instanceMatrix.needsUpdate = this.p.needsUpdate = true;
  }
}
