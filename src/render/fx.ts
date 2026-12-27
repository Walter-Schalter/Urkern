import * as THREE from 'three';
import { additive, U } from './mat';

/** Ein Partikelpuffer im Ring; Bewegung rechnet der Shader. toCore: 0 frei, 1 wird zum Kern gezogen */
export class Particles extends THREE.Points {
  private i = 0; private n: number;
  private pos: THREE.BufferAttribute; private vel: THREE.BufferAttribute; private inf: THREE.BufferAttribute; private col: THREE.BufferAttribute;
  private lo = Infinity; private hi = -1;
  constructor(n = 1400) {
    const g = new THREE.BufferGeometry();
    const mk = (k: number): THREE.BufferAttribute => { const a = new THREE.BufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };
    const pos = mk(3), vel = mk(4), inf = mk(3), col = mk(3);
    g.setAttribute('position', pos); g.setAttribute('vel', vel); g.setAttribute('inf', inf); g.setAttribute('col', col);
    super(g, new THREE.ShaderMaterial({
      ...additive, depthTest: false,
      uniforms: { ...U, px: { value: 40 } },
      vertexShader: `attribute vec4 vel; attribute vec3 inf; attribute vec3 col; uniform float uT,px; uniform vec3 uCore; varying vec4 vC;
        void main(){ float a=(uT-inf.x)/inf.y; if(a<0.||a>=1.||inf.y<=0.){ gl_Position=vec4(9.,9.,9.,1.); gl_PointSize=0.; return; }
        float t=(1.-exp(-a*2.6))/2.6*inf.y; vec3 p=position+vel.xyz*t; p=mix(p,uCore,vel.w*a*a*a);
        vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; float f=(1.-a)*smoothstep(0.,.08,a); gl_PointSize=max(1.5,inf.z*px*(.35+.65*(1.-a))/-m.z); vC=vec4(col,f); }`,
      fragmentShader: `varying vec4 vC; void main(){ float d=length(gl_PointCoord*2.-1.); float g=exp(-d*d*3.6)*smoothstep(1.,.7,d); gl_FragColor=vec4(mix(vC.rgb,vec3(1.),g*g*.55)*g*vC.a,1.); }`,
    }));
    this.n = n; this.pos = pos; this.vel = vel; this.inf = inf; this.col = col; this.frustumCulled = false; this.renderOrder = 30;
  }
  set px(v: number) { (this.material as THREE.ShaderMaterial).uniforms.px!.value = v; }
  emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, c: THREE.Color, toCore = 0): void {
    const i = this.i; this.i = (i + 1) % this.n;
    this.pos.setXYZ(i, x, y, z); this.vel.setXYZW(i, vx, vy, vz, toCore); this.inf.setXYZ(i, U.uT.value, life, size); this.col.setXYZ(i, c.r, c.g, c.b);
    this.lo = Math.min(this.lo, i); this.hi = Math.max(this.hi, i);
  }
  burst(x: number, y: number, n: number, speed: number, size: number, life: number, c: THREE.Color, c2 = c, toCore = 0): void {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * 6.283, s = speed * (0.35 + 0.65 * Math.random());
      this.emit(x, y, 0.2, Math.cos(a) * s, Math.sin(a) * s, (Math.random() - 0.3) * s * 0.5, life * (0.6 + 0.4 * Math.random()), size * (0.6 + 0.6 * Math.random()), k % 2 ? c : c2, toCore);
    }
  }
  flush(): void {
    if (this.hi < 0) return;
    for (const a of [this.pos, this.vel, this.inf, this.col]) { a.clearUpdateRanges(); a.addUpdateRange(this.lo * a.itemSize, (this.hi - this.lo + 1) * a.itemSize); a.needsUpdate = true; }
    this.lo = Infinity; this.hi = -1;
  }
}

/** Lichtspuren: Jedes eingefangene Ding zieht ein Band hinter sich her, das im Kern verschwindet. Ein Zeichenaufruf. */
const TN = 20, TAKT = 1 / 42;
interface Spur { fest: boolean; h: Float32Array; r: number; c: THREE.Color; a: number; seen: boolean; ziel: number }
export class Trails extends THREE.Mesh {
  private map = new Map<number, Spur>(); private free: Spur[] = []; private pos: THREE.BufferAttribute; private inf: THREE.BufferAttribute; private col: THREE.BufferAttribute;
  constructor(readonly cap = 40) {
    const g = new THREE.BufferGeometry(), v = cap * TN * 2, mk = (k: number): THREE.BufferAttribute => { const a = new THREE.BufferAttribute(new Float32Array(v * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };
    const pos = mk(3), inf = mk(2), c = mk(3), ix: number[] = [];
    for (let t = 0; t < cap; t++) for (let k = 0; k < TN - 1; k++) { const o = (t * TN + k) * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    g.setAttribute('position', pos); g.setAttribute('inf', inf); g.setAttribute('c', c); g.setIndex(ix);
    super(g, new THREE.ShaderMaterial({ ...additive, side: THREE.DoubleSide,
      vertexShader: `attribute vec2 inf; attribute vec3 c; varying vec2 v; varying vec3 k; void main(){ v=inf; k=c; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 v; varying vec3 k; void main(){ float x=1.-v.x*v.x; float g=x*x; gl_FragColor=vec4((k*(g*.8+x*.25)+vec3(1.)*pow(x,8.)*.55*v.y*v.y)*v.y*1.25,1.); }` }));
    this.pos = pos; this.inf = inf; this.col = c; this.frustumCulled = false; this.renderOrder = 2;
  }
  /** Stützpunkte in festem Takt, damit die Spur bei jeder Bildrate gleich lang ist; der Kopf folgt immer sofort */
  private uhr = 0; private takt = 0;
  private put(s: Spur, x: number, y: number): void { const h = s.h, ox = h[0]!, oy = h[1]!, m = this.takt; for (let n = 1; n <= m; n++) { h.copyWithin(2, 0, (TN - 1) * 2); h[0] = ox + ((x - ox) * n) / m; h[1] = oy + ((y - oy) * n) / m; } h[0] = x; h[1] = y; }
  /** Punkte liegen relativ zum Kern (fest = in der Welt), so bleibt der ganze Bogen der Spirale sichtbar. Jedes Bild für alles aufrufen, was gerade eine Spur ziehen soll; dann end() */
  begin(dt: number): void { this.uhr += dt; this.takt = Math.min(5, Math.floor(this.uhr / TAKT)); this.uhr = Math.min(TAKT, this.uhr - this.takt * TAKT); }
  mark(id: number, x: number, y: number, r: number, c: THREE.Color, a: number, fest = false): void {
    let s = this.map.get(id);
    if (!s) { if (this.map.size >= this.cap) return; s = this.free.pop() ?? { fest: false, h: new Float32Array(TN * 2), r: 0, c: new THREE.Color(), a: 0, seen: true, ziel: 0 }; for (let k = 0; k < TN; k++) { s.h[k * 2] = x; s.h[k * 2 + 1] = y; } s.a = 0; this.map.set(id, s); }
    s.seen = true; s.fest = fest; s.r = r; s.c.copy(c); s.ziel = a; this.put(s, x, y);
  }
  private gx = new Float32Array(TN * 2);
  end(x: number, y: number, dt: number): void {
    let t = 0;
    for (const [id, s] of this.map) {
      if (s.seen) s.a += (s.ziel - s.a) * Math.min(1, dt * 14);
      else { s.a *= Math.exp(-dt * 7); const k = s.fest ? 0 : 1 - Math.min(1, dt * 5); this.put(s, s.fest ? s.h[0]! : s.h[0]! * k, s.fest ? s.h[1]! : s.h[1]! * k); if (s.a < 0.02) { this.map.delete(id); this.free.push(s); continue; } }
      const kopf = s.seen ? 0.35 : 0.1, off = s.seen ? 0.3 : 0; // erloschene Spuren laufen an beiden Enden aus
      s.seen = false; const r = s.h, h = this.gx; for (let k = 0; k < TN; k++) for (let m = 0; m < 2; m++) h[k * 2 + m] = k && k < TN - 1 ? (r[k * 2 - 2 + m]! + 2 * r[k * 2 + m]! + r[k * 2 + 2 + m]!) / 4 : r[k * 2 + m]!; // geglättet
      const X = s.fest ? 0 : x, Y = s.fest ? 0 : y;
      for (let k = 0; k < TN; k++) {
        const a = Math.max(0, k - 1) * 2, b = Math.min(TN - 1, k + 1) * 2, dx = h[a]! - h[b]!, dy = h[a + 1]! - h[b + 1]!, l = Math.hypot(dx, dy) || 1, q = k / (TN - 1), w = s.r * (1 - q) ** 0.8 * Math.min(1, 0.15 + k * 0.42), o = (t * TN + k) * 2, px = h[k * 2]! + X, py = h[k * 2 + 1]! + Y;
        this.pos.setXYZ(o, px - (dy / l) * w, py + (dx / l) * w, -0.05); this.pos.setXYZ(o + 1, px + (dy / l) * w, py - (dx / l) * w, -0.05);
        const al = s.a * (1 - q) ** 1.15 * Math.min(1, off + k * kopf) * Math.min(1, l * 9); this.inf.setXY(o, -1, al); this.inf.setXY(o + 1, 1, al); this.col.setXYZ(o, s.c.r, s.c.g, s.c.b); this.col.setXYZ(o + 1, s.c.r, s.c.g, s.c.b);
      }
      t++;
    }
    this.geometry.setDrawRange(0, t * (TN - 1) * 6); this.visible = t > 0;
    for (const a of [this.pos, this.inf, this.col]) { a.clearUpdateRanges(); a.addUpdateRange(0, t * TN * 2 * a.itemSize); a.needsUpdate = true; }
  }
}

/** Gezackter Blitz am Treffpunkt: kurz, klar umrissen, in der Farbe des Dings */
export class Blitze extends THREE.InstancedMesh {
  private i = 0; private a: THREE.InstancedBufferAttribute; private b: THREE.InstancedBufferAttribute; private o = new THREE.Object3D();
  constructor() {
    super(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: U,
      vertexShader: `attribute vec4 iA; attribute vec4 iB; uniform float uT; uniform vec3 uCore; varying vec2 v; varying vec4 k; varying float a; void main(){ v=position.xy; k=iA; a=(uT-iB.x)/iB.y; if(a<0.||a>=1.){ gl_Position=vec4(9.); return; } vec2 d=vec2(cos(iB.z),sin(iB.z)); mat2 m=mat2(d.x,d.y,-d.y,d.x); vec2 p=m*((position.xy+vec2(.42,0.))*vec2(1.,.8))*iB.w*(.55+.6*sqrt(a)); gl_Position=projectionMatrix*viewMatrix*vec4(vec3(uCore.xy+instanceMatrix[3].xy+p,.6),1.); }`,
      fragmentShader: `varying vec2 v; varying vec4 k; varying float a; float h(float x){ return fract(sin(x*91.7+k.w*17.)*4375.5); }
        void main(){ vec2 q=v+vec2(.42,0.); float an=atan(q.y,q.x)*1.9099+9.; float i=floor(an),f=abs(fract(an)-.5)*2.; float len=(.35+.65*h(i))*(q.x>0.?1.:.35); float R=mix(.22,len,pow(1.-f,1.7)); float d=length(q)/max(R,.01)*(1.+a*.5); float s=smoothstep(1.,.93,d); float in_=smoothstep(.62,.5,d)*step(a,.55);
        vec3 c=mix(k.rgb*1.15,vec3(1.25,1.2,1.05),in_); gl_FragColor=vec4(c,s*smoothstep(1.,.45,a)); }` }), 6);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(24), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(24).fill(-99), 4);
    this.geometry.setAttribute('iA', this.a); this.geometry.setAttribute('iB', this.b); this.frustumCulled = false; this.renderOrder = 29;
  }
  /** x, y relativ zum Kern */
  zack(x: number, y: number, w: number, r: number, c: THREE.Color): void {
    const i = this.i; this.i = (i + 1) % 6; this.o.position.set(x, y, 0); this.o.updateMatrix(); this.setMatrixAt(i, this.o.matrix);
    this.a.setXYZW(i, c.r, c.g, c.b, Math.random()); this.b.setXYZW(i, U.uT.value, 0.17, w, r); this.a.needsUpdate = this.b.needsUpdate = this.instanceMatrix.needsUpdate = true;
  }
}

/** Lichtringe, instanziert. iR: Start, Dauer, Startradius, Endradius; iC: Farbe, Dicke */
export class Rings extends THREE.InstancedMesh {
  private i = 0; private r: THREE.InstancedBufferAttribute; private c: THREE.InstancedBufferAttribute; private o: THREE.InstancedBufferAttribute;
  constructor(readonly cap = 24) {
    super(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      ...additive, depthTest: false, uniforms: U,
      vertexShader: `attribute vec4 iR,iC; attribute vec4 iO; uniform float uT; uniform vec3 uCore; varying vec2 u; varying vec4 c; varying float a; void main(){ u=position.xy; c=iC; a=(uT-iR.x)/iR.y; if(a<0.||a>=1.){ gl_Position=vec4(9.); return; } float e=1.-pow(1.-a,3.); vec3 o=mix(iO.xyz,uCore,iO.w); gl_Position=projectionMatrix*viewMatrix*vec4(o+vec3(position.xy*mix(iR.z,iR.w,e),0.),1.); }`,
      fragmentShader: `varying vec2 u; varying vec4 c; varying float a; void main(){ float d=length(u); float w=c.a*(1.-a*.6); float r=smoothstep(w,0.,abs(d-.86))+.12*smoothstep(1.,.2,d)*(1.-a); gl_FragColor=vec4(c.rgb*r*pow(1.-a,1.5),1.); }`,
    }), cap);
    const mk = (): THREE.InstancedBufferAttribute => new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    this.r = mk(); this.c = mk(); this.o = mk();
    this.geometry.setAttribute('iR', this.r); this.geometry.setAttribute('iC', this.c); this.geometry.setAttribute('iO', this.o);
    this.frustumCulled = false; this.renderOrder = 28;
  }
  ping(x: number, y: number, r0: number, r1: number, dur: number, c: THREE.Color, w = 0.12, follow = false): void {
    const i = this.i; this.i = (i + 1) % this.cap;
    this.r.setXYZW(i, U.uT.value, dur, r0, r1); this.c.setXYZW(i, c.r, c.g, c.b, w); this.o.setXYZW(i, x, y, 0.1, follow ? 1 : 0);
    this.r.needsUpdate = this.c.needsUpdate = this.o.needsUpdate = true;
  }
}

/** Eigener Ring: zwei leuchtende Bögen, genau dort, wo er fängt */
export class RingArc extends THREE.Mesh {
  readonly u: { c: { value: THREE.Color }; h: { value: number } };
  constructor() {
    const u = { c: { value: new THREE.Color() }, h: { value: 0 } };
    super(new THREE.PlaneGeometry(2.6, 2.6), new THREE.ShaderMaterial({
      ...additive, depthTest: false, uniforms: { ...U, ...u },
      vertexShader: `varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform vec3 c; uniform float uT,h; varying vec2 v; void main(){ float d=length(v); float a=atan(v.y,v.x); float m=smoothstep(.0,.35,cos(2.*a)); float w=abs(d-1.); float l=smoothstep(.035,.0,w)*.9+smoothstep(.16,.0,w)*.3; float g=.75+.25*sin(a*26.+uT*3.); gl_FragColor=vec4(c*l*m*g*(.75+h),1.); }`,
    }));
    this.u = u; this.renderOrder = 27; this.visible = false; this.frustumCulled = false;
  }
}

/** Sog-Wirbel um den Kern: zeigt Reichweite und Kraft */
export class Vortex extends THREE.Mesh {
  constructor() {
    super(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      ...additive,
      uniforms: { ...U, c: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, p: { value: 0 }, ph: { value: 0 }, core: { value: 0.3 } },
      vertexShader: `varying vec2 u; void main(){ u=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 u; uniform vec3 c,c2; uniform float p,ph,core;
        void main(){ float d=length(u); if(d>1.) discard; float a=atan(u.y,u.x); float lr=log(d+.05);
        float s1=.5+.5*sin(a*3.+lr*7.+ph*1.4), s2=.5+.5*sin(a*7.+lr*11.+ph*2.3);
        float m=pow(s1,3.)*.7+pow(s2,6.)*.6; float fall=smoothstep(1.,.25,d)*smoothstep(core*.6,core*1.3,d);
        float s3=.5+.5*sin(a*13.+lr*17.+ph*3.1); m+=pow(s3,12.)*.55*p; float edge=smoothstep(.05,.0,abs(d-.95))*(.05+.1*p)*(.35+.65*s1); float halo=exp(-pow((d-core)*3.2,2.))*.22;
        gl_FragColor=vec4(mix(c,c2,d)*(m*fall*(.09+.4*p)+edge+halo*(.25+.4*p)),1.); }`,
    }));
    this.frustumCulled = false; this.renderOrder = -10;
  }
  get u(): Record<string, THREE.IUniform> { return (this.material as THREE.ShaderMaterial).uniforms; }
}
