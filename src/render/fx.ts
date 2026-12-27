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
        float edge=smoothstep(.035,.0,abs(d-.965))*(.12+.2*p); float halo=exp(-pow((d-core)*3.2,2.))*.35;
        gl_FragColor=vec4(mix(c,c2,d)*(m*fall*(.1+.42*p)+edge+halo*(.35+.5*p)),1.); }`,
    }));
    this.frustumCulled = false; this.renderOrder = -10;
  }
  get u(): Record<string, THREE.IUniform> { return (this.material as THREE.ShaderMaterial).uniforms; }
}
