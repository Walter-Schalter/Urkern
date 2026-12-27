import * as THREE from 'three';
import type { KindDef } from '../core/data/stages';
import { itemGeo } from './geo';
import { NOISE } from './glsl';
import { col, ToonMesh, U } from './mat';
import { FelsMesh } from './fels';
import type { Fels } from '../core/data/stages';

const wrap = (v: number, half: number): number => ((((v + half) % (2 * half)) + 2 * half) % (2 * half)) - half;

/** Weit hinten: dieselbe Welt, aber klein, dunstig und träge. Echte Perspektive, kein Trick. */
export class Far extends THREE.Group {
  private sets: { mesh: ToonMesh | FelsMesh; fels?: Fels; list: { x: number; y: number; z: number; r: number; s: number; a: THREE.Color; b: THREE.Color }[] }[] = [];
  private o = new THREE.Object3D();
  setStage(kinds: KindDef[]): void {
    for (const s of this.sets) { this.remove(s.mesh); s.mesh.free(); } this.sets = [];
    for (const [i, k] of kinds.entries()) {
      const n = i === 0 ? 12 : 5, mesh = k.fels ? new FelsMesh(0, n) : new ToonMesh(itemGeo(k.geo, true), k.pat, n); mesh.renderOrder = -40; this.add(mesh);
      this.sets.push({ mesh, fels: k.fels, list: Array.from({ length: n }, (_, j) => { const q = (j + 0.5) / n, z = -26 - 60 * q; return { x: (((j * 0.618 + i * 0.37) % 1) - 0.5) * 2, y: (((j * 0.383 + i * 0.71) % 1) - 0.5) * 2, z, r: 0.3 + 0.8 * ((j * 0.77 + i * 0.3) % 1) ** 3, s: (j * 0.29 + i * 0.13) % 1, a: col(k.a), b: col(k.b) }; }) });
    }
  }
  update(cx: number, cy: number, dist: number, halfW: number, halfH: number, t: number): void {
    const o = this.o;
    for (const { mesh, list, fels } of this.sets) {
      if (mesh instanceof FelsMesh) mesh.begin();
      list.forEach((i, n) => {
        const f = (dist - i.z) / dist, w = halfW * f + 3, h = halfH * f + 3;
        o.position.set(cx + wrap(i.x * w * 1.7 - cx, w), cy + wrap(i.y * h * 1.7 - cy, h), i.z); o.rotation.set(t * 0.05 + i.s * 9, t * 0.08 + i.s * 5, i.s * 7); o.scale.setScalar(i.r); o.updateMatrix();
        if (mesh instanceof FelsMesh) mesh.put(o.matrix, fels!, i.s, 0, 1); else { mesh.setMatrixAt(n, o.matrix); mesh.look(n, i.a, i.b, 0, i.s, 0.4); }
      });
      if (mesh instanceof FelsMesh) mesh.end(); else { mesh.count = list.length; mesh.flush(); }
    }
  }
}

/** Ganz vorne: große unscharfe Brocken als dunkle Silhouetten mit Lichtkante. Nur unten und an den Seiten, nie vor dem Kern oder der Anzeige, höchstens zwei. */
export class Near extends THREE.InstancedMesh {
  private p: THREE.InstancedBufferAttribute; private o = new THREE.Object3D(); private an = new Float32Array(9);
  private list = Array.from({ length: 9 }, (_, j) => ({ x: ((j * 0.618 + 0.21) % 1 - 0.5) * 2, y: ((j * 0.43 + 0.13) % 1 - 0.5) * 2, z: 11 + 1.6 * j, g: 0.3 + 0.035 * ((j * 4) % 9), r: 1, s: (j * 0.37 + 0.11) % 1 }));
  private form = [0, 0];
  readonly u: { ca: { value: THREE.Color }; cb: { value: THREE.Color } };
  constructor() {
    const u = { ca: { value: new THREE.Color() }, cb: { value: new THREE.Color() } };
    super(new THREE.PlaneGeometry(2.6, 2.6), new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, uniforms: { ...U, ...u },
      vertexShader: `attribute vec3 iP; varying vec2 v; varying vec3 k; void main(){ v=position.xy; k=iP; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform vec3 ca,cb,uRim,uDeep; varying vec2 v; varying vec3 k; ${NOISE}
        void main(){ if(k.y<.004) discard; float w0=k.x*6.28,cs=cos(w0),sn=sin(w0); vec2 r=mat2(cs,sn,-sn,cs)*v; float a=atan(v.y,v.x); vec2 q=vec2(cos(a),sin(a)); float R=.92,d,ri=0.;
        // Umriss: 0 Brocken, 1 Ringplanet, 2 Splitter, 3 Kratermond, 4 Haufen, 5 aufgebrochene Schale
        if(k.z<.5){ float s=6.28/7.,b=mod(a+w0,s)-s*.5; R=(.8+.16*sin(floor((a+w0)/s)*5.3+k.x*9.))*cos(s*.5)/cos(b)*1.05; d=length(v)/R; }
        else if(k.z<1.5){ R=.6; d=length(v)/R; vec2 e=mat2(.92,.38,-.38,.92)*v; float o=length(vec2(e.x,e.y*3.6)); ri=smoothstep(.78,.84,o)*(1.-smoothstep(1.16,1.24,o))*(1.-.7*smoothstep(.02,.0,abs(o-.98))); if(d<1.&&e.y>0.) ri=0.; }
        else if(k.z<2.5){ R=.9; d=max(abs(r.x)*2.3+abs(r.y)*.62,abs(r.y)*.95+abs(r.x)*.5)/R; }
        else if(k.z<3.5){ R=.94-.1*smoothstep(.35,.0,abs(mod(a+w0,1.7)-.85))*step(.3,n2(q*2.)); d=length(v)/R; }
        else if(k.z<4.5){ d=9.; for(int i=0;i<5;i++){ float f=float(i)*1.256+w0; vec2 c=vec2(cos(f),sin(f))*(.42+.1*sin(f*3.)); d=min(d,length(v-c)/(.3+.13*sin(float(i)*2.4+w0))); } }
        else if(k.z>5.5){ R=.8+.2*n2(q*1.6+k.x*17.)+.07*n2(q*5.+k.x*9.); d=length(v)/R; float li=smoothstep(.2,.95,dot(v/R,normalize(vec2(-.7,.7)))); float al=smoothstep(1.16,.72,d)*.93; vec3 c=uDeep*.45+cb*.05+ca*.2*li*smoothstep(.25,.85,d)*(.6+.8*n2(v*2.6+k.x*7.)); gl_FragColor=vec4(c,al*k.y); return; }
        else { float l=length(r); d=1.+max(max(l-.95,.62-l),(abs(atan(r.y,r.x))-2.35)*.5)*3.; d=max(d,.55); }
        float al=max(smoothstep(1.09,.93,d),ri*.9); vec3 n=normalize(vec3(v/R,sqrt(max(.04,1.-min(d*d,1.))))); float l=max(0.,dot(n,normalize(vec3(-.55,.75,.12))));
        float w=n2(v*2.2+k.x*9.); vec3 c=uDeep*.7+cb*(.2+.16*w)+ca*.2*l*l; float kr=smoothstep(.34,.2,vor(vec3(v*2.4,k.x*9.)).x); c*=1.-.35*kr; c+=mix(uRim,ca,.35)*(.85*pow(l,1.5)*smoothstep(.62,.98,d)*step(d,1.1)+ri*.35*(1.-smoothstep(.95,1.02,1.-d+.0))); gl_FragColor=vec4(c,al*k.y); }`,
    }), 9);
    this.u = u; this.p = new THREE.InstancedBufferAttribute(new Float32Array(27), 3); this.geometry.setAttribute('iP', this.p); this.frustumCulled = false; this.renderOrder = 60;
  }
  setStage(k: KindDef): void { const f = (g: string): number => /ringed|star|system|scheibe|huelle/.test(g) ? 1 : /krater|bubble/.test(g) ? 3 : /atom|molek|cloud|web|cluster|gitter|blob|helix/.test(g) ? 4 : /schale|faser/.test(g) ? 5 : /shard|saeule|tesser|kristall/.test(g) ? 2 : 0; this.form = k.fels ? [6, 6] : [f(k.geo), f(k.auch?.geo ?? k.geo)]; this.u.ca.value.set(k.a); this.u.cb.value.set(k.b); }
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
