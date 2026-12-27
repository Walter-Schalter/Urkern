import * as THREE from 'three';
import { stage } from '../core/data/stages';
import { NOISE } from './glsl';
import { additive, col, ToonMesh, U } from './mat';
import { at, ico, itemGeo, lump, merge, vnoise } from './geo';

const V3 = THREE.Vector3;
type Body = 'stein' | 'kiesel' | 'mond' | 'planet' | 'gas' | 'stern' | 'glut';

const SURF: Record<Body, string> = {
  stein: `vec3 v=vor(p*2.3); vec3 v2=vor(p*5.+3.); float cr=smoothstep(.36,.2,v.x)*.6+smoothstep(.3,.18,v2.x)*.35; float ri=smoothstep(.07,.0,abs(v.x-.37)); base=mix(cA,cB,clamp(cr+.35*f3(p*3.),0.,1.)); base=mix(base,cA*1.25,ri*.6); float cx=smoothstep(.62,.68,f3(p*1.6+9.)); em=cC*cx*.0;`,
  kiesel: `float w=n3(p*1.7); float b=sin((p.y*1.2+p.x*.4)*7.+w*4.); base=mix(cB,cA,smoothstep(-.35,.35,b)); base=mix(base,cC,smoothstep(.86,.93,b)*.85); base*=.92+.16*n3(p*9.);`,
  mond: `vec3 v=vor(p*2.1+1.); vec3 v2=vor(p*4.7); vec3 v3=vor(p*10.); float m=smoothstep(.45,.62,f3(p*1.3+4.)); base=mix(cA,cB,m*.75); float c1=smoothstep(.33,.27,v.x),c2=smoothstep(.29,.23,v2.x),c3=smoothstep(.26,.2,v3.x); base=mix(base,cB*.72,c1*.6+c2*.42*(1.-c1)+c3*.2); base+=vec3(.16)*(smoothstep(.05,.0,abs(v.x-.33))+.6*smoothstep(.05,.0,abs(v2.x-.29)));`,
  planet: `float h=f3(p*1.6+2.); float l=smoothstep(.485,.5,h); vec3 sea=mix(cB*.6,cB*1.25,smoothstep(.25,.49,h)); vec3 land=mix(cC*.95,cA,smoothstep(.5,.53,h)); land=mix(land,cA*.55+.05,smoothstep(.56,.7,h)); float ice=smoothstep(.76,.84,abs(p.y)+.12*n3(p*5.)); base=mix(mix(sea,land,l),vec3(.94,.98,1.),ice); spec=(1.-l)*.8; float cl=smoothstep(.5,.66,f3(p*vec3(2.,3.4,2.)+vec3(uT*.03,0.,uT*.02))); base=mix(base,vec3(1.),cl*.82); night=l*(1.-cl)*step(.62,n3(p*16.));`,
  gas: `float w=f3(p*vec3(1.4,2.5,1.4)+vec3(uT*.05,0.,0.)); float y=p.y*5.5+w*1.6; float b=.5+.5*sin(y*1.7); base=mix(cB,cA,smoothstep(.15,.85,b)); base=mix(base,cC,smoothstep(.75,1.,.5+.5*sin(y*3.1+1.))*.6); vec2 q=vec2((p.x+.28)*1.1,(p.y+.32)*2.); float r=length(q); if(p.z>0.) base=mix(base,mix(cB*.7,cC,.5+.5*sin(r*22.-uT)),smoothstep(.34,.24,r));`,
  stern: `float w=f3(p*2.+vec3(0.,uT*.12,uT*.07)); w=f3(p*2.6+w*2.4-uT*.06); base=mix(cB,cA,smoothstep(.3,.62,w)); base=mix(base,vec3(1.),smoothstep(.58,.75,w)); base=mix(base,cB*.55,smoothstep(.34,.26,w)*.7); selfl=1.;`,
  glut: `vec3 v=vor(p*2.+.2*f3(p*3.)); float cr=smoothstep(.13,.0,v.y); base=mix(cA*.6,cA*1.15,f3(p*4.)); float pu=.75+.25*sin(uT*2.2+v.z*20.); em=mix(cB,cC,cr*cr)*cr*1.6*pu;`,
};

/** Einschläge: verkohlter Krater, der in der Farbe des Dings nachglüht, und bei Großem eine Welle um den Kern. Weiß nur für einen Wimpernschlag. */
export const HITS = `uniform vec4 uHit[5]; uniform vec4 uHitC[5];
  vec3 hits(vec3 b, vec3 wn){ for(int i=0;i<5;i++){ float a=uT-uHit[i].w; if(a<0.||a>1.6) continue; float k=uHitC[i].w; float g=acos(clamp(dot(wn,uHit[i].xyz),-1.,1.)); vec3 c=uHitC[i].rgb; float R=.1+.3*k; float j=R*(.82+.36*n3(wn*9.+float(i)*7.));
    float in_=smoothstep(j,j*.55,g),cool=exp(-a*2.6); vec3 glut=mix(c*1.15,vec3(1.25,.42,.1),.45);
    b=mix(b,b*.28,smoothstep(j*1.25,j*.8,g)*smoothstep(1.6,.6,a)*min(1.,k*1.6)); b+=glut*in_*cool*(.35+.9*k)*(.6+.8*n3(wn*16.-a)); b+=mix(c,glut,.4)*smoothstep(j*.28,.0,abs(g-j))*cool*(.3+.8*k);
    b+=vec3(1.1,1.05,.95)*exp(-g*g*(26./(.2+k)))*exp(-a*26.)*(.5+k); b+=c*smoothstep(.13*k,.0,abs(g-a*2.6))*exp(-a*3.2)*step(.55,k)*.8; } return b; }`;
export const DENT = `uniform vec4 uHit[5]; uniform vec4 uHitC[5]; uniform float uT;
  float dent(vec3 wn){ float o=0.; for(int i=0;i<5;i++){ float a=uT-uHit[i].w; if(a<0.||a>1.) continue; float g=acos(clamp(dot(wn,uHit[i].xyz),-1.,1.)); o-=uHitC[i].w*.17*exp(-g*g*6.)*exp(-a*5.5)*cos(a*24.); } return o; }`;

/** Hochwertige Oberfläche für den Kern */
export function bodyMaterial(kind: Body, a: string, b: string, c: string, atm = 0.6): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, cA: { value: col(a) }, cB: { value: col(b) }, cC: { value: col(c) }, atm: { value: atm }, hit: { value: 0 } },
    vertexShader: `varying vec3 vP,vN,vW,vC; ${DENT} void main(){ vP=position; vC=modelMatrix[3].xyz; vec4 w=modelMatrix*vec4(position,1.); w.xyz+=normalize(w.xyz-vC+1e-5)*dent(normalize(w.xyz-vC+1e-5))*length(modelMatrix[0].xyz); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uT,atm,hit; uniform vec3 cA,cB,cC,uRim,uDeep; varying vec3 vP,vN,vW,vC; ${NOISE} ${HITS}
      void main(){ vec3 p=vP,n=normalize(vN),base=cA,em=vec3(0.); float spec=.25,night=0.,selfl=0.;
      ${SURF[kind]}
      vec3 L=normalize(vec3(-.5,.62,.6)),V=normalize(cameraPosition-vW); float d=dot(n,L);
      float band=smoothstep(-.3,.25,d)*.6+smoothstep(.35,.62,d)*.4; float fr=pow(1.-clamp(dot(n,V),0.,1.),2.2);
      vec3 c=mix(base*.3+uDeep*.6,base*1.08,mix(band,1.,selfl)); c+=smoothstep(.93,.98,dot(reflect(-L,n),V))*spec; c+=em; c+=cC*night*(1.-band)*.8;
      c+=mix(cC,uRim,.4)*fr*atm*(1.+selfl*.5); c=hits(c,normalize(vW-vC)); gl_FragColor=vec4(c,1.); }`,
  });
}

const TER = `#define SEA .485
  #define SUN normalize(vec3(-.5,.62,.6))
  float ter(vec3 p){ float b=f3(p*1.35+2.); float r=1.-abs(2.*n3(p*3.1+5.)-1.); return b+.15*(r*r-.35)*smoothstep(.46,.58,b); }
  float cld(vec3 p){ vec3 q=p*vec3(1.7,3.,1.7)+1.1*vec3(n3(p*2.1+uT*.02),n3(p*2.4+9.),n3(p*1.9+4.)); return smoothstep(.5,.72,f3(q+vec3(uT*.02,3.,0.))); }`;

const ringMat = (a: string, b: string): THREE.ShaderMaterial => new THREE.ShaderMaterial({
  transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { ...U, a: { value: col(a) }, b: { value: col(b) } },
  vertexShader: `varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform float uT; uniform vec3 a,b; varying vec3 p; ${NOISE} void main(){ float r=length(p.xy); float an=atan(p.y,p.x); float s=n2(vec2(r*22.,1.))*.6+n2(vec2(r*60.,an*2.+uT*.2))*.4; float e=smoothstep(1.32,1.4,r)*smoothstep(2.15,2.,r); float gap=smoothstep(.0,.03,abs(r-1.78)); gl_FragColor=vec4(mix(b,a,s)*1.1,e*gap*(.35+.6*s)); }`,
});
const corona = (a: string, b: string): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    ...additive, uniforms: { ...U, a: { value: col(a) }, b: { value: col(b) }, k: { value: 1 } },
    vertexShader: `varying vec2 u; void main(){ u=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uT,k; uniform vec3 a,b; varying vec2 u; ${NOISE} void main(){ float d=length(u)*2.6; float an=atan(u.y,u.x); float f=n2(vec2(cos(an),sin(an))*3.+vec2(uT*.25,d*.7-uT*.4))*.6+n2(vec2(cos(an),sin(an))*8.-vec2(uT*.3,d))*.4; float g=exp(-(d-1.)*(2.4-1.6*f))*smoothstep(2.6,1.3,d); gl_FragColor=vec4(mix(b,a,g)*clamp(g,0.,1.)*k*.8,1.); }`,
  }));
  m.scale.setScalar(2.6); m.renderOrder = -5; return m;
};
const line = (r: number, c: string, w = 0.012): THREE.Mesh => new THREE.Mesh(new THREE.TorusGeometry(r, w, 5, 72), new THREE.MeshBasicMaterial({ color: col(c), transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false }));

/** Punktwolke für Haufen, Nebel, Galaxien */
function points(n: number, f: (i: number, v: THREE.Vector3, c: THREE.Color) => number, spin = 0): THREE.Points {
  const p = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n);
  const v = new V3(), k = new THREE.Color();
  for (let i = 0; i < n; i++) { s[i] = f(i, v, k); p.set([v.x, v.y, v.z], i * 3); c.set([k.r, k.g, k.b], i * 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('c', new THREE.BufferAttribute(c, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    ...additive, uniforms: { ...U, px: PX, spin: { value: spin } },
    vertexShader: `attribute vec3 c; attribute float s; uniform float uT,px,spin; varying vec3 v; void main(){ vec3 p=position; float r=length(p.xy)+.15; float a=uT*spin/r; p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy; v=c*(.75+.25*sin(uT*2.+position.x*40.)); vec4 m=modelViewMatrix*vec4(p,1.); float sc=length(modelMatrix[0].xyz); gl_PointSize=max(1.,s*sc*px/-m.z); gl_Position=projectionMatrix*m; }`,
    fragmentShader: `varying vec3 v; void main(){ float d=length(gl_PointCoord*2.-1.); float g=exp(-d*d*3.8)*smoothstep(1.,.7,d); gl_FragColor=vec4(mix(v,vec3(1.),g*g*.5)*g,1.); }`,
  }));
  m.frustumCulled = false; return m;
}
export const PX = { value: 1000 };

type Up = (t: number, dt: number, energy: number) => void;

/** Sichtbarer Kern einer Stufe. Radius der Form etwa 1. */
export class CoreView extends THREE.Group {
  private ups: Up[] = [];
  readonly shape = new THREE.Group();
  hit = 0;
  get dimGlow(): number { return stage(this.n).core === 'staub' ? 0.45 : 1; }
  constructor(readonly n: number) {
    super(); this.add(this.shape);
    const s = stage(n);
    const A = s.coreA, B = s.coreB, C = s.coreC;
    (this as unknown as Record<string, (a: string, b: string, c: string) => void>)['b_' + s.core]!(A, B, C);
  }
  update(t: number, dt: number, energy: number): void { this.hit = Math.max(0, this.hit - dt * 4.5); for (const u of this.ups) u(t, dt, energy); }
  private body(geo: THREE.BufferGeometry, kind: Body, a: string, b: string, c: string, atm = 0.6, spin = 0.25): THREE.Mesh {
    const m = new THREE.Mesh(geo, bodyMaterial(kind, a, b, c, atm)); this.shape.add(m);
    this.ups.push((_t, dt, e) => { m.rotation.y += dt * (spin + e * 0.5); (m.material as THREE.ShaderMaterial).uniforms.hit!.value = this.hit; });
    return m;
  }
  private balls(list: { v: THREE.Vector3; r: number; a: string; b: string }[], glow = 0.35): ToonMesh {
    const m = new ToonMesh(itemGeo('ball'), 'wirbel', list.length); m.count = list.length;
    const o = new THREE.Object3D();
    const put = (t: number, e: number): void => {
      list.forEach((q, i) => { o.position.copy(q.v).multiplyScalar(1 + 0.05 * Math.sin(t * 3 + i * 1.7) + e * 0.05 * Math.sin(t * 19 + i * 2.3)); o.scale.setScalar(q.r); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.look(i, col(q.a), col(q.b), glow, i * 0.13, 1, this.hit * 0.16); });
      m.flush();
    };
    put(0, 0); this.shape.add(m); this.ups.push((t, _d, e) => put(t, e)); return m;
  }
  /** kleine leuchtende Trabanten auf Bahnen */
  private orbiters(n: number, f: (i: number) => { r: number; tilt: number; turn: number; sp: number; size: number; a: string; b: string }, lines: string | null): void {
    const m = new ToonMesh(itemGeo('ball'), 'glatt', n); m.count = n;
    const os = Array.from({ length: n }, (_, i) => { const d = f(i); const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(d.tilt, 0, d.turn, 'ZXY')); if (lines) { const l = line(d.r, lines); l.quaternion.copy(q); this.shape.add(l); } return { ...d, q }; });
    const o = new THREE.Object3D();
    const up: Up = (t) => { os.forEach((d, i) => { const a = t * d.sp + i * 2.1; o.position.set(Math.cos(a) * d.r, Math.sin(a) * d.r, 0).applyQuaternion(d.q); o.scale.setScalar(d.size); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.look(i, col(d.a), col(d.b), 0.8, i * 0.2, 1); }); m.flush(); };
    up(0, 0, 0); this.shape.add(m); this.ups.push(up);
  }

  b_atom(A: string, B: string, C: string): void {
    const dirs = [[0, 0, 0.5], [0.42, 0.24, 0.1], [-0.4, 0.28, 0.12], [0.02, -0.46, 0.15], [0.3, -0.18, -0.3], [-0.32, -0.16, -0.25], [0, 0.4, -0.25], [0.05, 0.1, -0.5]];
    this.balls(dirs.map(([x, y, z], i) => ({ v: new V3(x, y, z).multiplyScalar(0.92), r: 0.38, a: i % 2 ? A : B, b: i % 2 ? '#8a1fa8' : '#1c4fd8' })), 0.45);
    this.orbiters(3, (i) => ({ r: 1.22, tilt: 1.22, turn: i * 1.047 + 0.3, sp: 2.6 + i * 0.35, size: 0.11, a: '#ffffff', b: C }), B);
  }
  b_molekuel(A: string, B: string, C: string): void {
    const P = [new V3(0, 0, 0), new V3(0.72, 0.38, 0.1), new V3(-0.7, 0.42, -0.1), new V3(0.06, -0.82, 0.12), new V3(0.95, -0.28, -0.2), new V3(-0.85, -0.35, 0.15)];
    this.balls([{ v: P[0]!, r: 0.56, a: A, b: '#c02a6a' }, { v: P[1]!, r: 0.36, a: B, b: '#4a1fc0' }, { v: P[2]!, r: 0.4, a: C, b: '#1a7fae' }, { v: P[3]!, r: 0.34, a: B, b: '#4a1fc0' }, { v: P[4]!, r: 0.2, a: '#fff', b: A }, { v: P[5]!, r: 0.22, a: '#fff', b: C }], 0.4);
    const link = (a: number, b: number): THREE.BufferGeometry => { const d = P[b]!.clone().sub(P[a]!); const g = new THREE.CylinderGeometry(0.11, 0.11, d.length(), 10); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize())); const m = P[a]!.clone().add(P[b]!).multiplyScalar(0.5); return g.translate(m.x, m.y, m.z); };
    const m = new ToonMesh(merge([link(0, 1), link(0, 2), link(0, 3), link(1, 4), link(2, 5)]), 'glatt', 1); m.count = 1; m.setMatrixAt(0, new THREE.Matrix4()); m.look(0, col('#fff0ff'), col(B), 0.7, 0, 1); m.flush(); this.shape.add(m);
    this.ups.push((t) => { this.shape.rotation.z = Math.sin(t * 0.5) * 0.3; this.shape.rotation.y = Math.sin(t * 0.37) * 0.45; });
  }
  b_staub(A: string, B: string, C: string): void {
    const m = new ToonMesh(merge([itemGeo('crystal').clone().scale(1.05, 1.05, 1.05), itemGeo('crystal').clone().rotateX(1.9).rotateY(0.8).scale(0.95, 0.95, 0.95), at(ico(2), 0, 0, 0, 0.5)]), 'facette', 1); m.count = 1; m.setMatrixAt(0, new THREE.Matrix4());
    this.shape.add(m); this.ups.push((t, dt, e) => { m.rotation.y += dt * (0.5 + e); m.rotation.x = Math.sin(t * 0.4) * 0.3; m.look(0, col(A), col(B), 0.35 + 0.15 * Math.sin(t * 3), 0.3, 1, this.hit * 0.16); m.flush(); });
    this.shape.add(points(60, (i, v, c) => { v.setFromSphericalCoords(1.15 + 0.35 * ((i * 0.37) % 1), i * 2.4, i * 1.1); c.set(i % 3 ? A : C); return 0.09 + 0.08 * ((i * 0.61) % 1); }, 0.35));
  }
  b_kiesel(A: string, B: string, C: string): void {
    const z = vnoise(4); this.body(lump(12, (v) => 0.98 + 0.1 * z(v.x * 1.3, v.y * 1.3, v.z * 1.3)).scale(1.1, 0.88, 0.92), 'kiesel', A, B, C, 0.55, 0.35);
    this.orbiters(5, (i) => ({ r: 1.3 + i * 0.07, tilt: 1.25, turn: 0.35, sp: 0.8 + i * 0.13, size: 0.05 + 0.02 * (i % 3), a: C, b: A }), null);
  }
  b_meteorit(A: string, B: string, C: string): void {
    const z = vnoise(9); this.body(lump(14, (v) => 0.94 + 0.13 * z(v.x * 1.8, v.y * 1.8, v.z * 1.8) + 0.05 * z(v.x * 5, v.y * 5, v.z * 5)), 'glut', A, B, C, 0.75, 0.4);
    const c = corona(C, B); c.scale.setScalar(2.2); (c.material as THREE.ShaderMaterial).uniforms.k!.value = 0.6; this.add(c);
  }
  b_asteroid(A: string, B: string, C: string): void {
    const z = vnoise(21); this.body(lump(16, (v) => 0.92 + 0.16 * z(v.x * 1.5, v.y * 1.5, v.z * 1.5) + 0.07 * z(v.x * 3.7, v.y * 3.7, v.z * 3.7)).scale(1.1, 0.95, 1), 'stein', A, B, C, 0.45, 0.2);
    const spots = [[0.72, 0.5, 0.45], [-0.62, 0.55, 0.5], [0.2, -0.78, 0.5], [-0.75, -0.4, 0.4], [0.5, -0.3, -0.75], [-0.3, 0.6, -0.65]];
    const m = new ToonMesh(itemGeo('crystal'), 'facette', spots.length); m.count = spots.length; const o = new THREE.Object3D();
    spots.forEach(([x, y, zz], i) => { o.position.set(x!, y!, zz!); o.quaternion.setFromUnitVectors(new V3(0, 1, 0), o.position.clone().normalize()); o.scale.setScalar(0.24 + 0.05 * (i % 3)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.look(i, col(C), col('#1a8fb0'), 0.75, i * 0.2, 1); }); m.flush();
    this.shape.add(m); this.ups.push((_t, dt, e) => { m.rotation.y += dt * (0.2 + e * 0.5); });
  }
  b_mond(A: string, B: string, C: string): void {
    const z = vnoise(3); this.body(lump(16, (v) => 0.985 + 0.03 * z(v.x * 3, v.y * 3, v.z * 3)), 'mond', A, B, C, 0.7, 0.12);
    this.orbiters(9, (i) => ({ r: 1.34 + (i % 3) * 0.1, tilt: 1.3, turn: -0.3, sp: 0.5 + (i % 4) * 0.06, size: 0.035 + 0.02 * (i % 3), a: '#ffffff', b: B }), null);
  }
  b_planet(A: string, B: string, C: string): void {
    const u = { ...U, cA: { value: col(A) }, cB: { value: col(B) }, cC: { value: col(C) } };
    const body = new THREE.Group(); this.shape.add(body);
    const land = new THREE.Mesh(new THREE.SphereGeometry(0.97, 144, 96), new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: `varying vec3 vP,vN,vW,vC,vL; varying mat3 vMat; ${DENT} ${NOISE} ${TER} void main(){ vec3 q=normalize(position); vP=q; vC=modelMatrix[3].xyz; float e=max(0.,ter(q)-SEA);
        vec4 w=modelMatrix*vec4(position*(1.+e*.55),1.); vec3 o=normalize(w.xyz-vC); w.xyz+=o*dent(o)*length(modelMatrix[0].xyz); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vMat=mat3(normalize(modelMatrix[0].xyz),normalize(modelMatrix[1].xyz),normalize(modelMatrix[2].xyz)); vL=normalize(transpose(vMat)*SUN); gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float uT; uniform vec3 cA,cB,cC,uRim,uDeep; varying vec3 vP,vN,vW,vC,vL; varying mat3 vMat; ${NOISE} ${TER} ${HITS}
        // Höhe für das Relief: Berge, Hügel, Wellen
        float hoch(vec3 q){ float h=ter(q); float l=smoothstep(SEA-.003,SEA+.004,h); return mix(.0035*n3(q*15.+uT*.3),(h-SEA)*1.15+.035*n3(q*17.)+.013*n3(q*38.),l); }
        void main(){ vec3 p=normalize(vP),n0=normalize(vN),V=normalize(cameraPosition-vW);
          float fine=f3(p*9.+3.)-.47, h=ter(p)+.05*fine, l=smoothstep(SEA-.003,SEA+.004,h), e=max(0.,h-SEA), lat=abs(p.y)+.16*(n3(p*4.)-.5);
          // Meer: tief, Schelf, Brandung
          vec3 sea=mix(cB*vec3(.12,.3,.5),cB*1.05,smoothstep(.3,.44,h)); sea=mix(sea,vec3(.12,.86,.86),smoothstep(.425,SEA,h)*.85);
          float foam=smoothstep(.55,1.,sin((SEA-h)*230.-uT*1.6+n3(p*20.)*2.))*smoothstep(.028,.0,SEA-h)*(1.-l); sea+=foam*.55;
          // Land: Strand, Wiese, Wald, Savanne, Fels, Schnee
          float hum=n3(p*2.3+11.); vec3 gr=mix(cA*1.02,vec3(.95,.8,.36),smoothstep(.5,.72,hum)*smoothstep(.62,.3,lat)); gr=mix(gr,cA*vec3(.28,.55,.55),smoothstep(.5,.6,n3(p*7.+2.)+.3*fine)*smoothstep(.62,.45,hum));
          vec3 la=mix(vec3(1.,.9,.64),gr,smoothstep(.004,.014,e)); la=mix(la,mix(vec3(.52,.4,.42),vec3(.78,.62,.52),.5+fine*2.),smoothstep(.095,.135,e+.12*fine)); la=mix(la,vec3(.97,.99,1.),smoothstep(.155,.18,e+.1*fine));
          vec3 b=mix(sea,la,l); float ice=smoothstep(.8,.85,lat+.1*fine); b=mix(b,mix(vec3(.72,.9,1.),vec3(1.),smoothstep(-.2,.3,fine)),ice);
          // Relief
          vec3 t1=normalize(cross(p,vec3(.13,1.,.27))),t2=cross(p,t1); float H=hoch(p); vec3 g=(hoch(normalize(p+t1*.012))-H)*t1+(hoch(normalize(p+t2*.012))-H)*t2; vec3 n=normalize(n0-vMat*g*62.);
          float d0=dot(n0,SUN),d=dot(n,SUN),nv=clamp(dot(n0,V),0.,1.); float day=smoothstep(-.22,.3,d0); float band=smoothstep(-.2,.55,d)*.7+smoothstep(.35,.8,d)*.3;
          float sh=cld(normalize(p+vL*.045)); band*=1.-.55*sh;
          vec3 c=b*(uRim*.2+.2)+uDeep*.25; c+=b*band*day*vec3(1.2,1.16,1.08); c+=b*vec3(.9,.32,.08)*exp(-d0*d0*30.)*.55;
          vec3 HV=normalize(SUN+V); float gli=pow(max(dot(n,HV),0.),110.)*1.3+pow(max(dot(n0,HV),0.),9.)*.22; c+=vec3(1.,.95,.85)*gli*(1.-l)*(1.-ice)*(1.-sh)*day;
          // Nachtseite: leuchtende Wälder
          float lum=smoothstep(.7,.82,n3(p*19.))*smoothstep(.5,.6,n3(p*5.+2.))*l*(1.-ice)*step(e,.1); c+=mix(uRim,cA,.4)*lum*(1.-day)*1.5;
          // Luft wird zum Rand hin dichter
          float fr=pow(1.-nv,2.1); c=mix(c,mix(uRim*vec3(.55,.85,1.25),vec3(.75,.95,1.1),day*.5)*(.16+.5*day),clamp(fr*.9,0.,.85));
          c=hits(c,normalize(vW-vC)); gl_FragColor=vec4(c,1.); }`,
    }));
    const wolken = new THREE.Mesh(new THREE.SphereGeometry(1.035, 72, 48), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: u,
      vertexShader: `varying vec3 vP,vN,vW,vC; ${DENT} void main(){ vP=normalize(position); vC=modelMatrix[3].xyz; vec4 w=modelMatrix*vec4(position,1.); vec3 o=normalize(w.xyz-vC); w.xyz+=o*dent(o)*length(modelMatrix[0].xyz); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float uT; uniform vec3 uRim,uDeep; varying vec3 vP,vN,vW,vC; ${NOISE} ${TER} void main(){ vec3 p=normalize(vP),n=normalize(vN),V=normalize(cameraPosition-vW); float a=cld(p); float t=cld(normalize(p+SUN*.03)); float d=dot(n,SUN)+(a-t)*.6; float day=smoothstep(-.25,.35,d);
        vec3 c=mix(uRim*.28+uDeep*.6,vec3(1.02,1.,.98),day); c+=vec3(.9,.4,.2)*exp(-d*d*26.)*.35; gl_FragColor=vec4(c,a*.93*smoothstep(.0,.35,dot(n,V))); }`,
    }));
    wolken.renderOrder = 1; body.add(land, wolken); body.rotation.z = 0.36;
    // Lufthülle: weicher Schein, auf der Sonnenseite heller
    const luft = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.ShaderMaterial({ ...additive, uniforms: u,
      vertexShader: `varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform vec3 uRim; varying vec2 v; void main(){ float d=length(v); float g=exp(-max(d-.98,0.)*7.5)*smoothstep(1.8,1.2,d); float s=smoothstep(-1.1,1.,dot(v/d,normalize(vec2(-.5,.7)))); gl_FragColor=vec4(mix(vec3(.12,.45,1.),uRim,.45)*g*(.12+.42*s),1.); }` }));
    luft.position.z = -0.3; luft.renderOrder = -4; this.add(luft);
    this.ups.push((_t, dt, e) => { land.rotation.y += dt * (0.13 + e * 0.35); wolken.rotation.y += dt * (0.17 + e * 0.42); });
    // Zwei Monde mit richtiger Oberfläche
    const m = new ToonMesh(itemGeo('krater'), 'mond', 2); m.count = 2; this.shape.add(m); const o = new THREE.Object3D(), tilt = [new THREE.Quaternion().setFromEuler(new THREE.Euler(1.18, 0, 0.42, 'ZXY')), new THREE.Quaternion().setFromEuler(new THREE.Euler(1.32, 0, -0.5, 'ZXY'))];
    this.ups.push((t) => { for (let i = 0; i < 2; i++) { const a = t * (i ? -0.95 : 0.6) + i * 2.4, r = i ? 1.5 : 1.78; o.position.set(Math.cos(a) * r, Math.sin(a) * r, 0).applyQuaternion(tilt[i]!); o.rotation.set(0.3, t * 0.4, 0); o.scale.setScalar(i ? 0.085 : 0.17); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.look(i, col(i ? '#ffd9b0' : '#f4ecff'), col(i ? '#8a5a4a' : '#7d76a8'), 0, 0.2 + i * 0.5, 1); } m.flush(); });
  }
  b_riese(A: string, B: string, C: string): void {
    this.body(ico(18), 'gas', A, B, C, 0.75, 0.2);
    const r = new THREE.Mesh(new THREE.RingGeometry(1.3, 2.2, 96, 1), ringMat(C, B)); r.rotation.set(-1.22, 0.22, 0); this.add(r);
    this.orbiters(2, (i) => ({ r: 1.55 + i * 0.35, tilt: 1.25, turn: 0.2, sp: 0.6 - i * 0.2, size: 0.1 + 0.04 * i, a: '#d0f0ff', b: '#4a7ad0' }), null);
  }
  b_stern(A: string, B: string, C: string): void { this.body(ico(16), 'stern', A, B, C, 1.1, 0.1); this.add(corona(A, B)); }
  b_system(A: string, B: string, C: string): void {
    const m = this.body(ico(12), 'stern', A, B, '#ffffff', 1.1, 0.12); m.scale.setScalar(0.52);
    const k = corona(A, B); k.scale.setScalar(1.45); this.add(k);
    const cs: [string, string][] = [['#ffc07a', '#a8432a'], ['#8af0c0', '#1f6fd0'], [C, '#3a5ad0'], ['#ffd0f0', '#b03a9a'], ['#fff0c0', '#c07a3a']];
    this.orbiters(5, (i) => ({ r: 0.8 + i * 0.19, tilt: 1.12, turn: 0.25, sp: 1.5 / (1 + i * 0.6), size: 0.075 + 0.03 * ((i * 2) % 3), a: cs[i]![0], b: cs[i]![1] }), '#8aa8ff');
  }
  b_haufen(A: string, B: string, C: string): void {
    this.shape.add(points(260, (i, v, c) => { const r = 1.15 * Math.pow(((i * 0.618) % 1), 1.1); v.setFromSphericalCoords(r, Math.acos(1 - 2 * ((i * 0.377) % 1)), i * 2.4); c.set(i % 5 === 0 ? C : i % 3 ? B : A); return i % 17 === 0 ? 0.5 : 0.13 + 0.12 * ((i * 0.31) % 1); }, 0.12));
    this.balls(Array.from({ length: 7 }, (_, i) => ({ v: new V3().setFromSphericalCoords(i ? 0.55 : 0, i * 1.3, i * 2.4), r: i ? 0.11 + 0.03 * (i % 3) : 0.24, a: '#ffffff', b: i % 2 ? B : C })), 1);
    const k = corona('#ffffff', B); k.scale.setScalar(1.7); this.add(k);
  }
  b_nebel(A: string, B: string, C: string): void {
    const pal = [A, B, C];
    this.shape.add(points(46, (i, v, c) => { const a = i * 2.4, r = 0.95 * Math.sqrt(i / 46); v.set(Math.cos(a) * r, Math.sin(a) * r * 0.8, Math.sin(i * 1.7) * 0.3); c.set(pal[i % 3]!).multiplyScalar(0.3); return 1.5 - r * 0.6; }, 0.05));
    this.shape.add(points(150, (i, v, c) => { const a = i * 2.4, r = 1.25 * Math.sqrt(((i * 0.618) % 1)); v.set(Math.cos(a) * r, Math.sin(a) * r * 0.85, Math.sin(i) * 0.4); c.set(i % 4 ? '#ffffff' : C); return i % 13 === 0 ? 0.32 : 0.1; }, 0.08));
    this.balls([{ v: new V3(0, 0, 0.2), r: 0.2, a: '#fff', b: A }, { v: new V3(0.42, 0.26, 0.2), r: 0.12, a: '#fff', b: C }, { v: new V3(-0.4, -0.18, 0.2), r: 0.14, a: '#fff', b: B }], 1);
  }
  b_galaxie(A: string, B: string, C: string): void {
    const g = new THREE.Group(); g.rotation.x = -0.85; g.rotation.y = 0.2; this.shape.add(g);
    g.add(points(620, (i, v, c) => { const t = Math.pow((i * 0.618) % 1, 0.8), arm = i % 2; const th = arm * Math.PI + t * 5.2 + Math.sin(i * 7.3) * 0.32; const r = 0.12 + t * 1.45; v.set(Math.cos(th) * r, Math.sin(th) * r, Math.sin(i * 3.1) * 0.1 * (1 - t)); c.set(t < 0.25 ? A : i % 7 === 0 ? '#ff8ad0' : i % 3 ? B : C); return i % 23 === 0 ? 0.3 : 0.11 + 0.08 * ((i * 0.37) % 1); }, 0.22));
    g.add(points(24, (i, v, c) => { v.set(Math.cos(i * 2.4) * 0.03 * i, Math.sin(i * 2.4) * 0.03 * i, 0); c.set(A).multiplyScalar(0.35); return 1.1 - i * 0.025; }));
    this.balls([{ v: new V3(), r: 0.2, a: '#fff', b: A }], 1);
  }
  b_netz(A: string, B: string, C: string): void {
    const P = Array.from({ length: 9 }, (_, i) => new V3().setFromSphericalCoords(i ? 0.95 : 0, Math.acos(1 - 2 * ((i + 0.5) / 9)), i * 2.4));
    const pal = [A, B, C];
    this.shape.add(points(520, (i, v, c) => { const a = P[i % 9]!, b = P[(i * 4 + 1) % 9]!; const f = i % 3; if (f) { const th = i * 0.9, r = 0.24 * ((i * 0.618) % 1); v.set(a.x + Math.cos(th + r * 14) * r, a.y + Math.sin(th + r * 14) * r * 0.75, a.z); c.set(pal[i % 3]!); return 0.12; } const t = (i * 0.618) % 1; v.copy(a).lerp(b, t); c.set(B).multiplyScalar(0.7); return 0.09; }));
    this.balls(P.map((v, i) => ({ v, r: i ? 0.075 : 0.13, a: '#fff', b: pal[i % 3]! })), 1);
    this.ups.push((_t, dt) => { this.shape.rotation.y += dt * 0.18; });
  }
  b_multi(A: string, B: string, C: string): void {
    this.bubble(A, B, C);
    this.shape.add(points(420, (i, v, c) => { const k = i % 5, a0 = k * 1.257; const t = (i * 0.618) % 1, th = (i % 2) * Math.PI + t * 5; const r = 0.05 + t * 0.26; v.set(Math.cos(a0) * 0.5 * (k ? 1 : 0) + Math.cos(th) * r, Math.sin(a0) * 0.5 * (k ? 1 : 0) + Math.sin(th) * r * 0.6, Math.sin(k) * 0.2); c.set([A, B, C, '#ffd88a', '#8ac0ff'][k]!); return 0.1; }));
  }
  private bubble(A: string, B: string, C: string): void {
    const m = new THREE.Mesh(ico(10, 1.12), new THREE.ShaderMaterial({
      ...additive, uniforms: { ...U, a: { value: col(A) }, b: { value: col(B) }, c: { value: col(C) } },
      vertexShader: `varying vec3 n,w,p; void main(){ p=position; vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*q; }`,
      fragmentShader: `uniform float uT; uniform vec3 a,b,c; varying vec3 n,w,p; ${NOISE} void main(){ vec3 V=normalize(cameraPosition-w); float f=1.-max(dot(normalize(n),V),0.); float s=n3(p*2.+uT*.2); vec3 k=mix(b,c,smoothstep(.3,.7,s)); gl_FragColor=vec4(k*pow(f,2.6)*1.3+a*smoothstep(.93,.98,dot(reflect(-normalize(vec3(-.5,.6,.6)),normalize(n)),V))+k*.05,1.); }`,
    })); this.shape.add(m);
  }
  /** Endlos: aus zwei Bausteinen gemischt */
  b_endlos(A: string, B: string, C: string): void {
    const j = this.n; const outer = j % 4, inner = Math.floor(j / 4 + j) % 5;
    if (outer === 0) this.bubble(A, B, C);
    if (outer === 1) { const r = new THREE.Mesh(new THREE.RingGeometry(1.3, 2.2, 96, 1), ringMat(A, C)); r.rotation.set(-1.1, 0.3, 0); r.scale.setScalar(0.8); this.add(r); }
    if (outer === 2) this.orbiters(6, (i) => ({ r: 1.1 + (i % 3) * 0.13, tilt: 1.2, turn: i * 0.52, sp: 1 + i * 0.1, size: 0.1, a: '#fff', b: i % 2 ? A : C }), B);
    if (outer === 3) this.shape.add(points(300, (i, v, c) => { const t = i / 300, th = t * 38; v.set(Math.cos(th) * (0.6 + 0.7 * t), Math.sin(th) * (0.6 + 0.7 * t), Math.sin(t * 30) * 0.3); c.set(i % 2 ? A : C); return 0.11; }, 0.3));
    if (inner === 0) { this.body(ico(12), 'stern', A, B, C, 1, 0.2).scale.setScalar(0.6); }
    if (inner === 1) { this.body(ico(12), 'gas', A, B, C, 1, 0.3).scale.setScalar(0.7); }
    if (inner === 2) { const g = new ToonMesh(itemGeo('crystal'), 'facette', 1); g.count = 1; g.setMatrixAt(0, new THREE.Matrix4()); g.look(0, col(A), col(B), 0.7, 0.4, 1); g.flush(); this.shape.add(g); this.ups.push((_t, dt) => { g.rotation.y += dt * 0.6; g.rotation.x += dt * 0.2; }); }
    if (inner === 3) this.balls(Array.from({ length: 9 }, (_, i) => ({ v: new V3().setFromSphericalCoords(0.55, Math.acos(1 - 2 * ((i + 0.5) / 9)), i * 2.4), r: 0.26, a: [A, B, C][i % 3]!, b: B })), 0.7);
    if (inner === 4) { this.body(ico(12), 'planet', A, B, C, 1.2, 0.2).scale.setScalar(0.72); }
  }
  free(): void { this.traverse((o) => { if (o instanceof ToonMesh) o.free(); else if (o instanceof THREE.Mesh || o instanceof THREE.Points) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); }
}
