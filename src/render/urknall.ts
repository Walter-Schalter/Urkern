import * as THREE from 'three';
import { CoreView } from './core';
import { Particles, Rings } from './fx';
import { NOISE } from './glsl';
import { U } from './mat';

/** Zeiten in Sekunden: Kollaps, Stille, Ausdehnung */
export const FILM = { kollaps: 3, stille: 1.05, knall: 4.8 };
const glatt = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Die größte Szene im Spiel: Alles stürzt in den Kern, Stille, dann ein neues All. Eigener Ort wie die Bühne. */
export class Urknall {
  readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(30, 0.5, 0.1, 120); readonly parts = new Particles(1800); readonly ringe = new Rings(10);
  an = false; private halfW = 5; private halfH = 10; private alt: CoreView | null = null; private neu: CoreView | null = null; private beben = 0; private spur = 0;
  /** Wie weit alles schon zur Mitte geströmt ist: Der Einsturz wird immer schneller */
  private fluss = 0;
  readonly u = { T: U.uT, h: { value: new THREE.Vector2() }, A: { value: new THREE.Color() }, B: { value: new THREE.Color() }, N: { value: new THREE.Color() }, Z: { value: 0 }, F: { value: 0 }, S: { value: 0 }, K: { value: -1 }, L: { value: 1 } };
  private cA = new THREE.Color(); private cB = new THREE.Color();
  constructor(private bereit: (v: THREE.Object3D, s: THREE.Scene, c: THREE.Camera) => Promise<unknown>) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: `varying vec2 u; void main(){ u=position.xy; gl_Position=vec4(position.xy,0.,1.); }`,
      fragmentShader: `varying vec2 u; uniform float T,Z,F,S,K,L; uniform vec2 h; uniform vec3 A,B,N; ${NOISE}
      // Sterne auf Bahnen durch die Mitte: g zählt Winkel, r läuft mit dem Fluss
      float sterne(float a,float lr,float n,float len){ float g=a*n; float i=floor(g); float s=h11(i+n); float x=fract(g)-.5; float y=fract(lr*(.55+s*.5)+s*17.); return exp(-x*x*(26.+60.*s))*smoothstep(0.,.08,y)*exp(-y*len)*step(.35,s); }
      void main(){ vec2 p=u*h; float d=length(p)+1e-4, a=atan(p.y,p.x)/6.28318+.5, lr=log(d); vec2 e=p/d; vec3 c=vec3(0.);
        if(K<0.){
          float w=Z*Z*5.; float sa=fract(a+(.10+Z*.5)/(d+.6)*Z+T*.004);
          vec2 q=mat2(cos(w/(d+.7)),-sin(w/(d+.7)),sin(w/(d+.7)),cos(w/(d+.7)))*p*(1.+Z*1.6/(d+.4));
          float n=f2(q*.34+F*.15*e), m=f2(q*.8-vec2(T*.03,3.));
          vec3 neb=mix(vec3(.02,.018,.06),A*.5,smoothstep(.3,.75,n)); neb=mix(neb,B*.55,smoothstep(.5,.85,m)*.6);
          float st=sterne(sa,lr+F,90.,2.5)+.8*sterne(sa+.013,lr*1.2+F*1.3,150.,3.5);
          float zu=mix(14.,.0,Z*Z*Z); float rand=smoothstep(zu+3.,zu*.25,d);
          float sog=pow(max(0.,n3(vec3(e*3.2,lr*1.3+F*1.6))-.35),1.4)*Z;
          c=neb*(1.-.5*Z)+(mix(vec3(1.),B,.35))*st*(.25+1.5*Z)*smoothstep(.2,1.4,d)+mix(A,B,.6)*sog*2.4*exp(-d*.16);
          c+=mix(B,vec3(1.,.95,.85),.5)*exp(-d*d*mix(.9,3.,Z))*Z*1.5; c*=rand;
          c*=1.-S; float herz=.6+.4*sin(T*9.); c+=vec3(1.,.97,.92)*S*(exp(-d*d*900.)*1.6+exp(-d*14.)*.35*herz+exp(-abs(p.y)*60.)*exp(-abs(p.x)*2.2)*.3*herz);
        } else {
          float R=15.*(1.-exp(-K*.62)), x=d/max(R,.01), kuehl=exp(-K*.75);
          float n=f3(vec3(e*2.1,lr*1.6-K*2.4)), n1=f3(vec3(p*.42/(.35+K*.5),K*.35+9.));
          float feuer=smoothstep(1.02,.55,x+(n-.5)*.55);
          vec3 heiss=mix(vec3(1.,.42,.18),vec3(1.,.86,.5),smoothstep(.35,.75,n1)); heiss=mix(heiss,vec3(1.),smoothstep(.62,.0,x)*kuehl);
          vec3 kalt=mix(N*.16,N*.75,smoothstep(.42,.82,n1)); kalt=mix(kalt,mix(vec3(.55,.18,.9),vec3(.12,.65,.9),n)*.55,smoothstep(.5,.75,n)*.7);
          float alt=smoothstep(.5,2.8,K+(1.-x)*.8); c=mix(heiss*(.75+1.1*n1),kalt,alt)*feuer;
          vec3 ring=vec3(exp(-pow((x-1.03)*11.,2.)),exp(-pow((x-1.)*11.,2.)),exp(-pow((x-.965)*11.,2.))); c+=ring*1.5*exp(-K*.55)*(.55+.9*n);
          float x2=d/max(15.*(1.-exp(-max(0.,K-.35)*.8)),.01); c+=mix(B,vec3(1.),.4)*exp(-pow((x2-1.)*16.,2.))*.9*exp(-K*.6);
          float str=pow(max(0.,n3(vec3(e*5.,K*.5))*.7+n3(vec3(e*13.,K*.8+4.))*.5-.42),1.5); c+=vec3(1.,.93,.8)*str*4.2*exp(-d*.09)*exp(-K*.85);
          float ruh=1.-exp(-K*.8), kz=2.+K*K*2.6; float st=sterne(a,lr-4.2*ruh-F,80.,kz)+.9*sterne(a+.02,lr*1.3-F*1.4-3.*ruh,170.,kz*1.4); c+=mix(vec3(1.),N,.3)*st*smoothstep(.15,.9,K)*1.5*smoothstep(1.1,.8,x)*smoothstep(.3*K,.3+1.1*K,d);
          c+=vec3(1.,.98,.94)*exp(-d*d*.05/(.05+K*.12))*exp(-K*2.1)*2.2; c+=vec3(1.)*exp(-K*7.)*L*1.6;
        }
        gl_FragColor=vec4(c,1.); }` })); m.frustumCulled = false; m.renderOrder = -50; this.scene.add(m, this.parts, this.ringe);
  }
  size(halfW: number, halfH: number, asp: number): void { this.halfW = halfW; this.halfH = halfH; this.cam.aspect = asp; this.cam.position.z = halfH / Math.tan((15 * Math.PI) / 180); this.cam.updateProjectionMatrix(); this.u.h.value.set(halfW, halfH); }
  /** alt und neu = Stufen vorher und nachher; erfüllt, sobald ohne Ruckeln gezeichnet werden kann */
  async lade(alt: number, neu: number, f: { a: string; b: string; n: string }): Promise<void> {
    this.weg(); this.alt = new CoreView(alt); this.neu = new CoreView(neu); this.neu.scale.setScalar(0.001); this.scene.add(this.alt, this.neu); this.u.A.value.set(f.a); this.u.B.value.set(f.b); this.u.N.value.set(f.n); this.cA.set(f.a); this.cB.set(f.b);
    this.u.Z.value = this.u.S.value = this.u.F.value = this.fluss = 0; this.u.K.value = -1; await this.bereit(this.scene, this.scene, this.cam).catch(() => undefined);
  }
  weg(): void { for (const c of [this.alt, this.neu]) if (c) { this.scene.remove(c); c.free(); } this.alt = this.neu = null; }
  /** z = Kollaps 0..1, s = Stille 0..1, k = Sekunden seit dem Knall oder −1; r = Größe des Kerns im Spiel */
  update(dt: number, z: number, s: number, k: number, r: number, px: number, beben: boolean, blitze: boolean): void {
    const u = this.u, t = U.uT.value; U.uCore.value.set(0, 0, 0.4); this.fluss += dt * (k < 0 ? 0.15 + 3.4 * z * z : 0.05); u.F.value = this.fluss; u.Z.value = z; u.S.value = s; u.K.value = k; u.L.value = blitze ? 1 : 0.12;
    if (k < 0 && s <= 0) { this.beben = 0.02 + 0.5 * z ** 3; this.spur += dt * (40 + 520 * z * z); while (this.spur > 1) { this.spur--; const a = Math.random() * 6.283, d = this.halfW * (0.7 + Math.random() * 1.1), l = 1.15 - 0.6 * z, w = 0.5 + 1.4 * z; this.parts.emit(Math.cos(a) * d, Math.sin(a) * d, 0, -Math.sin(a) * w * d * 0.5, Math.cos(a) * w * d * 0.5, 0, l, 0.1 + 0.16 * Math.random(), Math.random() < 0.5 ? this.cA : this.cB, 1); } }
    else this.beben = k < 0 ? 0 : 0.95 * Math.exp(-k * 1.5);
    // Zum Schluss zieht der neue Kern schon die ersten Funken an
    if (k > 2.7) { this.spur += dt * 90; while (this.spur > 1) { this.spur--; const a = Math.random() * 6.283, d = this.halfW * (0.5 + Math.random() * 0.9), l = 0.9; this.parts.emit(Math.cos(a) * d, Math.sin(a) * d, 0, -Math.cos(a) * d / l - Math.sin(a) * d * 0.5, -Math.sin(a) * d / l + Math.cos(a) * d * 0.5, 0, l, 0.12 + 0.16 * Math.random(), Math.random() < 0.5 ? this.cB : this.u.N.value); } }
    if (this.alt) { const g = k >= 0 || s > 0 ? 0 : r * (1 - glatt(0.35, 1, z) * 0.97) * (1 + 0.035 * z * Math.sin(t * (18 + 40 * z))); this.alt.visible = g > 0.001; this.alt.scale.setScalar(Math.max(0.001, g)); this.alt.rotation.z += dt * z * z * 5; this.alt.hit = z; this.alt.update(t, dt, 0.3 + z); }
    if (this.neu) { const q = k - 2.3, g = q <= 0 ? 0 : r * (1 - Math.exp(-q * 3.2) * Math.cos(q * 6.5)); this.neu.visible = g > 0.001; this.neu.scale.setScalar(Math.max(0.001, g)); this.neu.update(t, dt, 0.6); }
    const b = beben ? this.beben * 0.3 : 0; this.cam.position.x = Math.sin(t * 71) * b; this.cam.position.y = Math.cos(t * 59) * b; this.cam.rotation.z = Math.sin(t * 43) * b * 0.05; this.parts.px = px * 0.9; this.parts.flush();
  }
  knall(n: number): void {
    const gold = new THREE.Color('#ffd27a'), weiss = new THREE.Color('#ffffff'), rosa = new THREE.Color('#ff7ad0');
    this.parts.burst(0, 0, Math.round(620 * n), 17, 0.42, 2.6, gold, weiss); this.parts.burst(0, 0, Math.round(420 * n), 9, 0.3, 3.4, this.cB, rosa); this.parts.burst(0, 0, Math.round(260 * n), 4.5, 0.2, 4, this.u.N.value, weiss);
    for (let i = 0; i < 4; i++) this.ringe.ping(0, 0, 0.2, this.halfH * (0.8 + i * 0.35), 1.1 + i * 0.45, i % 2 ? rosa : gold, 0.07, false);
  }
}
