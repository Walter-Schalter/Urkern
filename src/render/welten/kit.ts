import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Rng } from '../../core/rng';
import { NOISE } from '../glsl';
import { clean, gem, ico, lump, vnoise } from '../geo';
import { additive, U } from '../mat';
import { RAUSCH, TNOISE } from '../rauschbild';

/**
 * Baukasten für Welten. Eine Welt = ein zusammengefügtes Netz (ein Zeichenaufruf) plus höchstens Ring, Wolkenhülle und Funken.
 * Jede Familie liefert ihren eigenen Boden (GLSL) und baut ihre Welten mit `Bau`. Anleitung und Regeln: STIL.md, Abschnitt „Welten“.
 */
export type G = THREE.BufferGeometry;
export const V3 = THREE.Vector3;
export const v3 = (x: number, y: number, z: number): THREE.Vector3 => new V3(x, y, z);

/** Stoffe, die jede Familie nutzen kann. boden und boden2 schreibt die Familie selbst. */
export const STOFFE = ['boden', 'matt', 'glanz', 'metall', 'kristall', 'licht', 'laub', 'fels', 'wasser', 'streifen', 'fenster', 'boden2', 'stoff', 'holz'] as const;
export type Stoff = (typeof STOFFE)[number];
/** Bewegung im Shader, kostet nichts: dreh = kreist um die Achse ax durch piv, schweb = hin und her entlang ax, puls = wächst und schrumpft um piv, wiege = schwankt um piv */
export interface Um { art: 'dreh' | 'schweb' | 'puls' | 'wiege'; t: number; amp?: number; ph?: number; piv?: THREE.Vector3; ax?: THREE.Vector3 }
export interface Anstrich { s?: Stoff; c?: string; c2?: string; glow?: number; um?: Um }
export interface RingOpt { r0?: number; r1?: number; c: string; c2: string; art?: 'fein' | 'staub' | 'glatt' | 'bogen' | 'brocken'; neig?: number; dreh?: number; alpha?: number }
export interface WolkenOpt { c: string; dichte?: number; hoehe?: number; streck?: number; t?: number }
export interface FunkenOpt { n: number; c: string; c2?: string; art: 'steig' | 'fall' | 'kreis' | 'glueh'; size?: number; r?: number }

/** Grundformen. Aufbauten stehen auf y = 0 und zeigen nach oben (+y). */
export const F = {
  kugel: (r = 1, d = 3): G => ico(d, r),
  box: (x: number, y: number, z: number): G => new THREE.BoxGeometry(x, y, z).translate(0, y / 2, 0),
  zyl: (unten: number, oben: number, h: number, n = 10, offen = false): G => new THREE.CylinderGeometry(oben, unten, h, n, 1, offen).translate(0, h / 2, 0),
  kegel: (r: number, h: number, n = 10): G => new THREE.ConeGeometry(r, h, n, 1).translate(0, h / 2, 0),
  /** liegt flach in der x-z-Ebene */
  reif: (r: number, dick: number, n = 28, bogen = Math.PI * 2): G => new THREE.TorusGeometry(r, dick, 6, n, bogen).rotateX(Math.PI / 2),
  gem: (n: number, h: number, r: number): G => gem(n, h, r).translate(0, h / 2, 0),
  /** Drehkörper aus [Radius, Höhe]-Punkten */
  dreh: (p: [number, number][], n = 16): G => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n),
  rohr: (p: THREE.Vector3[], r: number, n = 20, kanten = 6, zu = false): G => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, zu), n, r, kanten, zu),
  /** flache Figur aus Punkten in der x-y-Ebene, tief = Dicke */
  platte: (p: [number, number][], tief = 0.05, loch?: [number, number][]): G => { const s = new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y))); if (loch) s.holes.push(new THREE.Path(loch.map(([x, y]) => new THREE.Vector2(x, y)))); return new THREE.ExtrudeGeometry(s, { depth: tief, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -tief / 2); },
  /** Zahnrad in der x-y-Ebene, Außenradius 1 */
  zahnrad: (zaehne: number, tief = 0.2, loch = 0.35): G => { const p: [number, number][] = []; for (let i = 0; i < zaehne; i++) for (const [q, r] of [[0, 0.8], [0.22, 0.8], [0.3, 1], [0.62, 1], [0.7, 0.8]] as const) { const a = ((i + q) / zaehne) * Math.PI * 2; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return F.platte(p, tief, kreis(loch, 14)); },
  /** Stern in der x-y-Ebene */
  stern: (n: number, innen = 0.45, tief = 0.15): G => F.platte(Array.from({ length: n * 2 }, (_, i) => { const a = (i / n) * Math.PI + Math.PI / 2, r = i % 2 ? innen : 1; return [Math.cos(a) * r, Math.sin(a) * r]; }), tief),
  /** gewölbtes Blatt, Spitze oben, Länge 1 */
  blatt: (breit = 0.35, knick = 0.25, n = 4): G => { const g = new THREE.PlaneGeometry(1, 1, 2, n * 2); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.5, x = p.getX(i) * 2, w = Math.sin(Math.PI * Math.pow(y, 0.75)) * breit; p.setXYZ(i, x * w, y, knick * y * y + Math.abs(x) * w * 0.35); } g.computeVertexNormals(); return doppelt(g); },
  /** Stab mit runden Enden, liegt um den Ursprung */
  stab: (r: number, l: number): G => new THREE.CapsuleGeometry(r, l, 2, 6),
  /** eigenes Netz aus Punkten (x,y,z hintereinander) und Dreiecken */
  netz: (pos: number[], dreiecke: number[]): G => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(dreiecke); g.computeVertexNormals(); return clean(g); },
  /** Form an einen Ort stellen, +y zeigt danach entlang n */
  stelle: (g: G, o: THREE.Vector3, n: THREE.Vector3, s = 1): G => clean(g).applyMatrix4(new THREE.Matrix4().compose(o, new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), n.clone().normalize()), v3(s, s, s))),
  knolle: (d: number, f: (v: THREE.Vector3) => number, kantig = false): G => lump(d, f, kantig),
};
export const kreis = (r: number, n = 20): [number, number][] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r]);
/** dünne Flächen von beiden Seiten sichtbar */
export function doppelt(g: G): G { const a = clean(g), b = a.clone(), p = b.attributes.position as THREE.BufferAttribute, n = b.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < p.count; i += 3) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)); p.setXYZ(i + 1, x, y, z); } for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); return mergeGeometries([a, b])!; }
export const fuege = (...g: G[]): G => mergeGeometries(g.map(clean))!;
export { vnoise, lump, ico, Rng };

const UP = v3(0, 1, 0);
/** Baut eine Welt. Der Körper hat Radius etwa 1, alles zusammen bleibt innerhalb von etwa 1.9. */
export class Bau {
  private gs: G[] = []; ringe: RingOpt[] = []; wolke: WolkenOpt | null = null; funke: FunkenOpt | null = null;
  /** Lufthülle: Farbe und Stärke 0..1 */
  luft: [string, number] = ['#ffffff', 0];
  /** Neigung und Drehtempo der ganzen Welt */
  neig = 0.3; tempo = 0.25;
  /** nach vorn gekippt: zeigt flache oder ringförmige Welten von oben */
  kipp = 0;
  /** Radius des Körpers in einer Richtung */
  rad: (d: THREE.Vector3) => number = () => 1;
  readonly z: Rng;
  constructor(readonly fein: number, seed: number) { this.z = new Rng(seed * 7919 + 13); }
  /** Feinheit passend zur Größe im Bild: klein auf der Umlaufbahn, voll in der Nahansicht */
  n(x: number, min = 3): number { return Math.max(min, Math.round(x * this.fein)); }
  get gross(): boolean { return this.fein > 0.7; }

  teil(g: G, a: Anstrich = {}): this {
    const q = clean(g), n = q.attributes.position!.count, c = new THREE.Color(a.c ?? '#ffffff'), d = new THREE.Color(a.c2 ?? a.c ?? '#ffffff'), s = STOFFE.indexOf(a.s ?? 'matt'), u = a.um;
    const fill = (name: string, size: number, v: number[]): void => { const f = new Float32Array(n * size); for (let i = 0; i < n; i++) f.set(v, i * size); q.setAttribute(name, new THREE.BufferAttribute(f, size)); };
    fill('aC', 4, [c.r, c.g, c.b, s]); fill('aD', 4, [d.r, d.g, d.b, a.glow ?? 0]);
    const p = u?.piv ?? v3(0, 0, 0), x = (u?.ax ?? UP).clone().normalize();
    fill('aM', 4, u ? [['dreh', 'schweb', 'puls', 'wiege'].indexOf(u.art) + 1, u.t, u.ph ?? 0, u.amp ?? 0.1] : [0, 0, 0, 0]); fill('aPi', 3, [p.x, p.y, p.z]); fill('aAx', 3, [x.x, x.y, x.z]);
    this.gs.push(q); return this;
  }
  /** Hauptkörper mit dem Boden der Familie. f = Radius je Richtung, d = Feinheit */
  koerper(f: (v: THREE.Vector3) => number = () => 1, d = 26, a: Anstrich = {}, kantig = false): this { this.rad = f; return this.teil(lump(this.n(d, 5), f, kantig), { s: 'boden', ...a }); }
  /** stellt eine Form in Richtung d auf die Oberfläche; tief = so weit im Boden, dreh = um die eigene Achse, kipp = Neigung */
  auf(g: G, d: THREE.Vector3, size = 1, tief = 0.02, dreh = 0, kipp = 0): G {
    const n = d.clone().normalize(), q = new THREE.Quaternion().setFromUnitVectors(UP, n).multiply(new THREE.Quaternion().setFromAxisAngle(UP, dreh)).multiply(new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), kipp));
    return clean(g).clone().applyMatrix4(new THREE.Matrix4().compose(n.multiplyScalar(this.rad(d.clone().normalize()) - tief), q, v3(size, size, size)));
  }
  /** Punkt auf der Oberfläche */
  punkt(d: THREE.Vector3, h = 0): THREE.Vector3 { const n = d.clone().normalize(); return n.clone().multiplyScalar(this.rad(n) + h); }
  /** gleichmäßig verteilte Richtungen mit etwas Zufall; wo = Filter */
  orte(n: number, wo: (v: THREE.Vector3) => boolean = () => true, wackel = 0.35): THREE.Vector3[] {
    const o: THREE.Vector3[] = [], ph = this.z.next() * 6.28;
    for (let i = 0; i < n; i++) { const v = new V3().setFromSphericalCoords(1, Math.acos(1 - (2 * (i + 0.5)) / n), i * 2.39996 + ph), k = (wackel * 2) / Math.sqrt(n); v.x += this.z.range(-k, k); v.y += this.z.range(-k, k); v.z += this.z.range(-k, k); v.normalize(); if (wo(v)) o.push(v); }
    return o;
  }
  /** verstreut Aufbauten über die Oberfläche */
  streu(n: number, form: (z: Rng, i: number) => { g: G; a: Anstrich }[], o: { wo?: (v: THREE.Vector3) => boolean; size?: [number, number]; tief?: number; kipp?: number; wackel?: number } = {}): this {
    const [a, b] = o.size ?? [0.8, 1.2];
    this.orte(n, o.wo, o.wackel).forEach((d, i) => { const s = this.z.range(a, b), dr = this.z.range(0, 6.28), ki = this.z.range(-1, 1) * (o.kipp ?? 0); for (const t of form(this.z, i)) this.teil(this.auf(t.g, d, s, o.tief ?? 0.02, dr, ki), t.a.um?.art === 'wiege' || t.a.um?.art === 'puls' ? { ...t.a, um: { ...t.a.um, piv: this.punkt(d), ph: (t.a.um.ph ?? 0) + i * 1.7 } } : t.a); });
    return this;
  }
  /** Trabant auf einer Bahn; t = Tempo, neig/dreh = Lage der Bahn */
  mond(g: G, a: Anstrich, o: { r: number; size: number; t?: number; ph?: number; neig?: number; dreh?: number }): this {
    const ax = v3(Math.sin(o.neig ?? 0.2) * Math.cos(o.dreh ?? 0), Math.cos(o.neig ?? 0.2), Math.sin(o.neig ?? 0.2) * Math.sin(o.dreh ?? 0)), p = new V3().crossVectors(ax, v3(0.3, 0.1, 1)).normalize().multiplyScalar(o.r);
    return this.teil(clean(g).clone().scale(o.size, o.size, o.size).translate(p.x, p.y, p.z), { ...a, um: { art: 'dreh', t: o.t ?? 0.5, ph: o.ph ?? 0, ax } });
  }
  ring(o: RingOpt): this { this.ringe.push(o); return this; }
  wolken(o: WolkenOpt): this { this.wolke = o; return this; }
  funken(o: FunkenOpt): this { this.funke = o; return this; }
  fertig(): G { const g = mergeGeometries(this.gs)!; for (const x of this.gs) x.dispose(); this.gs = []; return g; }
}

export interface Familie {
  /**
   * GLSL-Rumpf für die Oberfläche. Vorhanden: p (Ort, Körperradius ~1), q = normalize(p), r = length(p), v = Nummer der Welt (float),
   * uA uB uC uD (Farben der Welt), uT (Zeit), nv (1 = Blick senkrecht, 0 = Rand), n (Normale im Raum), Rauschen aus glsl.ts.
   * Setzt: base (Farbe), dazu nach Bedarf gl (Glanz 0..1), me (Metall 0..1), glow (leuchtet selbst 0..1), em (Licht obendrauf).
   */
  boden: string;
  /** Höhe für das Relief: Rumpf einer Funktion von p und v, gibt float zurück, Größenordnung 0..0.1 */
  hoehe?: string;
  boden2?: string;
  /** je Welt: Farben und Aufbau */
  welten: Record<string, { f: [string, string, string, string]; v: number; bau: (b: Bau) => void }>;
}
export const familie = (f: Familie): Familie => f;

const MUT = `
vec3 zell(vec3 p, out vec3 zu){ vec3 b=floor(p),f=fract(p); float d1=9.,d2=9.,id=0.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z),r=g+h33(b+g)-f; float d=dot(r,r); if(d<d1){d2=d1;d1=d;id=h31(b+g);zu=r;} else if(d<d2)d2=d; } return vec3(sqrt(d1),sqrt(d2)-sqrt(d1),id); }
vec3 bunt(float x){ return .5+.5*cos(6.28318*(x+vec3(0.,.33,.67))); }
void mutiere(int m, vec3 p, vec3 V){
  float lu=clamp(dot(base,vec3(.35,.5,.15)),0.,1.),f=1.-clamp(dot(n,V),0.,1.);
  if(m==1){ base=mix(vec3(lu),base,1.35)*1.05+.03; gl=1.; me=max(me,.45); fk=0.; hb*=.3; lack=1.; float s=pow(.5+.5*sin(dot(p,vec3(.5,.8,.3))*6.-uT*2.6),50.); em+=vec3(1.,.95,.82)*s*.8+bunt(dot(n,V)*1.3+p.y*.3)*pow(f,1.6)*.62; }
  else if(m==2){ base=mix(vec3(.66,.34,.05),vec3(1.,.74,.26),smoothstep(.04,.6,lu)); me=1.; gl=.88; fk*=.6; glow*=.25; em*=.35; tr=0.; }
  else if(m==3){ vec3 w=vor(p*2.7); vec3 k=h33(vec3(w.z*97.,w.z*31.,w.z*57.))-.5; n=normalize(n+k*1.1); float a=dot(reflect(-V,n),vec3(.3,.6,.5)); base=mix(vec3(.16,.34,.66),vec3(.80,.92,1.),smoothstep(.15,.8,lu)*.6+.5*w.z*w.z); em*=.3; em+=bunt(a*1.4+w.z*2.)*(.16+.75*smoothstep(.35,.95,abs(a)))*(.45+.55*w.z)+vec3(.8,.95,1.)*smoothstep(.045,.0,w.y)*.5; gl=1.; me=.1; tr=1.; fk=0.; hb=0.; glow*=.3; }
  else if(m==4){ vec3 hu=bunt(p.y*.42+p.x*.16-uT*.11); base=mix(hu,vec3(1.),.1)*(.45+.8*lu); gl=.85; me=.75; em=em*.35+hu*.13; }
  else if(m==5){ vec3 b0=base; base=vec3(.045,.02,.09)+b0*.05; float s=smoothstep(.80,.9,n3(p*12.-V*1.7)); em=vec3(.85,.75,1.)*s*(.4+.4*sin(uT*2.+p.x*20.)); float w=f3(p*2.2+vec3(0.,uT*.12,0.)-V*.4); em+=mix(vec3(.36,.06,.95),vec3(1.,.18,.75),w)*(smoothstep(.52,.72,w)*.55+pow(f,2.6)*.95); me=0.; gl=.95; glow=0.; }
  else if(m==6){ float s=smoothstep(.12,.3,n.y*.75+(t1.r-.5)*.8+.05); base=mix(base*vec3(.5,.72,1.)+vec3(.06,.13,.22),vec3(.90,.94,.98),s); float w=vor(p*4.).y; em=em*.4*(1.-s)+vec3(.45,.8,1.)*smoothstep(.06,.0,w)*(1.-s)*.5; gl=mix(1.,.2,s); me=0.; tr=mix(.8,.3,s); }
  else if(m==7){ float q=lu*5.+p.y*4.5+n3(p*3.)*1.2,w=fwidth(q),l=smoothstep(w*1.4+.035,.0,abs(fract(q)-.5)); vec3 c=mix(vec3(.05,.9,1.),vec3(1.,.12,.72),.5+.5*sin(p.y*2.6+p.x*1.5+uT*.9)); base=base*.10+vec3(.05,.04,.09); em=c*(l*1.1+pow(f,3.)*.55+.12); gl=.9; me=.1; glow=0.; }
  else if(m==8){ vec3 w=vor(p*2.2+.35*n3(p*4.)); float c=smoothstep(.17,.0,w.y); base=mix(base*.20+vec3(.09,.06,.055),vec3(.25,.05,.02),c); em=em*.25+mix(vec3(1.,.2,.02),vec3(1.,.74,.22),c*c)*c*(1.05+.2*sin(uT*2.3+w.z*20.)); gl=.25; me=0.; hb=max(hb,.02); }
  else if(m==9){ vec3 zu,w=zell(p*3.1,zu); vec3 a1=normalize(cross(normalize(p),vec3(.13,1.,.27))),a2=cross(normalize(p),a1); float a=atan(dot(zu,a1),dot(zu,a2)),R=(.30+.13*abs(cos(a*2.5+w.z*6.)))*(.75+.4*fract(w.z*7.)); float d=w.x; vec3 bl=mix(vec3(.96,.45,.66),vec3(1.,.88,.94),smoothstep(R,.1,d)+.3*fract(w.z*13.)); float k=smoothstep(R,R-.03,d); base=mix(base*vec3(.9,.8,.86)*(1.-.35*smoothstep(R+.09,R,d)),bl,k); base=mix(base,vec3(1.,.76,.26),smoothstep(.1,.075,d)); glow*=1.-k; em*=1.-k; gl=mix(gl*.6,.2,k); me*=1.-k; tr=max(tr,.4*k); }
  else if(m==10){ vec3 c=mix(vec3(.35,.85,.95),vec3(.72,.66,.98),.5+.5*sin(p.y*3.+uT)); float w=f3(p*2.+vec3(0.,-uT*.35,0.)); base=c*(.14+.5*lu); em=c*(pow(f,2.)*.8+smoothstep(.5,.7,w)*.3+.16); al*=clamp(.24+.4*lu+pow(f,1.3)*.7+smoothstep(.5,.7,w)*.25,0.,1.); gl=.6; me=0.; glow=.2; fk=0.; hb=0.; }
  else if(m==11){ float z=floor(uT*7.),b=floor(p.y*8.+h11(z)*3.),j=step(.70,h11(b*1.7+z)); base=mix(base,base.gbr,j); base=mix(base,vec3(.1,1.,.85)*(.3+lu),step(.9,h11(b*3.1+z*1.3))); float s=step(.5,fract(p.y*20.+uT*1.5)); base*=.55+.5*s; em+=mix(vec3(1.,.05,.3),vec3(0.,.9,1.),step(.5,h11(b+z*2.)))*(j*.75+.18+pow(f,3.)*.4)*(.45+.55*s); gl=.75; }
  else if(m==12){ vec3 w=vor(p*3.4); float st=smoothstep(.17,.04,w.x),li=smoothstep(.022,.0,abs(n3(p*2.3+3.)-.5))*smoothstep(.45,.6,n3(p*3.+8.)); base=mix(vec3(.05,.08,.26),vec3(.27,.16,.52),f3(p*2.1))*(.65+.9*lu); em=mix(vec3(1.,.82,.45),vec3(.8,.9,1.),fract(w.z*9.))*st*(.85+.35*sin(uT*2.4+w.z*30.))+vec3(1.,.78,.36)*li*.55+vec3(.3,.34,.9)*(.12+pow(f,3.)*.3); gl=.8; me=0.; glow=0.; }
  /*GEHEIM*/
}`;

const VERT = `attribute vec4 aC,aD,aM; attribute vec3 aPi,aAx; uniform float uT; uniform ivec2 uMut;
  varying vec3 vP,vG,vN,vW,vC,vD,vMi; varying vec3 vS; varying mat3 vRot; float hh(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
  vec3 dre(vec3 v,vec3 k,float a){ float c=cos(a),s=sin(a); return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c); }
  void main(){ vP=position; vC=aC.rgb; vD=aD.rgb; vG=normal; vS=vec3(aC.w,aD.w,length(modelMatrix[0].xyz)); vec3 q=position,m=normal; float w=uT*aM.y+aM.z;
    if(aM.x>3.5){ float a=sin(w)*aM.w; q=aPi+dre(q-aPi,aAx,a); m=dre(m,aAx,a); } else if(aM.x>2.5) q=aPi+(q-aPi)*(1.+aM.w*sin(w)); else if(aM.x>1.5) q+=aAx*sin(w)*aM.w; else if(aM.x>.5){ q=aPi+dre(q-aPi,aAx,w); m=dre(m,aAx,w); }
    if(uMut.x==11||uMut.y==11){ float z=floor(uT*7.),b=floor(q.y*8.+hh(z)*3.); q.x+=step(.8,hh(b*1.7+z))*(hh(b+z)-.5)*.34; }
    if(uMut.x==10||uMut.y==10) q+=m*.035*sin(q.y*7.+uT*2.2);
    vec4 e=modelMatrix*vec4(q,1.); vW=e.xyz; vMi=modelMatrix[3].xyz; vRot=mat3(normalize(modelMatrix[0].xyz),normalize(modelMatrix[1].xyz),normalize(modelMatrix[2].xyz)); vN=normalize(mat3(modelMatrix)*m); gl_Position=projectionMatrix*viewMatrix*e; }`;

const frag = (f: Familie): string => `uniform float uT,v,uCorePow,uNah,uBlitz,uLK,uWo; uniform vec3 uA,uB,uC,uD,uCore,uCoreCol,uRim,uDeep,uLuft,uWC; uniform ivec2 uMut; uniform float uSil;
  varying vec3 vP,vG,vN,vW,vC,vD,vMi; varying vec3 vS; varying mat3 vRot; ${NOISE}${TNOISE}
  vec3 base,em,n; float gl,me,glow,al,nv,r; vec3 q;
  // Stoff: t1 grobe, t2 feine Struktur, fk = Flecken, hb = Reliefhöhe, tr = Licht dringt ein, lack = Klarlack
  vec4 t1,t2; float fk,hb,tr,lack;
  ${f.hoehe ? `float hoehe(vec3 p){ ${f.hoehe} }` : ''}
  void boden(vec3 p){ ${f.boden} }
  void boden2(vec3 p){ ${f.boden2 ?? 'base=vC;'} }
  ${MUT}
  // k steht neben der Höhe, damit Sprünge im Stoff (Ufer, Fugen) keine falschen Stufen ergeben
  void relief(float h,float k){ k*=vS.z; vec3 dx=dFdx(vW),dy=dFdy(vW),r1=cross(dy,n),r2=cross(n,dx); float det=dot(dx,r1); n=normalize(abs(det)*n-sign(det)*k*(dFdx(h)*r1+dFdy(h)*r2)+1e-9); }
  // wie kug, aber nach der Fläche ausgerichtet: auch Balken, Dächer und Beine werden nicht verzerrt. Nur drei Zugriffe:
  // die feine Lage ist dieselbe Probe mit vertauschten Kanälen, jeder Kanal hat ohnehin sieben Stufen Feinheit
  void haut(vec3 p){ vec3 w=vG*vG; w*=w*w; w/=w.x+w.y+w.z+1e-5; t1=tN(p.zy*.6+.13)*w.x+tN(p.xz*.6+.41)*w.y+tN(p.xy*.6+.77)*w.z; t2=vec4(t1.g,t1.r,t1.ba); }
  vec3 lin(vec3 c){ return c*c*(.25+.75*c); }
  float ggx(float nh,float a){ float k=nh*nh*(a*a-1.)+1.; return a*a/(3.1416*k*k); }
  // Umgebung wie im Fotostudio vor schwarzem Tuch: Sonne als Fläche oben links, blasser Himmel, schmaler Streifen rechts
  vec3 umg(vec3 R,vec3 L,float ra){ float o=R.y*.7-R.x*.35+R.z*.15; vec3 e=mix(vec3(.012,.013,.022)+uDeep*uDeep*.6,vec3(.24,.27,.34)+uRim*uRim*.07,smoothstep(-.45-ra*.4,.75+ra*.3,o));
    e+=vec3(1.,.93,.82)*1.7*smoothstep(.90-ra*.5,.95+ra*.05,dot(R,L))*(1.-ra*.75); e+=vec3(.30,.36,.5)*smoothstep(.72-ra*.3,.9,dot(R,normalize(vec3(.85,-.05,.1))))*(1.-ra*.6); return e; }
  void main(){ if(uSil>.5){ gl_FragColor=vec4(uDeep,1.); return; }
    vec3 p=vP,V=normalize(cameraPosition-vW),n0=normalize(vN); n=n0; q=normalize(p); r=length(p); nv=clamp(dot(n0,V),0.,1.); base=vC; em=vec3(0.); gl=.25; me=0.; glow=vS.y; al=1.; int s=int(vS.x+.5);
    haut(p); fk=.3; hb=.010; tr=0.; lack=0.;
    if(s==0){ boden(p); ${f.hoehe ? `vec3 h1=normalize(cross(q,vec3(.13,1.,.27))),h2=cross(q,h1); float H=hoehe(p); vec3 g=(hoehe(p+h1*.012)-H)*h1+(hoehe(p+h2*.012)-H)*h2; n=normalize(n0-vRot*g*70.);` : ''} hb=.017*(1.-.85*gl); me*=1.3; }
    else if(s==1){ base=mix(vD,vC,.72+.28*t1.r); gl=.16; fk=.34; hb=.011; }
    else if(s==2){ base=mix(vC,vD,pow(1.-nv,1.5)*.45); gl=.74; fk=.13; hb=.0012; lack=.6; }
    else if(s==3){ base=mix(vC,vD,smoothstep(.55,.85,t1.g)*.5+.2*smoothstep(.2,-.6,n0.y)); gl=.74; me=1.; fk=.32; hb=.0025; }
    else if(s==4){ vec3 w=vor(p*3.-V*.5); float f=1.-nv; base=mix(vD,vC,clamp(.15+.5*w.x+.6*f,0.,1.)); em=vC*(.10+.42*smoothstep(.07,.0,w.y)*nv); gl=1.; tr=1.; fk=.08; hb=.0008; }
    else if(s==5){ base=mix(vD,vC,.35+.65*nv); em=base*(.25+.15*sin(uT*2.2+p.x*5.+p.y*3.)); glow=max(glow,.8); gl=.4; fk=.08; hb=.002; }
    else if(s==6){ float w=t2.g*.7+t1.b*.3; base=mix(vD,vC,smoothstep(.2,.8,w*.8+.3*(n0.y*.5+.5))); gl=.22; tr=.4; fk=.4; hb=.028; }
    else if(s==7){ base=mix(vD,vC,smoothstep(.2,.8,t1.g*.6+t2.r*.4)); gl=.12; fk=.55; hb=.028; }
    else if(s==8){ vec3 w=vor(p*4.+vec3(0.,uT*.35,0.)); float c=pow(clamp(1.-w.y*2.4,0.,1.),4.); base=mix(vD,vC,.2+.45*nv+c*.45); em=vC*c*.22; gl=1.; tr=.5; fk=.05; hb=0.; relief(c*.6+tN(p.xz*.5+uT*.012).g,.02); }
    else if(s==9){ float w=fract((atan(p.z,p.x)*1.2732+p.y*4.)); float fw=fwidth(w); base=mix(vC,vD,smoothstep(.5-fw,.5+fw,w)); gl=.7; fk=.15; hb=.0015; lack=.5; }
    else if(s==10){ vec2 e=vec2(abs(n0.x)>abs(n0.z)?p.z:p.x,p.y)*24.; vec2 i=floor(e),g=fract(e); float an=step(.42,h21(i+floor(uT*.12+h21(i)*3.)*7.))*step(.22,g.x)*step(g.x,.78)*step(.25,g.y)*step(g.y,.75); base=vC*(.8+.3*nv); em=vD*an*1.05; gl=.45; }
    else if(s==11){ boden2(p); hb=.010*(1.-.9*gl); fk=.22;
      // me=.06 ist die Kennung für blankes Metall, dessen Spiegelung früher aufgemalt war
      if(abs(me-.06)<.004){ base=mix(vD,vC,.72+.2*t1.g); me=1.; gl=.76; em=vec3(0.); hb=.0025; fk=.3; } }
    else if(s==12){ float w=sin(p.x*70.)*sin(p.y*70.)*sin(p.z*70.); base=mix(vC,vD,.5+.5*sin((p.x+p.y+p.z)*9.))*(.86+.2*w); gl=.0; tr=.2; hb=.006; relief(w,.006); }
    else { float w=n3(vec3(p.x*3.,p.y*22.,p.z*3.)+n3(p*4.)*2.); base=mix(vD,vC,w)*(.72+.4*t2.a+.12*t2.r); gl=.34; fk=.4; hb=.012; relief(w,.02); }
    if(uWo>0.){ float w=float(s==0)*smoothstep(.62-uWo*.2,.78-uWo*.2,.29+.46*mix(kug(q*vec3(1.,1.8,1.)+uT*.004,.42).r,t2.g,.25)); base=mix(base,uWC,w*.85); em*=1.-w; gl*=1.-w; }
    if(uMut.x>0) mutiere(uMut.x,p,V); if(uMut.y>0) mutiere(uMut.y,p,V);
    // Gebrauchsspuren: Flecken, Schmutz in den Poren, blanke Kratzer
    float hs=t1.r*.55+t2.r*.3+t2.b*.25-t2.a*.12; relief(hs,hb); float pore=smoothstep(.62,.25,hs);
    float lu=dot(base,vec3(.3,.59,.11)); base=clamp(mix(vec3(lu),base,uMut.x>0?.94:mix(.82,1.,me)),0.,1.); vec3 alb=lin(base)*mix(.90,1.,me)*(1.+fk*(t1.r+t2.g-1.05))*(1.-pore*fk*.55); alb=mix(alb,alb*vec3(1.06,.97,.86),fk*t1.g);
    gl=clamp(gl,0.,1.); me=clamp(me,0.,1.); glow=clamp(glow,0.,1.); float ra=clamp(mix(.95,.12,gl)+(t1.g+t2.a*.6-.75)*mix(.16,.34,me)*(1.-tr*.8)*min(1.,fk*5.),.07,1.); float ao=1.-pore*min(1.,hb*22.)*.6;
    vec3 L=normalize(vec3(-.62,.62,.42)),R=reflect(-V,n),hv=normalize(L+V); float nd=max(dot(n,V),.02),dl=dot(n,L),nl=max((dl+tr*.35)/(1.+tr*.35),0.)*smoothstep(-.12-tr*.3,.16,dot(n0,L)),nh=max(dot(n,hv),0.);
    // die abgewandte Seite liegt im Schlagschatten des Körpers
    float tR=tN(R.xy*.21+R.z*.13).r; vec3 zm=(vW-vMi)/vS.z; float tl=-dot(zm,L); float sch=1.-.55*smoothstep(.3,.95,tl)*smoothstep(1.,.45,length(zm+L*tl));
    vec3 f0=mix(vec3(.045),min(alb*vec3(1.32,1.08,.98)+.02,1.),me),dif=alb*(1.-me)*(1.-tr*.35*gl)*(1.-glow*.8); vec3 F=f0+(1.-f0)*pow(1.-max(dot(hv,V),0.),5.),Fe=f0+(max(vec3(1.-ra),f0)-f0)*pow(1.-nd,4.5);
    nl*=.72+.42*nl; vec3 son=vec3(1.,.93,.82)*3.1*sch; vec3 c=(dif*mix(vec3(1.),vec3(1.05,.8,.62),exp(-dl*dl*30.)*.6)+F*min(ggx(nh,max(ra*ra,.012)),mix(16.,9.,me))*mix(.26,.42,me)+f0*me*.20)*son*nl;
    if(lack>0.) c+=son*nl*min(ggx(nh,.012),18.)*.035*lack;
    vec3 amb=mix(vec3(.050,.040,.060)+uDeep*.05,vec3(.105,.120,.165)+uRim*uRim*.03,.5+.5*n.y+.2*n.z)*.85+vec3(.12,.15,.24)*max(dot(n,normalize(vec3(.88,-.12,-.30))),0.);
    c+=dif*amb*ao; c+=Fe*umg(R,L,ra)*(me>.3?.72+.56*tR:1.)*ao*mix(1.,2.5,me)*mix(1.,sch,.6);
    // Eis, Glas, Wasser: Licht fällt hindurch und kommt gefärbt wieder heraus
    if(tr>.45) c+=alb*umg(refract(-V,n,.72),L,.35)*gl*tr*.95;
    c+=alb*pow(1.-nd,3.)*max(0.,.6-gl)*(1.-me)*(.10+.5*nl);
    if(uNah>.5){ vec3 tc=uCore-vW; float dc=length(tc); c+=(dif+f0*.5)*uCoreCol*uCoreCol*max(dot(n,tc/dc)*.8+.2,0.)*uCorePow/(1.+dc*dc*.3)*1.1; }
    float fl=pow(1.-nv,3.4); c=mix(c,lin(uLuft)*(.03+1.1*smoothstep(-.15,.6,dot(n0,L))),fl*uLK*(s==0?.7:.12));
    // Eigenlicht: schwache Töne verschwinden, nur was wirklich leuchtet, bleibt
    vec3 e=min(em,vec3(1.6)); c+=e*e*(.35+.75*min(e.r+e.g+e.b,1.))+base*base*glow*(.35+1.1*glow);
    c*=c/(c+.022); c=1.-exp(-c*1.32); c=pow(max(c,0.),vec3(.4545)); c+=base*base*glow*glow*.12;
    c=mix(c,vec3(1.35),uBlitz); gl_FragColor=vec4(c,al); }`;

const mats = new Map<Familie, THREE.ShaderMaterial>();
/** Farben ohne Stufe: für Album, Nahansicht und Fund */
export const NEUTRAL = { uRim: { value: new THREE.Color('#b8c4ff') }, uDeep: { value: new THREE.Color('#1a1440') } };
function stoff(f: Familie, w: Familie['welten'][string], b: Bau, neutral: boolean): THREE.ShaderMaterial {
  let m = mats.get(f);
  if (!m) mats.set(f, m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag(f) }));
  const c = (x: string): { value: THREE.Color } => ({ value: new THREE.Color(x) }), o = new THREE.ShaderMaterial({ transparent: true, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader });
  o.uniforms = { ...U, uN: RAUSCH, ...(neutral ? NEUTRAL : {}), uNah: { value: neutral ? 0 : 1 }, uA: c(w.f[0]), uB: c(w.f[1]), uC: c(w.f[2]), uD: c(w.f[3]), v: { value: w.v }, uMut: { value: new Int32Array([0, 0]) }, uBlitz: { value: 0 }, uSil: { value: 0 }, uLuft: c(b.luft[0]), uLK: { value: b.luft[1] }, uWC: c(b.wolke?.c ?? '#ffffff'), uWo: { value: b.wolke && !b.gross ? (b.wolke.dichte ?? 0.5) : 0 } };
  return o;
}
const RART = ['fein', 'staub', 'glatt', 'bogen', 'brocken'];
const ringMesh = (o: RingOpt): THREE.Mesh => {
  const r0 = o.r0 ?? 1.3, r1 = o.r1 ?? 1.85, m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 96, 1), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { uT: U.uT, uN: RAUSCH, a: { value: new THREE.Color(o.c) }, b: { value: new THREE.Color(o.c2) }, g: { value: new THREE.Vector4(r0, r1, RART.indexOf(o.art ?? 'fein'), o.alpha ?? 0.9) } },
    vertexShader: `varying vec3 p,w,k; void main(){ p=position; vec4 e=modelMatrix*vec4(position,1.); float g=length(modelMatrix[0].xyz); w=(e.xyz-modelMatrix[3].xyz)/g; k=normalize(mat3(modelMatrix)*vec3(0.,0.,1.)); gl_Position=projectionMatrix*viewMatrix*e; }`,
    fragmentShader: `uniform float uT; uniform vec3 a,b; uniform vec4 g; varying vec3 p,w,k; ${NOISE}${TNOISE} void main(){ float r=length(p.xy),x=(r-g.x)/(g.y-g.x),an=atan(p.y,p.x); float e=smoothstep(0.,.05,x)*smoothstep(1.,.93,x),s=0.,al=0.; vec3 c; vec4 t=tN(p.xy*.55),u=tN(p.xy*2.3+.3);
      if(g.z<.5){ s=n2(vec2(x*16.,1.))*.6+n2(vec2(x*44.,3.))*.4; al=(.35+.65*s)*smoothstep(0.,.03,abs(x-.62)); } else if(g.z<1.5){ s=n2(vec2(x*7.,an*3.-uT*.3)); al=smoothstep(.25,.75,h21(floor(vec2(x*26.,an*46.-uT*1.5)))*.7+s*.5); } else if(g.z<2.5){ s=x; al=.75; } else if(g.z<3.5){ s=n2(vec2(x*20.,2.)); al=smoothstep(.0,.25,sin(an*3.+floor(x*3.)*2.+uT*.25)); } else { vec3 z=vor(vec3(p.xy*7.,1.)); s=z.z; al=smoothstep(.04,.09,z.y)*step(.3,z.z); }
      c=mix(b,a,s); float lu=dot(c,vec3(.3,.59,.11)); c=mix(vec3(lu),c,.8); c*=c; c*=.45+.6*t.r+.4*u.g; al*=.7+.5*u.r;
      // Sonne auf dem Ring, dahinter der Schlagschatten der Welt
      vec3 L=normalize(vec3(-.62,.62,.42)); float tl=-dot(w,L),sch=1.-.93*smoothstep(1.02,.80,length(w+L*tl))*smoothstep(0.,.25,tl); c=c*(vec3(1.,.93,.82)*(.30+1.0*abs(dot(k,L)))*sch+vec3(.07,.08,.12)); c=pow(1.-exp(-c*1.15),vec3(.4545));
      gl_FragColor=vec4(c,min(1.,e*al*g.w)); }` }));
  m.rotation.set(-Math.PI / 2 + (o.neig ?? 0.35), o.dreh ?? 0.15, 0); return m;
};
const wolkenMesh = (o: WolkenOpt, neutral: boolean): THREE.Mesh => { const m = new THREE.Mesh(new THREE.SphereGeometry(o.hoehe ?? 1.06, 56, 36), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.uT, uN: RAUSCH, ...(neutral ? NEUTRAL : { uRim: U.uRim, uDeep: U.uDeep }), c: { value: new THREE.Color(o.c) }, k: { value: new THREE.Vector2(o.dichte ?? 0.5, o.streck ?? 1.8) } },
  vertexShader: `varying vec3 vP,vN,vW; void main(){ vP=normalize(position); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform float uT; uniform vec3 c,uRim,uDeep; uniform vec2 k; varying vec3 vP,vN,vW; ${TNOISE} float cl(vec3 p,float f){ vec3 q=p*vec3(1.,k.y,1.); q+=.05*sin(q.zxy*4.1+uT*.03+vec3(0.,2.,4.)); vec4 a=kug(q+vec3(uT*.004,0.,0.),.36); return smoothstep(.62-k.x*.32,.82-k.x*.32,.30+.46*mix(a.r,f,.26)); }
    void main(){ vec3 p=normalize(vP),n=normalize(vN),V=normalize(cameraPosition-vW),L=normalize(vec3(-.62,.62,.42)); float fe=kug(p.zxy*vec3(1.,1.,k.y)+uT*.002,1.3).g,a=cl(p,fe),d=dot(n,L),nl=smoothstep(-.12,.95,d+(a-cl(normalize(p+L*.05),fe))*.7)*(1.-.35*a*a+.2*a); vec3 x=c*c*(vec3(1.,.93,.82)*2.3*nl+vec3(.06,.07,.11)+uDeep*.08); x=pow(1.-exp(-x*1.1),vec3(.4545)); gl_FragColor=vec4(x,a*.94*smoothstep(.0,.3,dot(n,V))); }` })); m.renderOrder = 1; return m; };
const FART = ['steig', 'fall', 'kreis', 'glueh'];
export const funkenPunkte = (o: FunkenOpt): THREE.Points => {
  const g = new THREE.BufferGeometry(), z = new Rng(o.n * 31 + 7), a = new Float32Array(o.n * 4); for (let i = 0; i < a.length; i++) a[i] = z.next(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(o.n * 3), 3)); g.setAttribute('z', new THREE.BufferAttribute(a, 4));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ ...additive, uniforms: { uT: U.uT, a: { value: new THREE.Color(o.c) }, b: { value: new THREE.Color(o.c2 ?? o.c) }, k: { value: new THREE.Vector3(FART.indexOf(o.art), o.size ?? 1, o.r ?? 1.25) }, px: { value: 1000 } },
    vertexShader: `attribute vec4 z; uniform float uT,px; uniform vec3 a,b,k; varying vec3 c; void main(){ float t=fract(uT*(.10+.12*z.w)+z.x),w=z.y*6.283,ph=acos(1.-2.*z.z); vec3 d=vec3(sin(ph)*cos(w),cos(ph),sin(ph)*sin(w)),p; float f=sin(t*3.1416);
      if(k.x<.5) p=d*(1.02+t*(k.z-1.)*1.6)+vec3(0.,t*.35,0.); else if(k.x<1.5) p=vec3(d.x*k.z,(1.-2.*t)*1.5,d.z*k.z)+.08*sin(uT+w); else if(k.x<2.5){ float u=w+uT*(.25+.4*z.w); p=vec3(cos(u),.35*sin(u+w*3.)+.2*(z.z-.5),sin(u))*(k.z+.25*z.x); f=.8+.2*sin(uT*3.+w*9.); } else { p=d*(k.z*(.95+.2*z.x)); f=pow(.5+.5*sin(uT*(1.+z.w*2.)+w*7.),3.); }
      c=mix(a,b,z.w)*f; vec4 e=modelViewMatrix*vec4(p,1.); gl_PointSize=max(1.,(.05+.07*z.x)*k.y*length(modelMatrix[0].xyz)*px/-e.z); gl_Position=projectionMatrix*e; }`,
    fragmentShader: `varying vec3 c; void main(){ vec2 u=gl_PointCoord*2.-1.; float d=length(u); float g=exp(-d*d*9.)*(1.-smoothstep(.6,1.,d))+.28*(exp(-abs(u.x)*18.)*exp(-abs(u.y)*3.)+exp(-abs(u.y)*18.)*exp(-abs(u.x)*3.))*(1.-smoothstep(.5,1.,d)); gl_FragColor=vec4(mix(c,vec3(1.)*max(c.r,max(c.g,c.b)),g*g*.4)*g*.9,1.); }` })); m.frustumCulled = false; return m;
};
const luftMesh = (c: string, k: number): THREE.Mesh => { const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.ShaderMaterial({ ...additive, uniforms: { c: { value: new THREE.Color(c) }, k: { value: k } }, vertexShader: `varying vec2 v; void main(){ v=position.xy; vec4 e=modelViewMatrix*vec4(0.,0.,0.,1.); e.xy+=position.xy*length(modelMatrix[0].xyz); gl_Position=projectionMatrix*e; }`, fragmentShader: `uniform vec3 c; uniform float k; varying vec2 v; void main(){ float d=length(v); float g=exp(-max(d-.98,0.)*9.)*(1.-smoothstep(1.2,1.95,d)); gl_FragColor=vec4(c*g*k*(.04+.42*smoothstep(-.7,1.,dot(v/max(d,.01),normalize(vec2(-.62,.62))))),1.); }` })); m.renderOrder = -4; return m; };

/** Funken je Mutation */
const MF: Record<number, FunkenOpt> = {
  1: { n: 26, c: '#fff6d0', c2: '#ffffff', art: 'glueh', size: 2.1, r: 1.12 }, 2: { n: 30, c: '#ffd45a', c2: '#fff0b0', art: 'steig', size: 1.1 }, 3: { n: 26, c: '#d8f4ff', c2: '#ffd8f4', art: 'glueh', size: 2.6, r: 1.16 }, 4: { n: 40, c: '#ff8ae0', c2: '#7af0ff', art: 'kreis', size: 1.2, r: 1.4 },
  5: { n: 46, c: '#b06aff', c2: '#ff5ad0', art: 'kreis', size: 1.1, r: 1.35 }, 6: { n: 44, c: '#e8fbff', c2: '#a8e4ff', art: 'fall', size: 1.1, r: 1.3 }, 7: { n: 26, c: '#3af4ff', c2: '#ff4ad8', art: 'steig', size: 1 }, 8: { n: 44, c: '#ff7a2a', c2: '#ffd060', art: 'steig', size: 1.2 },
  9: { n: 40, c: '#ffa8d4', c2: '#ffe0ee', art: 'fall', size: 1.7, r: 1.35 }, 10: { n: 26, c: '#9af4ff', c2: '#c8b0ff', art: 'steig', size: 1.7 }, 11: { n: 22, c: '#ff3a70', c2: '#2af4ff', art: 'glueh', size: 1.6, r: 1.25 }, 12: { n: 34, c: '#ffe09a', c2: '#a8c0ff', art: 'glueh', size: 2.4, r: 1.35 },
};
const geos = new Map<string, { g: G; b: Bau }>();
/** Three wirft ein Shader-Programm weg, sobald kein Stoff es mehr nutzt, und übersetzt es beim nächsten Mal neu. Darum bleibt je Programm und Ort (Bild, Umlauf, Bühne) ein Stoff liegen. */
const anker = new Map<string, THREE.ShaderMaterial>();
function weg(m: THREE.ShaderMaterial, ort: number): void { const k = ort + m.fragmentShader; if (anker.has(k)) m.dispose(); else anker.set(k, m); }
/** eine Welt zum Anzeigen; fein 1 = Nahansicht, etwa 0.4 = Umlaufbahn */
export class WeltView extends THREE.Group {
  readonly dreher = new THREE.Group(); readonly netz: THREE.Mesh; private mat: THREE.ShaderMaterial; private extra: (THREE.Mesh | THREE.Points)[] = []; private mf: THREE.Points[] = [];
  readonly bau: Bau;
  constructor(readonly key: string, fam: Familie, name: string, readonly fein: number, neutral: boolean, muts: number[] = []) {
    super(); const w = fam.welten[name]!, k = key + '@' + fein; let e = geos.get(k);
    if (!e) { const b = new Bau(fein, w.v + key.length * 17); w.bau(b); e = { g: b.fertig(), b }; geos.set(k, e); if (geos.size > 90) { const o = geos.keys().next().value!; geos.get(o)!.g.dispose(); geos.delete(o); } }
    this.bau = e.b; this.mat = stoff(fam, w, e.b, neutral); this.netz = new THREE.Mesh(e.g, this.mat); this.netz.frustumCulled = false; this.dreher.add(this.netz); this.add(this.dreher); this.dreher.rotation.set(e.b.kipp, 0, e.b.neig);
    for (const r of e.b.ringe) this.plus(ringMesh(r), this.dreher);
    if (e.b.gross) { if (e.b.wolke) this.plus(wolkenMesh(e.b.wolke, neutral), this.dreher); if (e.b.luft[1] > 0) this.plus(luftMesh(...e.b.luft), this); if (e.b.funke) this.plus(funkenPunkte(e.b.funke), this); }
    this.mutation(muts);
  }
  private plus(m: THREE.Mesh | THREE.Points, an: THREE.Object3D): void { an.add(m); this.extra.push(m); }
  mutation(m: number[]): void {
    // Ringe nehmen die Farben der Mutation an
    this.bau.ringe.forEach((r, i) => { const x = this.extra[i]!.material as THREE.ShaderMaterial, q = m.length ? MF[m[0]!] : undefined; (x.uniforms.a!.value as THREE.Color).set(r.c); (x.uniforms.b!.value as THREE.Color).set(r.c2); if (q && m[0] !== 1) { (x.uniforms.a!.value as THREE.Color).lerp(new THREE.Color(q.c), 0.8); (x.uniforms.b!.value as THREE.Color).lerp(new THREE.Color(q.c2 ?? q.c), 0.55).multiplyScalar(m[0] === 5 ? 0.6 : 0.85); } });
    const u = this.mat.uniforms.uMut!.value as Int32Array; u[0] = m[0] ?? 0; u[1] = m[1] ?? 0; for (const x of this.mf) { this.remove(x); x.geometry.dispose(); weg(x.material as THREE.ShaderMaterial, this.fein); } this.mf = [];
    if (this.fein > 0.7) for (const x of m) if (MF[x]) { const f = funkenPunkte(MF[x]!); this.mf.push(f); this.add(f); }
  }
  set blitz(x: number) { this.mat.uniforms.uBlitz!.value = x; }
  set schatten(on: boolean) { this.mat.uniforms.uSil!.value = on ? 1 : 0; for (const x of [...this.extra, ...this.mf]) x.visible = !on; }
  set px(v: number) { for (const x of [...this.extra, ...this.mf]) { const u = (x.material as THREE.ShaderMaterial).uniforms.px; if (u) u.value = v; } }
  update(dt: number): void { this.netz.rotation.y += dt * this.bau.tempo; const w = this.extra.find((x) => x.renderOrder === 1); if (w) w.rotation.y += dt * (this.bau.tempo * 1.25 + 0.02); }
  free(): void { weg(this.mat, this.fein); for (const x of [...this.extra, ...this.mf]) { x.geometry.dispose(); weg(x.material as THREE.ShaderMaterial, this.fein); } }
}
