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
};
export const col = (c: string): THREE.Color => new THREE.Color(c);

const PAT: Record<Pat, string> = {
  glatt: `t = .5+.5*p.y;`,
  wirbel: `float w=n3(p*2.2+vec3(0,uT*.25,s*9.)); t = .5+.5*sin(p.y*5.+w*7.+s*6.);`,
  band: `float w=n3(p*2.+s*9.); t = smoothstep(.3,.7,.5+.5*sin(p.y*8.+w*2.6+s*6.));`,
  fleck: `float w=n3(p*3.4+s*9.); t = smoothstep(.42,.56,w);`,
  riss: `vec3 v=vor(p*1.9+s*5.); t = 1.-smoothstep(.02,.11,v.y); glow += t*(.7+.3*sin(uT*2.+s*20.));`,
  krater: `vec3 v=vor(p*2.1+s*5.); t = .75-.55*smoothstep(.34,.24,v.x)+.35*smoothstep(.06,.0,abs(v.x-.34));`,
  facette: `t = clamp(.5+.5*dot(n,normalize(vec3(.4,.8,.3)))+.25*sin(p.x*5.+s*6.),0.,1.);`,
  land: `float w=f3(p*1.7+s*9.); t = smoothstep(.47,.5,w); t*= .75+.25*n3(p*6.);`,
  plasma: `float w=n3(p*3.+vec3(uT*.4,-uT*.3,s*9.)); w=n3(p*2.+w*2.4+uT*.2); t = smoothstep(.25,.75,w); glow += .35+.4*t;`,
  punkte: `vec3 v=vor(p*2.8+s*5.); t = smoothstep(.42,.12,v.x); glow += t*.5;`,
};

/**
 * Anime-Oberfläche für Dinge, instanziert.
 * iA/iB Farben, iP: x=Glühen, y=Zufall, z=essbar, w=Blitz
 */
const toons = new Map<Pat, THREE.ShaderMaterial>();
/** ein Material je Muster für immer: kein Nachübersetzen beim Stufenwechsel */
export function toonMaterial(pat: Pat): THREE.ShaderMaterial { let m = toons.get(pat); if (!m) toons.set(pat, m = makeToon(pat)); return m; }
export const allToon = (): THREE.ShaderMaterial[] => (Object.keys(PAT) as Pat[]).map(toonMaterial);
function makeToon(pat: Pat): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: /* glsl */ `
      attribute vec3 iA; attribute vec3 iB; attribute vec4 iP;
      varying vec3 vP,vN,vW,vA,vB; varying vec4 vI;
      void main(){ vP=position; vA=iA; vB=iB; vI=iP;
        mat4 m=modelMatrix*instanceMatrix; vec4 w=m*vec4(position,1.); vW=w.xyz;
        vN=normalize(mat3(m)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `
      uniform float uT,uCorePow; uniform vec3 uCore,uCoreCol,uRim,uDeep;
      varying vec3 vP,vN,vW,vA,vB; varying vec4 vI; ${NOISE}
      void main(){ vec3 p=vP,n=normalize(vN); float s=vI.y, t=.5, glow=0.;
        ${PAT[pat]}
        vec3 L=normalize(vec3(-.45,.65,.62)); float d=dot(n,L);
        float band=smoothstep(-.25,.35,d)*.62+smoothstep(.45,.62,d)*.38;
        vec3 base=mix(vB,vA,t);
        vec3 c=mix(base*.42+uDeep*.35, base*1.06, band);
        vec3 V=normalize(cameraPosition-vW); float fr=pow(1.-max(dot(n,V),0.),2.4);
        // Licht des Kerns
        vec3 tc=uCore-vW; float dc=length(tc); float lc=max(dot(n,tc/dc),0.)*uCorePow/(1.+dc*dc*.16);
        c+=uCoreCol*lc*(.35+.4*base);
        c=mix(c, base*1.35+.06, clamp(vI.x*.55+glow*.8,0.,.9));
        c+=mix(uRim*.35, vA*1.15+uRim*.25, vI.z)*fr*(.45+.75*vI.z);
        c+=smoothstep(.965,.99,dot(reflect(-L,n),V))*.55;
        c=mix(c,c*.72+uDeep*.18,1.-vI.z);
        c=mix(c,vec3(1.),vI.w);
        gl_FragColor=vec4(c,1.); }`,
  });
}

/** Kleine Hülle, die Farben und Werte je Instanz verwaltet */
export class ToonMesh extends THREE.InstancedMesh {
  a: THREE.InstancedBufferAttribute; b: THREE.InstancedBufferAttribute; p: THREE.InstancedBufferAttribute;
  constructor(geo: THREE.BufferGeometry, pat: Pat, readonly cap: number) {
    super(geo.clone(), toonMaterial(pat), cap);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    this.b = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    this.p = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    this.geometry.setAttribute('iA', this.a); this.geometry.setAttribute('iB', this.b); this.geometry.setAttribute('iP', this.p);
    this.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.frustumCulled = false; this.count = 0;
  }
  look(i: number, a: THREE.Color, b: THREE.Color, glow: number, seed: number, edible: number, flash = 0): void {
    this.a.setXYZ(i, a.r, a.g, a.b); this.b.setXYZ(i, b.r, b.g, b.b); this.p.setXYZW(i, glow, seed, edible, flash);
  }
  flush(): void { this.a.needsUpdate = this.b.needsUpdate = this.p.needsUpdate = this.instanceMatrix.needsUpdate = true; }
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
