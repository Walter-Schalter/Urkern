import * as THREE from 'three';
import { NOISE } from './glsl';
import type { Pat } from '../core/data/stages';

/** Gemeinsame Werte aller Materialien */
export const U = {
  uT: { value: 0 },
  uCore: { value: new THREE.Vector3() },
  uCoreCol: { value: new THREE.Color('#ffffff') },
  uCorePow: { value: 1 },
  uRim: { value: new THREE.Color('#ffffff') },
  uDeep: { value: new THREE.Color('#000000') },
  /** Dunst der Ferne */
  uFog: { value: new THREE.Color('#000000') },
  /** Einschläge auf dem Kern: Richtung und Startzeit; uHitC = Farbe, w = Wucht */
  uHit: { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, 0, 1, -99)) },
  uHitC: { value: Array.from({ length: 5 }, () => new THREE.Vector4(1, 1, 1, 0)) },
};
export const col = (c: string): THREE.Color => new THREE.Color(c);

/**
 * Jedes Muster setzt t (Mischung B→A) oder base, dazu nach Bedarf
 * glow (leuchtet selbst), h (Höhe für Relief), gl (Glanz) und me (spiegelnd wie Metall).
 */
const PAT: Record<Pat, string> = {
  glatt: `t = .5+.5*p.y; gl=.5;`,
  wirbel: `float w=n3(p*2.2+vec3(0,uT*.25,s*9.)); t = .5+.5*sin(p.y*5.+w*7.+s*6.); gl=.7;`,
  band: `float w=n3(p*2.+s*9.); t = smoothstep(.3,.7,.5+.5*sin(p.y*8.+w*2.6+s*6.)); gl=.3;`,
  fleck: `float w=n3(p*3.4+s*9.); t = smoothstep(.42,.56,w); h=t*.5;`,
  riss: `vec3 v=vor(p*1.9+s*5.); t = 1.-smoothstep(.02,.11,v.y); glow += t*(.7+.3*sin(uT*2.+s*20.)); h=.4*smoothstep(0.,.2,v.y)+.2*n3(p*9.);`,
  krater: `vec3 v=vor(p*2.1+s*5.); float c0=smoothstep(.36,.22,v.x); t = .75-.5*c0+.3*smoothstep(.06,.0,abs(v.x-.36)); h=(1.-c0)*.8+.25*n3(p*9.); gl=.1;`,
  facette: `t = clamp(.5+.5*dot(n,normalize(vec3(.4,.8,.3)))+.25*sin(p.x*5.+s*6.),0.,1.); gl=.9; me=.15;`,
  land: `float w=f3(p*1.7+s*9.); t = smoothstep(.47,.5,w); h=t*w*1.4; gl=(1.-t)*.8; t*= .75+.25*n3(p*6.);`,
  plasma: `float w=n3(p*3.+vec3(uT*.4,-uT*.3,s*9.)); w=n3(p*2.+w*2.4+uT*.2); t = smoothstep(.25,.75,w); glow += .35+.4*t;`,
  punkte: `vec3 v=vor(p*2.8+s*5.); t = smoothstep(.42,.12,v.x); glow += t*.5;`,
  mond: `float r=length(p); float m=f3(p*1.5+s*7.); vec3 v=vor(p*5.+s*5.); float c0=smoothstep(.34,.2,v.x); t=clamp(.2+.75*smoothstep(.32,.62,m)+(r-1.)*3.2-.22*c0,0.,1.); h=(1.-c0)*.5+.22*n3(p*8.); gl=.12;`,
  eis: `vec3 V0=normalize(cameraPosition-vW); vec3 v=vor(p*2.1-V0*.7+s*7.); float cr=smoothstep(.1,.0,v.y); float f=pow(max(0.,1.-abs(dot(n,V0))),1.4); t=clamp(.12+.4*v.x+.55*f+.5*cr,0.,1.); glow+=.12+.35*cr*(1.-f); gl=1.; me=.28; h=.12*n3(p*12.);`,
  wasser: `vec3 v=vor(p*2.3+vec3(0.,uT*.35,s*9.)+.6*n3(p*2.+uT*.3)); float ca=pow(clamp(1.-v.y*2.4,0.,1.),4.); t=clamp(.1+.45*smoothstep(-.9,1.,p.y)+ca*.75,0.,1.); glow+=.12+ca*.4; gl=1.; me=.42; h=n3(p*3.+uT*.7)*1.1;`,
  metall: `vec3 q=p+.05*n3(p*6.); float l=abs(sin(dot(q,vec3(9.,5.,2.))*2.4+s*9.))*abs(sin(dot(q,vec3(-4.,9.,3.))*2.4)); float ru=smoothstep(.5,.62,f3(p*2.2+s*9.)); t=mix(.55+.45*l,.05+.3*n3(p*9.),ru); h=mix(l*.10,.3*n3(p*8.),ru); gl=mix(1.,.1,ru); me=mix(.9,.05,ru);`,
  insel: `float y=dot(p,vec3(0.,.8776,.4794)); float st=.5+.5*sin(y*24.+n3(p*4.)*6.); base=mix(vB*(.55+.6*st),vec3(.96,.86,.6),smoothstep(.06,.11,y)); float gr=n3(p*9.+s); base=mix(base,mix(vA*.72,vA*1.12,gr),smoothstep(.13,.17,y)); base=mix(base,mix(vA*vec3(.3,.55,.5),vA*vec3(1.1,1.02,.7),smoothstep(.36,.66,y)),smoothstep(.29,.33,y)); h=st*.3*step(y,.08)+.12*n3(p*8.); float fl=step(.8,n3(p*17.+s*4.))*smoothstep(.14,.18,y); base=mix(base,vec3(1.,.75,.95),fl*.8); gl=.08;`,
  schale: `float r=length(p); float in_=smoothstep(.955,.93,r)*step(.0,dot(p,vec3(.35,.25,.9))); float cr=smoothstep(.4,.15,vor(p*5.).x); vec3 cru=mix(vB,vA,clamp(.3+.7*f3(p*3.+s*5.)+(r-1.)*3.,0.,1.)); float w=r+.07*(n3(p*6.)-.5); vec3 ly=mix(vec3(1.9,1.5,.75),vec3(1.7,.62,.12),smoothstep(.26,.46,w)); ly=mix(ly,vec3(.72,.13,.09),smoothstep(.5,.66,w)); ly=mix(ly,vB*.75,smoothstep(.78,.86,w)); base=mix(cru,ly*(.8+.35*n3(p*14.)),in_); glow+=in_*smoothstep(.72,.35,w)*1.1; h=.5*f3(p*8.); gl=.1;`,
  gelaende: `float w=f3(p*1.8+s*9.); float l=smoothstep(.47,.49,w); vec3 sea=mix(vB*.55,vB*1.5,smoothstep(.3,.48,w)); vec3 la=mix(vA*1.1,vA*vec3(.62,.45,.42),smoothstep(.5,.68,w)); base=mix(sea,la,l); float ic=smoothstep(.78,.86,abs(p.y)+.1*n3(p*6.)); base=mix(base,vec3(.95,.97,1.),ic); float cl=smoothstep(.52,.68,f3(p*vec3(1.6,3.2,1.6)+vec3(uT*.02,s*5.,0.))); base=mix(base,vec3(1.),cl*.8); h=l*w*2.*(1.-cl); gl=(1.-l)*(1.-cl)*.9;`,
};
/** Bewegte Formen */
const FORM: Partial<Record<Pat, string>> = { wasser: `q*=1.+.075*sin(uT*3.1+q.y*4.+iP.y*19.)+.05*sin(uT*4.3+q.x*5.+iP.y*7.);` };

/**
 * Anime-Oberfläche für Dinge, instanziert.
 * iA/iB Farben, iP: x=Glühen, y=Zufall, z=essbar, w=Blitz
 */
const toons = new Map<Pat, THREE.ShaderMaterial>();
/** ein Material je Muster für immer: kein Nachübersetzen beim Stufenwechsel */
export function toonMaterial(pat: Pat): THREE.ShaderMaterial { let m = toons.get(pat); if (!m) toons.set(pat, m = makeToon(pat)); return m; }
export const ALL_PATS = Object.keys(PAT) as Pat[];
function makeToon(pat: Pat): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: /* glsl */ `
      attribute vec3 iA; attribute vec3 iB; attribute vec4 iP; attribute float iQ; uniform vec3 uCore; uniform float uT;
      varying vec3 vP,vN,vW,vA,vB; varying vec4 vI; varying float vS;
      void main(){ vP=position; vA=iA; vB=iB; vI=iP; vec3 q=position; ${FORM[pat] ?? ''}
        mat4 m=modelMatrix*instanceMatrix; vec4 w=m*vec4(q,1.); vS=length(m[1].xyz);
        // Gezeitenkraft: Was dem Kern näher ist, wird stärker gezogen. Aus einer Kugel wird ein Tropfen.
        if(iQ>0.){ vec3 d=uCore-w.xyz; float l=length(d); w.xyz+=d*iQ*.62*exp(-max(l-1.2,0.)*1.15); }
        vW=w.xyz; vN=normalize(mat3(m)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `
      uniform float uT,uCorePow; uniform vec3 uCore,uCoreCol,uRim,uDeep,uFog;
      varying vec3 vP,vN,vW,vA,vB; varying vec4 vI; varying float vS; ${NOISE}
      void main(){ vec3 p=vP,n=normalize(vN),base=vec3(-1.); float s=vI.y,t=.5,glow=0.,h=0.,gl=.25,me=0.;
        ${PAT[pat]}
        if(base.x<0.) base=mix(vB,vA,t);
        // Relief aus der Höhe, ohne zusätzliche Geometrie
        vec3 dx=dFdx(vW),dy=dFdy(vW),r1=cross(dy,n),r2=cross(n,dx); float det=dot(dx,r1); n=normalize(abs(det)*n-sign(det)*(dFdx(h)*r1+dFdy(h)*r2)*vS*.16);
        vec3 L=normalize(vec3(-.45,.65,.62)),V=normalize(cameraPosition-vW),R=reflect(-V,n); float d=dot(n,L),nv=clamp(dot(n,V),0.,1.),fr=pow(1.-nv,2.6);
        float band=smoothstep(-.3,.35,d)*.55+smoothstep(.3,.72,d)*.45;
        // Schatten bleiben farbig: Himmelslicht von unten, warme Kante am Übergang
        vec3 c=mix(base*(.24+uRim*.16)+uDeep*.3,base*1.12,band); c+=base*vec3(.32,.1,.02)*exp(-d*d*22.)*(1.-me);
        vec3 env=mix(uDeep*1.6,uRim*.95,smoothstep(-.35,.75,R.y))+vec3(1.15)*smoothstep(.8,.9,dot(R,normalize(vec3(-.5,.72,.42))))+uCoreCol*.5*smoothstep(.5,1.,dot(R,normalize(uCore-vW+1e-4)));
        c=mix(c,env*mix(vec3(1.),base*1.7,me),clamp(me*.72+gl*fr*.6,0.,1.));
        c+=pow(max(dot(n,normalize(L+V)),0.),mix(9.,120.,gl))*gl*(.6+.9*gl);
        // Licht des Kerns fällt auf alles in seiner Nähe
        vec3 tc=uCore-vW; float dc=length(tc); float lc=max(dot(n,tc/dc)*.8+.2,0.)*uCorePow/(1.+dc*dc*.11);
        c+=uCoreCol*lc*(.12+.62*base);
        c=mix(c,base*1.45+.05,clamp(vI.x*.5+glow*.85,0.,.95));
        c+=mix(uRim*.3,vA*.9+uRim*.35,vI.z)*fr*(.3+.35*vI.z);
        c=mix(c,c*.72+uDeep*.18,(1.-vI.z)*step(-9.,vW.z));
        // Dunst: je weiter hinten, desto mehr nimmt die Luft die Farbe an
        c=mix(c,uFog,smoothstep(-6.,-80.,vW.z)*.9+.0);
        c=mix(c,vec3(1.6),vI.w);
        gl_FragColor=vec4(c,1.); }`,
  });
}

/** Kleine Hülle, die Farben und Werte je Instanz verwaltet */
export class ToonMesh extends THREE.InstancedMesh {
  a: THREE.InstancedBufferAttribute; b: THREE.InstancedBufferAttribute; p: THREE.InstancedBufferAttribute; q: THREE.InstancedBufferAttribute;
  constructor(geo: THREE.BufferGeometry, pat: Pat, readonly cap: number) {
    super(geo.clone(), toonMaterial(pat), cap);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    this.b = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    this.p = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    this.q = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1); this.geometry.setAttribute('iQ', this.q);
    this.geometry.setAttribute('iA', this.a); this.geometry.setAttribute('iB', this.b); this.geometry.setAttribute('iP', this.p);
    this.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.frustumCulled = false; this.count = 0;
  }
  look(i: number, a: THREE.Color, b: THREE.Color, glow: number, seed: number, edible: number, flash = 0, pull = 0): void {
    this.a.setXYZ(i, a.r, a.g, a.b); this.b.setXYZ(i, b.r, b.g, b.b); this.p.setXYZW(i, glow, seed, edible, flash); this.q.setX(i, pull);
  }
  flush(): void { this.a.needsUpdate = this.b.needsUpdate = this.p.needsUpdate = this.q.needsUpdate = this.instanceMatrix.needsUpdate = true; }
  free(): void { this.geometry.dispose(); super.dispose(); }
}

export const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const;

/** Leuchtflecken, instanziert: iC Farbe+Stärke; immer zur Kamera */
export class Glows extends THREE.InstancedMesh {
  c: THREE.InstancedBufferAttribute; n = 0;
  constructor(readonly cap: number) {
    super(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      ...additive,
      vertexShader: `attribute vec4 iC; varying vec2 vU; varying vec4 vC; void main(){ vU=position.xy; vC=iC; gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 vU; varying vec4 vC; void main(){ float d=length(vU); float g=exp(-d*d*4.2)*smoothstep(1.,.55,d); gl_FragColor=vec4(vC.rgb*g*vC.a,1.); }`,
    }), cap);
    this.c = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    this.geometry.setAttribute('iC', this.c); this.frustumCulled = false; this.count = 0;
  }
  begin(): void { this.n = 0; }
  put(x: number, y: number, z: number, r: number, c: THREE.Color, s: number): void {
    if (this.n >= this.cap) return;
    const m = this.instanceMatrix.array as Float32Array, o = this.n * 16;
    m.fill(0, o, o + 16); m[o] = r; m[o + 5] = r; m[o + 10] = 1; m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1;
    this.c.setXYZW(this.n++, c.r, c.g, c.b, s);
  }
  end(): void { this.count = this.n; this.instanceMatrix.needsUpdate = true; this.c.needsUpdate = true; }
}
