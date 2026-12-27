import * as THREE from 'three';
import { NOISE } from './glsl';
import { RAUSCH, TNOISE } from './rauschbild';
import { stage } from '../core/data/stages';

/** Jede Stufe ist ein eigener Ort. p = Bild (-1..1), w = Weltversatz (Parallaxe), T = Zeit */
const STYLES: string[] = [
  // 0 Quantenschaum: schwebende Wahrscheinlichkeitsringe
  `vec3 c=mix(c0,c1,.5+.5*p.y*.6+.3*f2(p*1.5+w*.3)); for(int i=0;i<4;i++){ float k=float(i); vec2 q=(p+w*(.12+.05*k))*(1.1+.35*k)+k*3.7; vec2 id=floor(q); vec2 f=fract(q)-.5; float r=.14+.17*h21(id+k); float d=length(f+.11*vec2(sin(T*.3+id.x*3.),cos(T*.25+id.y*4.))); c+=c2*(smoothstep(.05,.0,abs(d-r))*.17+exp(-d*d*18.)*.1)*smoothstep(.5,.36,max(abs(f.x),abs(f.y)))*(.5+.5*sin(T*.6+h21(id)*6.)); } c+=c3*pow(f2(p*3.+w*.4+T*.03),5.)*1.4; return c;`,
  // 1 Ursuppe: warme, zähe Blasen
  `vec2 q=p*1.1+w*.18; float a=f2(q+vec2(f2(q*1.4+T*.04),f2(q*1.7-T*.03))*1.8); vec3 c=mix(c0,c1,smoothstep(.2,.65,a)); c=mix(c,c2,smoothstep(.52,.85,a)*.75); float e=smoothstep(.03,.0,abs(a-.56)); c+=c3*e*.22; for(int i=0;i<3;i++){ vec2 b=fract((p+w*.25)*(.6+.3*float(i))+float(i)*.37+vec2(0,-T*.012))-.5; float d=length(b); c+=c2*smoothstep(.2,.0,d)*.13+c3*smoothstep(.012,.0,abs(d-.19))*.1; } return c;`,
  // 2 Lichtbahnen im Staub
  `vec3 c=mix(c0,c1,.55-.35*p.y); vec2 q=p-vec2(-.9,1.9); float a=atan(q.x,-q.y); float ray=0.; ray+=pow(n2(vec2(a*9.+w.x*.25,T*.06)),2.5); ray+=.6*pow(n2(vec2(a*21.-w.x*.4,T*.09+4.)),3.); float f=exp(-length(q)*.42); c+=mix(c2,c3,f)*ray*f*1.9; c+=c2*pow(f2(p*2.+w*.35+vec2(T*.03,T*.02)),3.)*.8; return c;`,
  // 3 Staubscheibe: geneigte Bahnen
  `vec2 q=(p+w*.1-vec2(.5,.75)); q=mat2(.86,.5,-.5,.86)*q; q.y*=2.8; float r=length(q); float b=n2(vec2(r*9.,q.x/(r+.2)*1.7+T*.03))*.6+n2(vec2(r*26.,3.))*.4; vec3 c=mix(c0,c1,smoothstep(3.2,.2,r)); c=mix(c,c2,smoothstep(.35,.95,b)*smoothstep(3.4,.4,r)*.7); c+=c3*exp(-r*r*3.2)*.9; c+=c1*f2(p*2.+w*.3)*.25; return c;`,
  // 4 Trümmerfeld im Gegenlicht: schwarzer Raum, Sonne außerhalb des Bildes links oben, Staubschleier, die ihr Licht fangen
  `vec2 so=vec2(-1.25,1.75); float d=length(p-so); vec2 q=p*.85+w*.12; vec2 v=vec2(f2(q*1.3+T*.006),f2(q*1.5+4.-T*.005)); float a=f2(q*vec2(1.2,1.7)+v*1.5),b=f2(q*3.1+v*2.2+9.); float st=smoothstep(.42,.82,a*.75+b*.3); vec3 c=c0*(.75+.5*a); c+=c1*st*(.35+1.5*exp(-d*.75)); c+=mix(c1,c2,.6)*pow(st,2.)*b*(.2+1.6*exp(-d*.9)); c+=c2*exp(-d*1.35)*.55+c3*exp(-d*2.6)*.9; c=mix(c,c0*.55,smoothstep(.5,.72,f2(q*1.9+v+17.))*.75); c+=vec3(.05,.07,.11)*smoothstep(.45,.9,f2(q*.9+30.))*smoothstep(-1.,1.6,p.x-p.y); return c;`,
  // 5 Trümmergürtel: Schichten aus fernen Felsen
  `vec3 c=mix(c0,c1,.4+.5*f2(p*1.2+w*.15)); c+=c2*.5*exp(-pow((p.y+p.x*.35+.2+w.y*.1)*1.7,2.))*f2(p*3.+w*.2); for(int i=0;i<3;i++){ float k=float(i); vec2 q=(p+w*(.12+.1*k))*(3.6-k*.9)+k*5.1; vec2 id=floor(q),f=fract(q)-.5; float s=.1+.24*h21(id+9.); float d=length(f*vec2(1.,1.3)+.2*(vec2(h21(id),h21(id+3.))-.5))+.09*n2(q*4.); float m=smoothstep(s,s-.03,d)*step(.45,h21(id+5.)); vec3 rc=mix(c0*1.3,c2*.55,smoothstep(.15,-.25,f.x-f.y*.8)); c=mix(c,rc,m*(.35+.2*k)); } return c;`,
  // 6 Silbernacht: großer Horizont und Mondlicht
  `vec3 c=mix(c1*.9,c0,smoothstep(-1.2,1.3,p.y)); vec2 m=p-vec2(.62,1.12)+w*.04; float d=length(m); c+=c2*exp(-d*1.9)*.75+c3*smoothstep(.36,.345,d)*(.55+.35*f2(m*7.)); c+=c3*smoothstep(.02,.0,abs(d-.62))*.09; float cl=f2(vec2(p.x*.9,p.y*2.8)+w*vec2(.25,.4)+T*.012); c+=c2*smoothstep(.48,.85,cl)*.42; return c;`,
  // 7 Vor dem Ringriesen: ein gewaltiger Nachbar, Polarlicht und Staubwolken
  `vec3 c=mix(c1*.42,c0*.7,smoothstep(-1.5,1.1,p.y)); vec2 q=p*.75+w*.10; float a=f2(q+1.7*vec2(f2(q*1.3+T*.012),f2(q*1.5+4.-T*.01))); c+=mix(c1,c2,a)*smoothstep(.44,.95,a)*.75; c+=vec3(.35,.16,.6)*smoothstep(.45,.85,f2(q*1.7+9.))*.4;
   for(int i=0;i<2;i++){ float k=float(i); float x=p.x*(1.2+.3*k)+w.x*(.09+.05*k)+k*2.; float y=p.y+.15+k*.75+w.y*.07+.3*sin(x*1.5+T*.13+k*2.)+.2*n2(vec2(x*2.6,T*.1+k)); float cur=smoothstep(.0,.1,y)*exp(-y*2.6); float st=.45+.55*n2(vec2(x*19.,T*.3+k*5.)); c+=mix(c2,mix(c2,vec3(.6,.4,1.),.8),smoothstep(0.,.9,y))*cur*st*.42; }
   vec2 m=p-vec2(.74,1.16)+w*.03; float R=.5; vec2 r=mat2(.93,-.36,.36,.93)*m; float rd=length(vec2(r.x,r.y*3.4))/R; float rg=smoothstep(1.28,1.36,rd)*smoothstep(2.15,1.95,rd)*(.45+.55*n2(vec2(rd*34.,1.)))*smoothstep(.0,.03,abs(rd-1.72)); float d=length(m)/R;
   vec3 rc=mix(c2,vec3(.62,.72,.95),.6)*(.22+.3*smoothstep(1.4,-1.,r.x+r.y)); c=mix(c,rc,rg*.7);
   if(d<1.){ float z=sqrt(1.-d*d); vec3 n=vec3(m/R,z); float li=smoothstep(-.25,.95,dot(n,normalize(vec3(-.75,.45,.25)))); float ba=f2(vec2(r.x*1.5+T*.004,r.y*9.+.6*f2(r*4.))); vec3 g=mix(vec3(.10,.22,.42),mix(vec3(.22,.5,.62),vec3(.62,.78,.9),ba),smoothstep(.2,.8,ba)*.8); g=g*(li*.72+.05); g*=1.-.55*smoothstep(.16,.0,abs(length(vec2(r.x,(r.y-.13)*3.4))/R-1.5))*step(r.y,.12); g=mix(g,c2*1.2,pow(1.-z,3.)*(.2+li)); c=mix(c,g,smoothstep(1.,.95,d)); } c+=mix(c2,c3,.4)*exp(-abs(d-1.)*(d<1.?16.:8.))*.26*smoothstep(-.8,.9,dot(m/length(m),vec2(-.8,.5)));
   if(r.y<=0.&&d<1.) c=mix(c,rc,rg*.85); return c;`,
  // 8 Sturmwolken in Bändern
  `float y=p.y*1.3+w.y*.18; float wv=f2(vec2(p.x*1.4+w.x*.2+T*.03*sin(floor(y*2.)*2.),y*3.)); float b=y*2.6+wv*1.7; float s=.5+.5*sin(b*2.4); vec3 c=mix(c0,c1,s); c=mix(c,c2,smoothstep(.55,1.,s)*.6*(.5+wv)); vec2 q=p-vec2(-.55,.6)+w*.18; q.y*=1.7; float r=length(q),a=atan(q.y,q.x)+3./(r+.35)-T*.12; c=mix(c,mix(c1,c3,.5+.5*sin(a*3.+r*9.)),smoothstep(.62,.18,r)*.7); c+=c3*pow(wv,4.)*.7; return c*.8;`,
  // 9 Sonnenwind
  `vec2 q=p-vec2(0.,-2.1)+w*.05; float r=length(q),a=atan(q.x,q.y); float s=f2(vec2(a*5.+w.x*.2,r*1.4-T*.22)); s=s*.65+.35*n2(vec2(a*24.,r*2.-T*.5)); vec3 c=mix(c1,c0,smoothstep(.6,3.6,r)); c+=c2*pow(s,2.4)*exp(-r*.32)*1.7; c+=c3*exp(-r*1.5)*1.3; float l=abs(sin(r*3.2-T*.25+s*3.)); c+=c2*smoothstep(.06,.0,l)*.14; return c*.85;`,
  // 10 Planetenbahnen
  `vec3 c=mix(c0,c1,.5*f2(p*1.3+w*.12)+.3*smoothstep(1.5,-1.,length(p-vec2(.7,1.)))); vec2 q=p-vec2(.75,1.05)+w*.08; q=mat2(.95,.3,-.3,.95)*q; q.y*=1.9; float r=length(q); c+=c3*exp(-r*r*16.)*1.2+c3*exp(-r*2.2)*.35; for(int i=1;i<7;i++){ float k=float(i); float R=.32*k+.05*k*k*.5; c+=c2*smoothstep(.014,.0,abs(r-R))*.32; float a=T*.12/k+k*2.3; vec2 pl=q-R*vec2(cos(a),sin(a)); pl.y/=1.9; float d=length(pl); c+=mix(c2,c3,fract(k*.37))*(smoothstep(.028+.008*k,.02+.008*k,d)*.9+exp(-d*d*90.)*.35); } return c;`,
  // 11 Diamantmeer
  `vec3 c=mix(c0,c1,smoothstep(1.4,-1.,length(p-vec2(-.3,.3))+.5*f2(p*2.+w*.2))); c+=c2*pow(f2(p*1.6+w*.2+T*.01),3.)*.9; for(int i=0;i<3;i++){ float k=float(i); vec2 q=(p+w*(.15+.09*k))*(4.+3.*k)+k*3.3; vec2 id=floor(q),f=fract(q)-.5-.6*(vec2(h21(id),h21(id+7.))-.5); float tw=.5+.5*sin(T*(1.+2.*h21(id+2.))+h21(id)*40.); float d=length(f); float cr=exp(-abs(f.x)*16.)*exp(-abs(f.y)*4.)+exp(-abs(f.y)*16.)*exp(-abs(f.x)*4.); c+=mix(c2,c3,h21(id+4.))*(exp(-d*d*120.)+cr*.4)*tw*step(.5,h21(id+1.))*.75; } return c;`,
  // 12 Farbnebelgebirge
  `vec3 c=c0; for(int i=0;i<5;i++){ float k=float(i); float h=.95-k*.5+.55*f2(vec2(p.x*(1.1+.25*k)+w.x*(.08+.05*k)+k*4.,k+T*.01))-w.y*.06*k; float m=smoothstep(.0,.35,h-p.y); vec3 l=mix(c1,mix(c2,c3,fract(k*.41)),.25+.5*f2(p*(2.+k)+w*.2+k)); c=mix(c,l*(.42+.13*k),m*.72); c+=l*exp(-abs(h-p.y)*7.)*.16; } return c;`,
  // 13 Spiralstraßen
  `vec2 q=p-vec2(.55,1.)+w*.06; q=mat2(.9,.43,-.43,.9)*q; q.y*=1.5; float r=length(q),a=atan(q.y,q.x); float s=.5+.5*cos(2.*(a-log(r+.06)*2.6+T*.03)); float d=f2(q*5.+w*.05)*.6+.4*f2(q*13.); vec3 c=mix(c0,c1,exp(-r*.8)*(.4+.6*s)); c+=c2*pow(s,2.2)*d*exp(-r*.75)*1.25; c+=mix(c2,c3,.5)*(exp(-r*r*9.)*.4+exp(-r*3.)*.22); return c;`,
  // 14 Kosmisches Netz
  `vec3 c=mix(c0,c0*1.6,f2(p+w*.1)); for(int i=0;i<2;i++){ float k=float(i); vec3 v=vor(vec3((p+w*(.12+.1*k))*(1.3+.9*k)+.25*f2(p*3.),k*7.+T*.015)); float e=smoothstep(.16,.0,v.y); c+=mix(c1,c2,e)*e*(.65-.2*k)*(.5+f2(p*6.+w*.4)); c+=c3*exp(-v.x*v.x*70.)*.0+c3*pow(e,6.)*.35; } return c;`,
  // 15 Blasen-Universen
  `vec3 c=mix(c0,c1,.5+.4*sin(p.y*1.4+T*.05)+.3*f2(p*1.4+w*.1)); for(int i=0;i<4;i++){ float k=float(i); vec2 q=(p+w*(.08+.07*k))*(.62+.33*k)+k*2.7+vec2(0.,T*.008); vec2 id=floor(q),f=fract(q)-.5-.25*(vec2(h21(id),h21(id+5.))-.5); float R=.2+.16*h21(id+3.); float d=length(f)/R; if(d<1.06){ vec3 ic=mix(c2,c3,h21(id+8.)); float in_=f2(f*7./R+id*3.+T*.02); float rn=smoothstep(1.05,.94,d); c=mix(c,mix(c1,ic,in_),.38*rn); c+=ic*pow(min(d,1.),9.)*.55*rn+c3*smoothstep(.16,.0,length(f/R-vec2(-.4,.45)))*.5; } else c+=c2*exp(-(d-1.)*9.)*.14; } return c;`,
];

/** Wie hell ein Ort sein darf: Der Kern bleibt immer das Hellste im Bild */
const HELL = [0.62, 0.62, 0.5, 0.62, 0.8, 1, 0.72, 1, 0.62, 0.5, 0.85, 0.72, 0.85, 0.72, 0.42, 0.42];
const frag = (style: number): string => /* glsl */ `
  precision highp float; varying vec2 vU; uniform float T,uA,uS,uZoom; uniform vec2 uW; uniform vec3 c0,c1,c2,c3; ${NOISE} ${TNOISE}
  vec3 sky(vec2 p, vec2 w){ ${STYLES[style]} }
  void main(){ vec2 p=(vU*2.-1.)*vec2(uA,1.)*1.6*uZoom; vec3 c=sky(p,uW);
    c*=1.-.32*smoothstep(.7,2.1,length(p/uZoom)); c*=${HELL[style]!.toFixed(2)}*mix(${style === 7 ? '1.' : '.62'},1.,smoothstep(.15,1.05,length(p/uZoom-vec2(0.,.1)))); float mx=max(c.r,max(c.g,c.b)); c/=1.+.7*max(0.,mx-.5); c+=(h21(vU*917.+T)-.5)*.012; gl_FragColor=vec4(max(c,0.)*uS,1.); }`;

interface Layer { mat: THREE.ShaderMaterial; rt: THREE.WebGLRenderTarget; stage: number }

/** Rendert den Ort in eine kleine Textur und blendet beim Aufstieg über */
export class Backdrop {
  readonly mesh: THREE.Mesh;
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private scene = new THREE.Scene();
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private cur!: Layer; private old: Layer | null = null;
  private mix = 1; private frame = 0; private h = 480; private aspect = 0.5;
  private show: THREE.ShaderMaterial;
  dim = 1;
  constructor() {
    this.scene.add(this.quad); this.quad.frustumCulled = false;
    this.show = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { a: { value: null }, b: { value: null }, m: { value: 1 }, dim: { value: 1 } },
      vertexShader: `varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,1.,1.); }`,
      fragmentShader: `varying vec2 u; uniform sampler2D a,b; uniform float m,dim; void main(){ vec2 q=u-.5; if(m>=1.){ gl_FragColor=vec4(texture2D(a,u).rgb*dim,1.); return; }
        // Der alte Ort schrumpft zu einem Fleck um den Kern, der neue weitet sich
        float k=smoothstep(0.,1.,m); float s=pow(1.-k,-1.7); vec2 o=q*s; vec3 A=texture2D(a,.5+q*mix(.35,1.,k)).rgb; vec3 B=texture2D(b,clamp(.5+o,.0,1.)).rgb;
        float e=mix(1.,smoothstep(.5,.22,length(o)),smoothstep(0.,.12,k)); gl_FragColor=vec4(mix(A,B*(1.+k),e)*dim,1.); }`,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.show);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = -100;
  }
  private layer(n: number): Layer {
    const s = stage(n); const c = s.sky.map((x) => new THREE.Color(x));
    const mat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }`, fragmentShader: frag(s.style),
      uniforms: { uN: RAUSCH, T: { value: 0 }, uA: { value: 1 }, uS: { value: 1 }, uZoom: { value: 1 }, uW: { value: new THREE.Vector2() }, c0: { value: c[0] }, c1: { value: c[1] }, c2: { value: c[2] }, c3: { value: c[3] } },
    });
    return { mat, stage: n, rt: new THREE.WebGLRenderTarget(Math.round(this.h * this.aspect), this.h, { depthBuffer: false, generateMipmaps: false }) };
  }
  size(aspect: number, h: number): void {
    this.aspect = aspect; this.h = h;
    for (const l of [this.cur, this.old, this.ready]) l?.rt.setSize(Math.max(8, Math.round(h * aspect)), h);
    this.frame = 0;
  }
  private ready: Layer | null = null;
  /** Nächsten Ort vorab übersetzen, damit der Aufstieg nicht ruckelt */
  prepare(r: THREE.WebGLRenderer, n: number): void {
    if (this.ready?.stage === n || this.cur.stage === n) return; if (this.ready) { this.ready.mat.dispose(); this.ready.rt.dispose(); }
    this.ready = this.layer(n); const m = this.quad.material; this.quad.material = this.ready.mat;
    // ins selbe Ziel wie später zeichnen, sonst entsteht beim Aufstieg doch noch ein zweites Programm
    const z = r.getRenderTarget(); r.setRenderTarget(this.ready.rt); void r.compileAsync(this.scene, this.cam); r.setRenderTarget(z); this.quad.material = m;
  }
  bereit(n: number): boolean { return this.ready?.stage === n || this.cur.stage === n; }
  set(n: number, blend: boolean): void {
    if (this.cur && this.cur.stage === n) return;
    if (this.old) { this.old.mat.dispose(); this.old.rt.dispose(); this.old = null; }
    if (this.cur) { if (blend) { this.old = this.cur; this.mix = 0; } else { this.cur.mat.dispose(); this.cur.rt.dispose(); } }
    this.cur = this.ready?.stage === n ? this.ready : this.layer(n); if (this.cur === this.ready) this.ready = null; this.frame = 0;
  }
  render(r: THREE.WebGLRenderer, t: number, dt: number, x: number, y: number, every: number): void {
    if (this.mix < 1) { this.mix = Math.min(1, this.mix + dt / 1.7); if (this.mix >= 1 && this.old) { this.old.mat.dispose(); this.old.rt.dispose(); this.old = null; } }
    if (this.frame++ % every === 0) {
      const u = this.cur.mat.uniforms;
      u.T!.value = t; u.uA!.value = this.aspect; (u.uW!.value as THREE.Vector2).set(x * 0.12, y * 0.12);
      this.quad.material = this.cur.mat;
      const old = r.getRenderTarget(); r.setRenderTarget(this.cur.rt); r.render(this.scene, this.cam); r.setRenderTarget(old);
    }
    const s = this.show.uniforms; s.a!.value = this.cur.rt.texture; s.b!.value = (this.old ?? this.cur).rt.texture; s.m!.value = this.mix; s.dim!.value = this.dim;
  }
}

/** Sterne in mehreren Tiefen, umlaufend im Shader verschoben: ein Zeichenaufruf */
export class Stars extends THREE.Points {
  constructor(n = 420) {
    const p = new Float32Array(n * 3), c = new Float32Array(n);
    for (let i = 0; i < n; i++) { p[i * 3] = Math.random(); p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = Math.random(); c[i] = Math.random(); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(c, 1));
    super(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { T: { value: 0 }, w: { value: new THREE.Vector2() }, asp: { value: 0.5 }, px: { value: 1 }, col: { value: new THREE.Color('#fff') }, z: { value: 1 }, a: { value: 1 } },
      vertexShader: `attribute float s; uniform float T,asp,px,z; uniform vec2 w; varying float v; void main(){ float d=.15+.85*position.z*position.z; vec2 q=fract(position.xy-w*d*.05*vec2(1./asp,1.)*.6)*2.-1.; q*=mix(1.,z,d); gl_Position=vec4(q*1.05,.9999,1.); v=(.35+.65*d)*(.55+.45*sin(T*(.6+s*2.)+s*50.)); gl_PointSize=px*(1.2+4.2*d*d*(.4+s)); }`,
      fragmentShader: `uniform vec3 col; uniform float a; varying float v; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=length(p); float g=exp(-d*d*5.); gl_FragColor=vec4(mix(col,vec3(1.),g*.7)*g*v*a,1.); }`,
    }));
    this.frustumCulled = false; this.renderOrder = -90;
  }
  get u(): Record<string, THREE.IUniform> { return (this.material as THREE.ShaderMaterial).uniforms; }
}
