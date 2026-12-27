import * as THREE from 'three';
import { Particles } from './fx';
import { NOISE } from './glsl';
import { U } from './mat';
import type { WeltView } from './welten/kit';
import { weltView } from './welten';

/** Größe im Bild je Größenklasse */
export const BILD = [0.6, 0.88, 1.06, 1.28, 1.55, 1.95];
/** Eigener Ort für eine einzelne Welt: Nahansicht, Fund und Krachen. Ersetzt solange das Spielfeld im Bild. */
export class Buehne {
  readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(30, 0.5, 0.1, 120); readonly parts = new Particles(700);
  an = false; welt: WeltView | null = null; halfW = 2.7; halfH = 5.8;
  /** Mitte der Welt, Größe, Energie des Lichts, Dunkelheit, Wolke 0..1 und wie weit sie zusammengezogen ist */
  hoch = 0; ziel = 1; energie = 0; dunkel = 0; wolke = 0; zug = 0;
  private s = 1; private sv = 0; private y = 0; private k = 0; private du = 0; private blitz = 0; private welle = 99; private vr = 0; private neig = 0; private bebenT = 0;
  readonly u = { T: U.uT, h: { value: new THREE.Vector2() }, A: { value: new THREE.Color() }, B: { value: new THREE.Color() }, y: { value: 0 }, K: { value: 0 }, D: { value: 0 }, W: { value: 99 }, WO: { value: 0 }, Z: { value: 0 } };
  private A = new THREE.Color('#5a3aff'); private B = new THREE.Color('#b8a0ff');
  constructor(private bereit: (v: THREE.Object3D, s: THREE.Scene, c: THREE.Camera) => Promise<unknown>) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: `varying vec2 u; void main(){ u=position.xy; gl_Position=vec4(position.xy,0.,1.); }`,
      fragmentShader: `varying vec2 u; uniform float T,y,K,D,W,WO,Z; uniform vec2 h; uniform vec3 A,B; ${NOISE}
      void main(){ vec2 p=u*h-vec2(0.,y); float d=length(p); float n=f2(p*.42+vec2(T*.02,4.)),n1=f2(p*.9-vec2(3.,T*.015)); vec3 c=mix(vec3(.018,.016,.06),A*.34,smoothstep(.3,.8,n)*.8); c=mix(c,B*.30,smoothstep(.55,.9,n1)*.5);
        vec2 g=p*2.6,i=floor(g),f=fract(g)-.5; float s=h21(i); f-=(vec2(h21(i+3.),h21(i+7.))-.5)*.7; c+=step(.66,s)*exp(-dot(f,f)*(300.+900.*fract(s*31.)))*(.45+.45*sin(T*1.7+s*40.))*mix(vec3(1.),B,.4);
        c+=mix(A,B,.45)*exp(-d*d*.13)*(.16+K*.85); vec2 e=p/max(d,.01); float ra=smoothstep(.42,.85,n3(vec3(e*2.7,T*.22)))*.65+smoothstep(.5,.9,n3(vec3(e*6.5,T*.34+5.)))*.5; c+=B*ra*exp(-d*.3)*K*1.1;
        c*=1.-D*.97; c+=mix(vec3(.45,.1,1.),B,.3)*D*exp(-pow((d-1.5-.55*(n3(vec3(e*1.6+d*.5,T*.7))-.5))*mix(5.5,3.4,K),2.))*(.10+K*.9)*(.35+1.3*n3(vec3(e*3.4-d,T*.9+7.)));
        if(WO>.001){ float R=mix(2.1,.55,Z),w=(R*1.4-d)*(.8+Z*2.4)+T*.8; vec2 q=mat2(cos(w),-sin(w),sin(w),cos(w))*p/R; float m=f2(q*1.9+f2(q*2.6+T*.15)*1.1); float b=smoothstep(1.12,.25,d/R+(m-.5)*.95); vec3 cc=mix(A*.55,B,smoothstep(.25,.75,m))*(.45+1.2*m); cc+=vec3(1.,.96,1.)*pow(max(0.,1.-d/R),2.4)*(.35+K*1.1); vec2 gz=fract(q*9.)-.5; cc+=step(.86,h21(floor(q*9.)))*exp(-dot(gz,gz)*60.)*(B+.3)*1.1*b; c=mix(c,cc,b*WO); }
        c+=mix(B,vec3(1.),.25)*exp(-pow((d-W)*(4.6-W*.3),2.))*max(0.,1.-W/7.)*.62;
        gl_FragColor=vec4(c,1.); }` })); m.frustumCulled = false; m.renderOrder = -50; this.scene.add(m, this.parts);
  }
  size(asp: number): void { if (asp < 0.8) { this.halfW = 2.7; this.halfH = 2.7 / asp; } else { this.halfH = 3.9; this.halfW = 3.9 * asp; } this.cam.aspect = asp; this.cam.position.z = this.halfH / Math.tan((15 * Math.PI) / 180); this.cam.updateProjectionMatrix(); this.u.h.value.set(this.halfW, this.halfH); }
  farben(a: string, b: string, sofort = false): void { this.A.set(a); this.B.set(b); if (sofort) { this.u.A.value.copy(this.A); this.u.B.value.copy(this.B); } }
  /** Welt bereitstellen; erfüllt, sobald ohne Ruckeln gezeichnet werden kann */
  async lade(id: string, m: number[]): Promise<void> { this.weg(); const v = weltView(id, 1, true, m); v.visible = false; this.welt = v; this.scene.add(v); await this.bereit(v, this.scene, this.cam).catch(() => undefined); }
  /** k = Wachstum durch Krachen; passt immer noch ganz ins Bild */
  wachse(g: number, k: number): void { this.ziel = Math.min(2.15, BILD[g]! * k); }
  weg(): void { if (this.welt) { this.scene.remove(this.welt); this.welt.free(); this.welt = null; } }
  auftritt(g: number, von = 0, k = 1): void { this.wachse(g, k); this.s = this.ziel * von; this.sv = 0; if (this.welt) this.welt.visible = true; }
  schlag(blitz: number, stark = 1, c = this.B, n = 40): void { this.blitz = Math.max(this.blitz, blitz); this.welle = 0.2; this.sv += 2.4 * stark * this.ziel; this.bebenT = Math.max(this.bebenT, stark * 0.25); this.parts.burst(0, this.y, Math.round(n * stark), 5 + 3 * stark, 0.16 + 0.05 * stark, 1 + 0.4 * stark, c, this.B); }
  /** Funken stürzen zur Mitte */
  sog(n: number, c = this.B): void { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = 2.6 + Math.random() * 2.2, l = 0.7 + Math.random() * 0.4; this.parts.emit(Math.cos(a) * r, this.y + Math.sin(a) * r, 0, (-Math.cos(a) * r * 2.6) / l / 0.93, (-Math.sin(a) * r * 2.6) / l / 0.93, 0, l, 0.05 + 0.08 * Math.random(), c); } }
  /** ein Stück fliegt von außen in die Welt */
  treffer(c: THREE.Color): void { const a = Math.random() * 6.283; for (let i = 0; i < 16; i++) { const r = this.ziel + i * 0.17; this.parts.emit(Math.cos(a) * r, this.y + Math.sin(a) * r, 1, -Math.cos(a) * 2, -Math.sin(a) * 2, 0, 0.3 + 0.02 * i, 0.32 * (1 - i / 18), c); } this.schlag(0.55, 0.7, c, 26); }
  dreh(dx: number, dy: number): void { this.vr = dx * 0.9; if (this.welt) this.welt.netz.rotation.y += dx * 0.012; this.neig = Math.max(-0.7, Math.min(0.7, this.neig + dy * 0.006)); }
  stelle(): void { this.y = this.hoch; this.s = this.ziel; this.sv = 0; this.k = this.energie; this.du = this.dunkel; this.blitz = 0; this.welle = 99; this.neig = 0; this.vr = 0; }
  update(dt: number, px: number, beben: boolean, blitze: boolean): void {
    const e = Math.min(1, dt * 7), u = this.u; this.y += (this.hoch - this.y) * e; for (let r = dt; r > 1e-5; r -= 1 / 120) { const q = Math.min(r, 1 / 120); this.sv += ((this.ziel - this.s) * 190 - this.sv * 15) * q; this.s = Math.max(0, this.s + this.sv * q); } this.k += (this.energie - this.k) * Math.min(1, dt * 5); this.du += (this.dunkel - this.du) * Math.min(1, dt * 6);
    this.blitz = Math.max(0, this.blitz - dt * 2.6); this.welle = Math.min(99, this.welle + dt * 9); u.A.value.lerp(this.A, e * 0.6); u.B.value.lerp(this.B, e * 0.6); u.y.value = this.y; u.K.value = this.k; u.D.value = this.du; u.W.value = this.welle; u.WO.value = this.wolke; u.Z.value = this.zug;
    if (this.welt) { this.welt.position.set(0, this.y, 0); this.welt.rotation.x = this.neig + 0.12; this.welt.scale.setScalar(Math.max(0.001, this.s)); this.welt.blitz = this.blitz * (blitze ? 1 : 0.3); this.vr *= Math.exp(-dt * 3); this.welt.update(dt); this.welt.netz.rotation.y += this.vr * dt; this.welt.px = px; }
    this.bebenT = Math.max(0, this.bebenT - dt); const b = beben ? this.bebenT * 0.22 : 0; this.cam.position.x = Math.sin(U.uT.value * 70) * b; this.cam.position.y = Math.cos(U.uT.value * 61) * b; this.parts.px = px * 0.9; this.parts.flush();
  }
}
