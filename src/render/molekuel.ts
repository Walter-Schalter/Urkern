import * as THREE from 'three';
import type { Molekuel } from '../core/data/stages';
import { Rng } from '../core/rng';
import { NOISE } from './glsl';
import { SONNE } from './himmel';
import { col, U } from './mat';
import { RAUSCH } from './rauschbild';

/**
 * Moleküle so, wie Forscher sie zeigen: jedes Atom eine Kugel in ihrer üblichen Farbe, die Kugeln durchdringen sich.
 * Jede Kugel ist nur eine Fläche zur Kamera mit gerechneter Tiefe, tausend Atome sind ein einziger Zeichenaufruf.
 */
const ELEMENT = { H: ['#cfcac2', 0.5], C: ['#45464a', 0.72], O: ['#94382e', 0.66], N: ['#435a88', 0.68], S: ['#b0984c', 0.86], P: ['#c0743a', 0.86], Na: ['#7c6a96', 0.6], Cl: ['#71926a', 0.95], Fe: ['#a8603c', 0.8], F: ['#9cb088', 0.62], p: ['#b0483c', 0.62], n: ['#7c8796', 0.62] } as const;
type El = keyof typeof ELEMENT;
type A = [El, number, number, number];
export interface Bauplan { n: number; pos: Float32Array; r: Float32Array; f: THREE.Color[] }
/** auf Radius etwa 1 bringen und um die Mitte legen */
export function plan(a: A[], gr = 1): Bauplan {
  const m = [0, 0, 0]; for (const x of a) { m[0]! += x[1]; m[1]! += x[2]; m[2]! += x[3]; } const c = m.map((x) => x / a.length); let R = 0; for (const x of a) R = Math.max(R, Math.hypot(x[1] - c[0]!, x[2] - c[1]!, x[3] - c[2]!) + ELEMENT[x[0]][1]);
  const k = gr / R; return { n: a.length, pos: new Float32Array(a.flatMap((x) => [(x[1] - c[0]!) * k, (x[2] - c[1]!) * k, (x[3] - c[2]!) * k])), r: new Float32Array(a.map((x) => ELEMENT[x[0]][1] * k)), f: a.map((x) => { const q = col(ELEMENT[x[0]][0]); return q.setRGB(q.r ** 2.2, q.g ** 2.2, q.b ** 2.2); }) };
}
const kreis = (n: number, r: number, ph = 0): [number, number][] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 6.28318 + ph) * r, Math.sin((i / n) * 6.28318 + ph) * r]);
const wasser = (x: number, y: number, z: number, w: number): A[] => [['O', x, y, z], ['H', x + Math.cos(w) * 0.78, y + Math.sin(w) * 0.78, z + 0.1], ['H', x + Math.cos(w + 1.83) * 0.78, y + Math.sin(w + 1.83) * 0.78, z - 0.1]];
const TETRA: [number, number, number][] = [[0.63, 0.63, 0.63], [-0.63, -0.63, 0.63], [-0.63, 0.63, -0.63], [0.63, -0.63, -0.63]];
const kette = (n: number, ende: El, biege: number): A[] => { const o: A[] = []; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.98, y = (i % 2 ? 0.34 : -0.34) + biege * x * x, s = i % 2 ? 1 : -1; o.push([i === n - 1 ? ende : 'C', x, y, 0]); if (i < n - 1) o.push(['H', x, y + s * 0.5, 0.6], ['H', x, y + s * 0.5, -0.6]); } o.push(['H', -(n + 0.4) / 2 * 0.98, 0.2, 0], ['H', (n + 0.4) / 2 * 0.98, 0.5 * biege, 0.2]); return o; };
const ring = (e: El[], dran: (El | null)[]): A[] => { const n = e.length, I = kreis(n, 0.62 / Math.sin(Math.PI / n) * 0.85), J = kreis(n, 0.62 / Math.sin(Math.PI / n) * 0.85 + 0.78); return e.flatMap((x, i): A[] => { const o: A[] = [[x, I[i]![0], I[i]![1], 0]]; if (dran[i]) o.push([dran[i]!, J[i]![0], J[i]![1], dran[i] === 'H' ? 0 : 0.25 * (i % 2 ? 1 : -1)]); return o; }); };
const gitter = (n: number): A[] => { const o: A[] = [], m = (n - 1) / 2; for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) if (x === 0 || y === 0 || z === 0 || x === n - 1 || y === n - 1 || z === n - 1) o.push([(x + y + z) % 2 ? 'Cl' : 'Na', (x - m) * 1.42, (y - m) * 1.42, (z - m) * 1.42]); return o; };
function kaefig(): A[] { // Ecken eines Fußballs
  const t = (1 + Math.sqrt(5)) / 2, V: number[][] = [], P = [[0, 1, 3 * t], [1, 2 + t, 2 * t], [t, 2, 2 * t + 1]]; for (const p of P) for (let k = 0; k < 8; k++) { const q = p.map((x, i) => (k & (1 << i) ? -x : x)); if (p[0] === 0 && k & 1) continue; for (let r = 0; r < 3; r++) V.push([q[r]!, q[(r + 1) % 3]!, q[(r + 2) % 3]!]); }
  return V.map((v) => ['C', v[0]! * 0.56, v[1]! * 0.56, v[2]! * 0.56]);
}
function helix(n: number): A[] { const o: A[] = [], E: El[] = ['N', 'C', 'O', 'N']; for (let i = 0; i < n; i++) { const y = (i - n / 2) * 0.78, a = i * 0.58; for (const s of [0, 2.5]) { const c = Math.cos(a + s), d = Math.sin(a + s); o.push(['P', c * 2.5, y, d * 2.5], ['O', c * 3.05, y + 0.45, d * 3.05], ['O', Math.cos(a + s + 0.25) * 2.75, y - 0.35, Math.sin(a + s + 0.25) * 2.75], ['C', c * 1.75, y + 0.2, d * 1.75]); } for (let k = 0; k < 3; k++) { const q = -0.72 + k * 0.72; o.push([E[(i + k) % 4]!, Math.cos(a + 1.25) * -0.35 + Math.cos(a) * q * 1.3, y, Math.sin(a + 1.25) * -0.35 + Math.sin(a) * q * 1.3]); } } return o; }
function knaeuel(n: number, seed: number, R: number, E: El[]): A[] { // gefaltete Kette: dicht gepackt, ohne Löcher
  const g = new Rng(seed), o: A[] = []; for (let i = 0; i < n; i++) { let best: [number, number, number] = [0, 0, 0], w = -1; for (let k = 0; k < 14; k++) { const u = Math.acos(1 - 2 * g.next()), v = g.next() * 6.283, r = R * (0.72 + 0.28 * g.next()) * (1 + 0.22 * Math.sin(u * 3 + seed) * Math.cos(v * 2)), p: [number, number, number] = [Math.sin(u) * Math.cos(v) * r, Math.cos(u) * r * 0.92, Math.sin(u) * Math.sin(v) * r]; let d = 9; for (const q of o) d = Math.min(d, Math.hypot(q[1] - p[0], q[2] - p[1], q[3] - p[2])); if (d > w) { w = d; best = p; } } o.push([E[Math.floor(g.next() ** 1.4 * E.length)]!, ...best]); } return o; }
const H6: El[] = ['H', 'H', 'H', 'H', 'H', 'H'], C6: El[] = ['C', 'C', 'C', 'C', 'C', 'C'];
const PLAENE: Record<Molekuel, (() => A[])[]> = {
  ion: [() => [['Na', 0, 0, 0], ...[0, 1, 2, 3, 4].flatMap((i) => wasser(Math.cos(i * 1.257) * 1.25, Math.sin(i * 1.257) * 1.25, 0.35 * (i % 2 ? 1 : -1), i * 1.257 - 0.9))], () => [['Cl', 0, 0, 0], ['H', 0.95, 0.1, 0]], () => [['S', 0, 0, 0], ...TETRA.map(([x, y, z]): A => ['O', x * 1.4, y * 1.4, z * 1.4])], () => [['N', 0, 0, 0], ...TETRA.map(([x, y, z]): A => ['H', x * 1.05, y * 1.05, z * 1.05])]],
  salz: [() => gitter(3), () => gitter(2)],
  klein: [() => wasser(0, 0, 0, -0.9), () => [['C', 0, 0, 0], ['O', 0.98, 0, 0], ['O', -0.98, 0, 0]], () => [['C', 0, 0, 0], ...TETRA.map(([x, y, z]): A => ['H', x * 1.12, y * 1.12, z * 1.12])], () => [['C', -0.5, 0, 0], ['C', 0.5, 0, 0], ['H', -0.95, 0.78, 0], ['H', -0.95, -0.78, 0], ['H', 0.95, 0.78, 0], ['H', 0.95, -0.78, 0]], () => [['O', 0, 0.2, 0], ['O', 0.95, -0.35, 0], ['O', -0.95, -0.35, 0]], () => [['N', 0, 0, 0], ['H', 0.8, -0.3, 0.2], ['H', -0.6, -0.3, 0.6], ['H', -0.4, -0.3, -0.75]], () => [['S', 0, 0, 0], ['F', 1.1, 0, 0], ['F', -1.1, 0, 0], ['F', 0, 1.1, 0], ['F', 0, -1.1, 0], ['F', 0, 0, 1.1], ['F', 0, 0, -1.1]]],
  kette: [() => kette(5, 'O', 0.05), () => kette(7, 'C', 0.03), () => kette(4, 'N', -0.08), () => kette(3, 'O', 0)],
  ring: [() => ring(C6, H6), () => ring(['C', 'C', 'C', 'C', 'C', 'O'], ['O', 'O', 'O', 'O', 'C', null]), () => ring(['N', 'C', 'N', 'C', 'C'], ['H', 'H', null, 'H', 'H']), () => ring(C6, ['O', 'H', 'H', 'C', 'H', 'H']), () => ring(['S', 'S', 'S', 'S', 'S', 'S', 'S'], [])],
  fett: [() => Array.from({ length: 34 }, (_, i): A => { const u = Math.acos(1 - (2 * (i + 0.5)) / 34), v = i * 2.4; return [i % 3 ? 'O' : 'P', Math.sin(u) * Math.cos(v) * 2, Math.cos(u) * 2, Math.sin(u) * Math.sin(v) * 2]; }).concat(Array.from({ length: 16 }, (_, i): A => { const u = Math.acos(1 - (2 * (i + 0.5)) / 16), v = i * 2.4 + 1; return ['C', Math.sin(u) * Math.cos(v) * 1.45, Math.cos(u) * 1.45, Math.sin(u) * Math.sin(v) * 1.45]; })), () => kette(9, 'O', 0.045)],
  dna: [() => helix(10), () => knaeuel(70, 5, 3.1, ['C', 'C', 'H', 'N', 'O', 'S'])],
  kaefig: [kaefig, () => gitter(4)],
};
const fertig = new Map<string, Bauplan>();
const planVon = (m: Molekuel, i: number): Bauplan => { const k = m + i; let p = fertig.get(k); if (!p) fertig.set(k, p = plan(PLAENE[m][i]!())); return p; };
export const molSchritte = (): (() => void)[] => (Object.keys(PLAENE) as Molekuel[]).flatMap((m) => PLAENE[m].map((_, i) => () => void planVon(m, i)));
/** Kern einer Stufe: Atomkern oder gefaltetes Eiweiß */
export const kernPlan = (was: 'atomkern' | 'eiweiss'): Bauplan => { const k = 'kern-' + was; let p = fertig.get(k); if (!p) fertig.set(k, p = was === 'atomkern' ? plan(knaeuel(30, 3, 1.35, ['p', 'n', 'n', 'p'])) : plan(knaeuel(150, 11, 4.3, ['C', 'C', 'C', 'H', 'H', 'N', 'O', 'O', 'S']))); return p; };

let mat: THREE.ShaderMaterial | null = null;
const material = (): THREE.ShaderMaterial => (mat ??= new THREE.ShaderMaterial({ alphaToCoverage: true, uniforms: { ...U, uN: RAUSCH },
  vertexShader: /* glsl */ `attribute vec4 iP,iQ,iE; varying vec2 v; varying vec4 vQ,vE; varying vec3 vW; varying float vR; void main(){ v=position.xy*1.04; vQ=iQ; vE=iE; float k=length(modelMatrix[0].xyz); vR=iP.w*k; vec4 w=modelMatrix*vec4(iP.xyz,1.); w.xy+=v*vR; vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: /* glsl */ `uniform mat4 projectionMatrix; uniform float uT,uCorePow; uniform vec3 uCore,uCoreCol,uRim,uFog; uniform vec4 uHit[5]; uniform vec4 uHitC[5]; varying vec2 v; varying vec4 vQ,vE; varying vec3 vW; varying float vR; ${NOISE} uniform sampler2D uN;
    void main(){ float r=length(v),fw=fwidth(r); float al=1.-smoothstep(1.-fw,1.+fw*.4,r); if(al<.02) discard; float z=sqrt(max(0.,1.-r*r)); vec3 n=vec3(v,z),L=${SONNE},H=normalize(L+vec3(0.,0.,1.)); vec4 g=texture2D(uN,v*.22+vQ.xy*1.7+vE.rg*3.); vec3 P=vW+vec3(0.,0.,z*vR);
      // Atome verschatten einander: was zur Mitte des Moleküls zeigt, liegt im Dunkeln
      float m=length(vQ.xyz),ao=m>.01?mix(1.,smoothstep(-.75,.55,dot(n,vQ.xyz/m)),min(1.,m*2.)):1.; float d=dot(n,L),nl=max(d,0.)*mix(.35,1.,smoothstep(-.5,.5,m>.01?dot(vQ.xyz/m,L)*min(1.,m*1.6)+d*.5:1.));
      vec3 c=vE.rgb*(.8+.4*g.r)*(vec3(1.,.94,.85)*3.4*nl+uRim*.05+.03)*(.25+.75*ao); c+=vE.rgb*vE.rgb*vec3(1.,.8,.7)*exp(-d*d*9.)*.8*ao; // Licht dringt am Übergang ein wenig ein
      float ra=.35+.3*g.g; c+=vec3(1.,.95,.88)*(pow(max(dot(n,H),0.),mix(90.,26.,ra))*.42+pow(max(dot(n,H),0.),7.)*.03)*ao*step(0.,d); c+=uRim*pow(1.-z,3.)*.10*ao;
      vec3 zc=uCore-P; float dc=length(zc); c+=vE.rgb*pow(uCoreCol,vec3(1.8))*max(dot(n,zc/max(dc,.01))*.85+.15,0.)*uCorePow/(1.+dc*dc*.45)*1.5*step(vE.a,1.5);
      if(vE.a>1.5){ vec3 k=normalize(P-uCore); for(int i=0;i<5;i++){ float a=uT-uHit[i].w; if(a<0.||a>2.5) continue; float R=.1+.4*uHitC[i].w,q=length(k-normalize(uHit[i].xyz)); c+=pow(uHitC[i].rgb,vec3(1.6))*smoothstep(R,R*.2,q+(g.r-.5)*.2)*exp(-a*2.6)*2.2; } }
      c+=vec3(1.5,.6,.2)*vQ.w*vQ.w*.35*pow(1.-z,1.5); c*=mix(.55,1.,min(vE.a,1.)); c=c/(1.+c*.22); c=pow(max(c,0.),vec3(.4545)); c=mix(c,uFog*.8,smoothstep(-6.,-80.,vW.z)*.86);
      vec4 k=projectionMatrix*viewMatrix*vec4(P,1.); gl_FragDepth=clamp(k.z/k.w*.5+.5,0.,1.); gl_FragColor=vec4(c,al); }` }));
export class MolekuelMesh extends THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> {
  n = 0; private o: Float32Array; private ib: THREE.InstancedInterleavedBuffer; private v = new THREE.Vector3();
  constructor(readonly cap: number) {
    const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(2, 2); g.index = p.index; g.setAttribute('position', p.attributes.position!); super(g, material());
    this.o = new Float32Array(cap * 12); this.ib = new THREE.InstancedInterleavedBuffer(this.o, 12); this.ib.setUsage(THREE.DynamicDrawUsage); ['iP', 'iQ', 'iE'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.ib, 4, i * 4))); this.frustumCulled = false; g.instanceCount = 0;
  }
  /** Bauplan an einem Ort; zitter = Wärmebewegung */
  bau(p: Bauplan, x: number, y: number, z: number, r: number, q: THREE.Quaternion, t: number, s: number, hitze: number, ess: number, zitter = 0.02, streck?: THREE.Vector3): void {
    const v = this.v, o = this.o; if (this.n + p.n > this.cap) return;
    for (let i = 0; i < p.n; i++) {
      const k = this.n++ * 12, w = zitter; v.set(p.pos[i * 3]! + w * Math.sin(t * 9 + i * 1.7 + s * 40), p.pos[i * 3 + 1]! + w * Math.sin(t * 11 + i * 2.9), p.pos[i * 3 + 2]! + w * Math.cos(t * 8 + i * 2.1)).applyQuaternion(q); let X = v.x, Y = v.y; if (streck) { const e = X * streck.x + Y * streck.y; X += streck.x * e * streck.z; Y += streck.y * e * streck.z; }
      o[k] = x + X * r; o[k + 1] = y + Y * r; o[k + 2] = z + v.z * r; o[k + 3] = p.r[i]! * r; o[k + 4] = v.x; o[k + 5] = v.y; o[k + 6] = v.z; o[k + 7] = hitze; const f = p.f[i]!; o[k + 8] = f.r; o[k + 9] = f.g; o[k + 10] = f.b; o[k + 11] = ess;
    }
  }
  put(m: Molekuel, x: number, y: number, z: number, r: number, q: THREE.Quaternion, t: number, s: number, hitze: number, ess: number, streck?: THREE.Vector3): void { const L = PLAENE[m].length, i = Math.floor(((s * 91.7) % 1) * L); this.bau(planVon(m, i), x, y, z, r, q, t, s, hitze, ess, 0.02, streck); }
  begin(): void { this.n = 0; }
  end(): void { this.geometry.instanceCount = this.n; this.visible = this.n > 0; if (this.n) { this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, this.n * 12); this.ib.needsUpdate = true; } }
  free(): void { this.geometry.dispose(); }
}
