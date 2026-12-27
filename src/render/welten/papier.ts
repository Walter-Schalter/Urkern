import * as THREE from 'three';
import { type Anstrich, type Bau, doppelt, F, familie, fuege, type G, type Um, v3 } from './kit';

type P3 = [number, number, number];
/** Fläche aus zwei Laufzahlen 0..1; zu = schließt sich in dieser Richtung; außen liegt bei dv × du */
const flaeche = (nu: number, nv: number, f: (u: number, v: number) => P3, zuU = false, zuV = false): G => {
  const pos: number[] = [], idx: number[] = [], a = zuU ? nu : nu + 1, c = zuV ? nv : nv + 1; for (let i = 0; i < a; i++) for (let j = 0; j < c; j++) pos.push(...f(i / nu, j / nv));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const o = i * c + j, p = ((i + 1) % a) * c + j, k = (j + 1) % c - j; idx.push(o, o + k, p, o + k, p + k, p); } return F.netz(pos, idx);
};
/** Gefaltetes: ebene Vielecke mit scharfen Kanten, von beiden Seiten sichtbar */
const falt = (...f: P3[][]): G => { const pos: number[] = [], idx: number[] = []; for (const p of f) { const o = pos.length / 3; for (const q of p) pos.push(...q); for (let i = 1; i < p.length - 1; i++) idx.push(o, o + i, o + i + 1); } return doppelt(F.netz(pos, idx)); };
/** dasselbe Vieleck noch einmal, an der Mitte gespiegelt */
const paar = (...f: P3[][]): P3[][] => [...f, ...f.map((p) => p.map(([x, y, z]): P3 => [-x, y, z]))];
const pap = (c: string, c2 = c): Anstrich => ({ s: 'boden2', c, c2 });
const GOLD: Anstrich = { s: 'glanz', c: '#ffcf4a', c2: '#e0762a' }, WARM: Anstrich = { s: 'licht', c: '#e0a030', c2: '#d8600a' }, HOLZ: Anstrich = { s: 'holz', c: '#c8683a', c2: '#6a2428' };
const bunt = (x: number, l = 0.6): string => '#' + new THREE.Color().setHSL(((x % 1) + 1) % 1, 0.85, l).getHexString(THREE.LinearSRGBColorSpace);
/** Scherenschnitt mit etwas Dicke */
const schnitt = (p: [number, number][], tief = 0.03, loch?: [number, number][]): G => F.platte(p, tief, loch);
const wolke = (n = 14): G => schnitt(Array.from({ length: n * 4 + 1 }, (_, i): [number, number] => { const t = i / (n * 4), a = Math.PI * (1 - t), k = 0.78 + 0.22 * Math.abs(Math.sin(t * Math.PI * 4)); return [Math.cos(a) * k, Math.max(0, Math.sin(a)) * k * 0.62]; }), 0.035);
/** Buch, liegt auf der Seite; Rücken bei −x */
const buch = (b: Bau, m: THREE.Matrix4, [w, h, d]: P3, c: string, c2: string): void => {
  const an = (g: G, a: Anstrich): void => { b.teil(g.applyMatrix4(m), a); }, de: Anstrich = { s: 'matt', c, c2 }; an(F.box(w, 0.045, d), de); an(F.box(w, 0.045, d).translate(0, h - 0.045, 0), de); an(F.box(w - 0.07, h - 0.09, d - 0.1).translate(0.0, 0.045, 0), { s: 'boden' });
  an(F.zyl(h / 2, h / 2, d, b.n(18, 8)).rotateX(1.571).translate(0, 0, -d / 2).scale(0.42, 1, 1).translate(-w / 2 + 0.02, h / 2, 0), de); for (const z of [-0.36, 0.36]) an(F.zyl(h / 2 + 0.012, h / 2 + 0.012, 0.05, b.n(18, 8)).rotateX(1.571).translate(0, 0, -0.025).scale(0.42, 1, 1).translate(-w / 2 + 0.018, h / 2, z * d), GOLD);
};
/** Kranich aus Papier, Schnabel nach +z; l und r sind die Flügel */
const kranich = (): { leib: G; l: G; r: G } => {
  const flug = (s: number): G => falt([[s * 0.05, 0.16, 0.42], [s * 0.08, 0.28, 0], [s * 0.72, 0.56, -0.04], [s * 0.7, 0.46, 0.38]], [[s * 0.08, 0.28, 0], [s * 0.05, 0.16, -0.42], [s * 0.72, 0.44, -0.4], [s * 0.72, 0.56, -0.04]], [[s * 0.7, 0.46, 0.38], [s * 0.72, 0.56, -0.04], [s * 1.36, 0.34, -0.26]], [[s * 0.72, 0.56, -0.04], [s * 0.72, 0.44, -0.4], [s * 1.36, 0.34, -0.26]]);
  return { leib: falt(...paar([[0, 0.3, 0], [0, 0.12, 0.38], [0.19, 0.08, 0]], [[0, 0.3, 0], [0, 0.12, -0.38], [0.19, 0.08, 0]], [[0, -0.3, 0], [0, 0.12, 0.38], [0.19, 0.08, 0]], [[0, -0.3, 0], [0, 0.12, -0.38], [0.19, 0.08, 0]], [[0, 0.22, 0.2], [0.13, 0.02, 0.26], [0, 0.88, 0.8]], [[0, -0.1, 0.24], [0.13, 0.02, 0.26], [0, 0.88, 0.8]], [[0, 0.96, 0.8], [0.075, 0.74, 0.74], [0, 0.62, 1.2]], [[0, 0.68, 0.7], [0.075, 0.74, 0.74], [0, 0.62, 1.2]], [[0, 0.22, -0.2], [0.13, 0.02, -0.26], [0, 0.86, -0.95]], [[0, -0.1, -0.24], [0.13, 0.02, -0.26], [0, 0.86, -0.95]])), l: flug(-1), r: flug(1) };
};
/** Papierflieger, Spitze nach +z */
const flieger = (): G => falt(...paar([[0, 0.03, 1], [0.82, 0.2, -0.72], [0.09, 0.08, -0.72]], [[0, 0.03, 1], [0.09, 0.08, -0.72], [0, -0.36, -0.66]], [[0, 0.035, 1], [0.44, 0.15, -0.72], [0.09, 0.1, -0.72]]));

/** Papier: gefaltet, geschnitten, beschrieben */
export default familie({
  hoehe: `return .004*n3(p*26.);`,
  boden: `vec3 o=n*vRot; float fa=n3(p*38.); if(v<1.5){ float k=n3(p*4.); vec3 q=p+.10*vec3(n3(p*2.6),n3(p*2.6+7.),n3(p*2.6+13.)); base=mix(uB,uA,.55+.45*k); float l=abs(fract(q.y*6.5)-.5); base=mix(base,uC,(1.-smoothstep(.04,.085,l))*.8); base=mix(base,uD,(1.-smoothstep(.012,.026,abs(q.x+.34)))*.9); float s=sin(q.x*46.+3.*sin(floor(q.y*6.5)*9.+q.x*7.)),t=fract(q.y*6.5); base=mix(base,uC*.32,(1.-smoothstep(.05,.10,abs(t-.95-.0-.12*s+.22)))*step(-.28,q.x)*step(.42,h21(vec2(floor(q.x*5.),floor(q.y*6.5))))*.9); gl=.05; }
    else if(v<2.5){ base=mix(uB,uA,.6+.4*fa); float z=p.y*17.+p.x*1.5,f=fract(z); float w=step(.28,h21(vec2(floor(p.x*17.+floor(z)*3.7),floor(z)))); base=mix(base,uC,w*smoothstep(.28,.36,f)*(1.-smoothstep(.62,.70,f))*.55*step(.05,abs(p.x))); em=uD*pow(1.-nv,2.)*.15; }
    else if(v<3.5){ float l=.5+.5*sin(p.y*230.+2.*n3(p*3.)); base=mix(uB,uA,.35+.5*l*(1.-smoothstep(.3,1.2,fwidth(p.y*230.)))+.15*fa); }
    else if(v<4.5){ base=mix(uB,uA,fa); }
    else if(v<5.5){ vec2 q=p.xz; float h=n3(vec3(q*1.7+3.1,1.))*.62+n3(vec3(q*4.6,4.))*.30+.06,k=smoothstep(.485,.50,h); vec3 l=mix(uB,vec3(1.,.86,.45),smoothstep(.55,.62,h)); l=mix(l,vec3(1.,.55,.35),smoothstep(.66,.70,h)); base=mix(mix(uA*.72,uA,smoothstep(.25,.47,h)),l,k); float c=abs(fract(h*16.)-.5); base*=1.-.16*(1.-smoothstep(.04,.12,c)); base=mix(base,vec3(1.,.98,.88),(1.-smoothstep(.008,.017,abs(h-.485)))); vec2 g=abs(fract(q*2.5)-.5); base=mix(base,uC,(1.-smoothstep(.0,.02,.5-max(g.x,g.y)))*.22); base*=.94+.08*fa; }
    else if(v<6.5){ vec2 q=p.xz*9.,g=abs(fract(q)-.5); base=mix(uB,uA,.6+.4*fa); base=mix(base,uC,(1.-smoothstep(.0,.07,.5-max(g.x,g.y)))*.42); base=mix(base,uD,(1.-smoothstep(.012,.022,abs(abs(p.x)-.40+.12*p.z)))*.9); em=uC*.05; }
    else if(v<7.5){ float s=sign(p.z),l=abs(fract(p.z*13.)-.5); base=mix(uB,uA,.55+.45*fa); float w=step(.24,h21(vec2(floor(p.x*13.+floor(p.z*13.)*2.3),floor(p.z*13.)))),r=step(.12,abs(p.z))*step(abs(p.z),.82)*step(abs(p.x),1.0); base=mix(base,uC,(1.-smoothstep(.14,.24,l))*w*r*.5); base=mix(base,uD,(1.-smoothstep(.008,.02,abs(max(abs(p.x)-.14,abs(p.z))-.92)))*.8); base*=.62+.38*smoothstep(.0,.25,abs(p.z)); }
    else if(v<8.5){ float a=atan(p.z,p.x),y=p.y,f=.88+.12*sin(uT*3.1)*sin(uT*1.7),h=exp(-2.2*y*y); vec3 c=mix(uB,uA,h*nv); vec2 q=vec2(a*2.54648+.5*mod(floor(y*2.6+.5),2.),y*2.6+.5),i=floor(q),z=fract(q)-.5; float R=length(z),t=atan(z.y,z.x)+h21(i)*6.28,bl=.24+.10*cos(t*5.); float m=(1.-smoothstep(bl,bl+.03,R)); c=mix(c,uC,m*.95); c=mix(c,uA,(1.-smoothstep(.06,.09,R))); c=mix(c,uC,1.-smoothstep(.02,.05,abs(abs(y)-.62))); base=c*.55; em=c*f*(.50+.35*nv)*(.88+.12*fa); gl=.1; }
    else if(v<9.5){ float a=atan(p.z,p.x)*.159155,y=(p.y+1.12)/.86-a,t=floor(y),f=fract(y)/.756,u=(a+t)*6.28318; base=mix(uB,uA,.6+.4*n3(p*3.))*(.95+.07*fa); vec3 S=uD; float su=length(vec2((mod(u+.4,2.7)-1.35)*1.25,f-.66)); base=mix(base,S,(1.-smoothstep(.155,.17,su))); for(int i=0;i<3;i++){ float j=float(i),x=u*(1.3+.5*j)+j*7.,b=.60-.17*j+.17*n2(vec2(x*1.7,j*3.))+.16*abs(sin(x*1.1+j))-.10,d=b-f; float g=exp(-max(d,0.)*(5.+2.*j)); base=mix(base,mix(uB*1.05,uC,(.58+.21*j)*(.42+.58*g)),smoothstep(.0,.012,d)*(.25+.75*g)); } float ne=exp(-60.*pow(f-.20-.05*sin(u*2.+uT*.2),2.)); base=mix(base,uA,ne*.75); float vg=fract(u*.8),vo=(1.-smoothstep(.006,.016,abs(f-.80-.07*abs(sin(vg*52.36)))))*step(vg,.18); base=mix(base,uC,vo); float ra=min(f,1.-f); base=mix(vec3(.78,.16,.12),base,smoothstep(.045,.055,ra)); base=mix(base,vec3(1.,.76,.30),(1.-smoothstep(.006,.014,abs(ra-.06)))); em=base*.10; }
    else if(v<10.5){ vec2 q=vec2(p.x,p.z-p.y*.5)*3.6; q.x+=.5*mod(floor(q.y),2.); float m=1.,R=0.; for(int i=0;i<2;i++){ float r=floor(q.y)+float(i)-1.; vec2 z=vec2(fract(q.x+.5*(float(i)-1.))-.5,q.y-r); R=length(z); if(R<1.0&&i==0) m=R; else if(i==1&&R<.62) m=R*1.6; } float s=smoothstep(.12,.0,abs(fract(m*3.)-.5)-.18); base=mix(uB,uA,s); base=mix(base,uC,step(.9,m)*.35); base*=.95+.07*fa; em=uA*.12+uD*pow(1.-nv,2.)*.35; gl=.35; }
    else { vec3 q=p*3.+vec3(0.,uT*.06,0.); float w=n3(q+1.6*n3(q*.7)),s=pow(n3(p*34.),14.); base=mix(uB,uA,smoothstep(.35,.75,w)); base=mix(base,uC,smoothstep(.62,.85,w)*.6); em=mix(uA,uC,w)*smoothstep(.45,.85,w)*.55+vec3(1.,.95,.8)*s*9.+uD*pow(1.-nv,2.)*.7; gl=1.; }`,
  // gefärbtes Papier: Fasern, die Kanten vom Licht durchschienen
  boden2: `base=mix(vD,vC,.45+.55*n3(p*2.4))*(.93+.10*n3(p*44.)); em=vC*(.09+.12*pow(1.-nv,2.));`,
  welten: {
    knuellball: {
      f: ['#fffaf0', '#d0d8ee', '#6ab0f0', '#ff6a7a'], v: 1, bau: (b) => {
        b.neig = 0.2; b.kipp = 0.16; b.tempo = 0.26; const kn = (d: number, s: number): G => F.knolle(d, (v) => 0.87 + 0.15 * Math.abs(Math.sin(v.x * 4.1 + s + Math.sin(v.y * 3.7) * 1.4)) * Math.abs(Math.cos(v.z * 3.9 + v.y * 2.3 + s)) + 0.05 * Math.sin(v.y * 9 + v.x * 7 + s) - 0.05 * Math.abs(Math.sin(v.z * 8 + v.x * 6 - s)), true);
        b.teil(kn(b.n(12, 6), 0.6).scale(0.98, 0.94, 0.98), { s: 'boden' });
        // der Bleistift steckt quer
        const m = new THREE.Matrix4().compose(v3(-1.12, -0.86, 0.34), new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), v3(0.8, 0.62, -0.2).normalize()), v3(1, 1, 1)), st = (g: G, a: Anstrich): void => { b.teil(g.applyMatrix4(m), a); };
        st(F.zyl(0.13, 0.13, 2.05, 6).translate(0, 0.42, 0), { s: 'glanz', c: '#ffc22a', c2: '#ff7a1a' }); st(F.zyl(0.02, 0.13, 0.4, 6), { s: 'matt', c: '#ffd8a0', c2: '#e0a060' }); st(F.zyl(0.003, 0.05, 0.14, 6).translate(0, -0.02, 0), { s: 'glanz', c: '#3a3060' }); st(F.zyl(0.14, 0.14, 0.18, b.n(16, 8)).translate(0, 2.46, 0), { s: 'metall', c: '#c0e0ff', c2: '#6a8ad0' }); st(F.zyl(0.125, 0.11, 0.2, b.n(16, 8)).translate(0, 2.64, 0), { s: 'matt', c: '#ff7ab0', c2: '#e03a7a' });
        // misslungene Entwürfe
        ([[1.2, 0.5, 0.2, '#ffe07a', '#f0a040', 0.3], [1.3, -0.35, 0.15, '#ff9ab8', '#e05a9a', 2.5], [1.25, 0.1, 0.17, '#9ae0ff', '#4a90e0', 4.3]] as const).forEach(([r, y, s, c, c2, ph], i) => b.teil(kn(b.n(3, 2), i * 2).scale(s, s, s).translate(r, y, 0), { ...pap(c, c2), um: { art: 'dreh', t: 0.25, ph } }));
        for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.5, s = 0.1; b.teil(falt([[-s, 0, -s], [s, 0.03, -s], [0, 0.05, 0]], [[s, 0.03, -s], [s, -0.02, s], [0, 0.05, 0]], [[s, -0.02, s], [-s, 0.02, s], [0, 0.05, 0]]).rotateX(i).rotateZ(i * 2).translate(Math.cos(a) * 1.15, 0.75 - 0.3 * (i % 5), Math.sin(a) * 1.15), { ...pap('#fff8e8', '#c8d8f0'), um: { art: 'schweb', t: 1.1, ph: i, amp: 0.07 } }); }
      },
    },
    faltboot: {
      f: ['#fffdf4', '#d8e0f0', '#5a6a9a', '#ffd86a'], v: 2, bau: (b) => {
        b.neig = 0.12; b.kipp = 0.26; b.tempo = 0.24; const um: Um = { art: 'wiege', t: 1.3, amp: 0.1, ax: v3(0, 0, 1), piv: v3(0, -0.6, 0) };
        // das Boot aus einem Blatt Zeitung
        b.teil(falt(...[1, -1].flatMap((s): P3[][] => [[[-1.1, 0.42, 0], [-0.5, -0.22, 0], [0.5, -0.22, 0], [0, 0.18, s * 0.34]], [[1.1, 0.42, 0], [0, 0.18, s * 0.34], [0.5, -0.22, 0]], [[-1.1, 0.42, 0], [-0.5, -0.22, 0], [0, 0.18, s * 0.34]], [[-0.52, 0.12, 0], [0, 0.02, s * 0.2], [0, 0.98, 0]], [[0.52, 0.12, 0], [0, 0.02, s * 0.2], [0, 0.98, 0]]])).translate(0, 0.12, 0), { s: 'boden', um });
        b.teil(F.zyl(0.014, 0.014, 0.46, 5).translate(0, 1.05, 0), { ...HOLZ, um }); b.teil(falt([[0, 1.5, 0], [0, 1.24, 0], [0.42, 1.36, 0.05]]), { ...pap('#ff4a6a', '#d01a6a'), um });
        // Wellen als Scherenschnitt, jede Lage läuft anders
        const L: [number, number, number, string, string][] = [[0.52, 0.02, 7, '#7af0e8', '#3ac0e0'], [0.78, -0.1, 9, '#3ac8f0', '#2a8ae0'], [1.02, -0.26, 11, '#3a98f0', '#2a5ad8'], [1.24, -0.46, 13, '#3a68e0', '#3a2ab8']];
        for (const [r, y, k, c, c2] of L) { const i = L.findIndex((x) => x[0] === r), w = (a: number): number => Math.pow(0.5 + 0.5 * Math.sin(a * k), 0.7); for (const f of [0, 1]) b.teil(doppelt(flaeche(b.n(k * 9, k * 4), f ? 1 : 2, (u, t) => { const a = u * 6.283, h = y + 0.2 * w(a) - 0.09, v = f ? 0.82 + 0.18 * t : t, q = r * (0.8 + 0.2 * v) + f * 0.012; return [Math.cos(a) * q, -0.86 + (h + 0.86) * v, Math.sin(a) * q]; }, true)), { ...(f ? pap('#f4ffff', '#c0f0ff') : pap(c, c2)), um: { art: 'dreh', t: (i % 2 ? -1 : 1) * 0.16 } }); }
        b.teil(F.dreh([[0, -1.12], [0.5, -1.05], [0.86, -0.92], [1.0, -0.78], [0.4, -0.8]], b.n(44, 20)), pap('#3a3ac0', '#2a1a80'));
        // Sonne und Wolken am Faden
        b.teil(schnitt(Array.from({ length: 24 }, (_, i): [number, number] => { const a = (i / 24) * 6.283, r = i % 2 ? 0.2 : 0.28; return [Math.cos(a) * r, Math.sin(a) * r]; })).rotateY(0.3).translate(-1.02, 1.05, -0.2), { ...pap('#ffd84a', '#ff9a2a'), um: { art: 'wiege', t: 0.8, amp: 0.1, ax: v3(0, 0, 1), piv: v3(-1, 1.6, 0) } }); for (const [x, y, z, s] of [[0.95, 1.0, -0.35, 0.36], [-0.65, 0.9, 0.55, 0.24], [0.7, 0.62, 0.7, 0.2]] as const) b.teil(wolke().scale(s, s, 1).translate(x, y, z), { ...pap('#ffffff', '#d0e8ff'), um: { art: 'schweb', t: 0.9, ph: x * 4, amp: 0.05 } });
      },
    },
    buecherturm: {
      f: ['#fff6dc', '#dcb888', '#ffffff', '#ffffff'], v: 3, bau: (b) => {
        b.neig = 0.08; b.kipp = 0.24; b.tempo = 0.28; const B: [number, number, number, number, string, string][] = [[1.55, 0.36, 1.15, 0.2, '#e8344a', '#a01a5a'], [1.35, 0.3, 1.0, 2.6, '#2a8ae8', '#2a3ac0'], [1.42, 0.38, 0.98, -0.5, '#ffb02a', '#f0601a'], [1.15, 0.26, 0.88, 1.5, '#28b878', '#0a6a7a'], [1.12, 0.34, 0.84, 3.6, '#a04ae0', '#5a1aa8'], [0.95, 0.24, 0.74, 0.5, '#ff6a9a', '#d02a7a']]; let y = -1.28;
        B.forEach(([w, h, d, r, c, c2], i) => {
          const m = new THREE.Matrix4().makeRotationY(r).setPosition(0.05 * Math.sin(i * 2.3), y, 0.05 * Math.cos(i * 3)); buch(b, m, [w, h, d], c, c2);
          // im Buchrücken wohnt jemand
          for (const z of i ? [-0.17, 0, 0.17] : [-0.22, 0.22]) b.teil(F.box(0.03, h * 0.42, 0.1).translate(-w / 2 - h * 0.2, h * 0.28, z * d).applyMatrix4(m), WARM); if (!i) { b.teil(F.box(0.05, 0.27, 0.17).translate(-w / 2 - h * 0.2, 0.0, 0).applyMatrix4(m), HOLZ); b.teil(F.kugel(0.02, 1).translate(-w / 2 - h * 0.2 - 0.03, 0.13, 0.05).applyMatrix4(m), GOLD); }
          if (i % 2) b.teil(F.platte([[0, 0], [0.09, 0], [0.09, -0.34], [0.045, -0.28], [0, -0.34]], 0.012).rotateY(1.571).translate(w / 2 - 0.02, h * 0.5, 0.1).applyMatrix4(m), pap(['', '#ffd84a', '', '#ff5a7a', '', '#5ae0ff'][i]!)); y += h;
        });
        // ein aufgeschlagenes Buch als Dach, mit Schornstein
        for (const s of [1, -1]) { b.teil(F.box(0.72, 0.045, 0.98).translate(s * 0.35, 0, 0).rotateZ(-s * 0.72).translate(0, y + 0.52, 0).rotateY(0.5), { s: 'matt', c: '#2ac8c0', c2: '#1a6ac0' }); b.teil(F.box(0.66, 0.1, 0.88).translate(s * 0.34, -0.1, 0).rotateZ(-s * 0.72).translate(0, y + 0.52, 0).rotateY(0.5), { s: 'boden' }); } b.teil(falt([[-0.44, 0, 0], [0.44, 0, 0], [0, 0.42, 0]]).translate(0, y, 0.3).rotateY(0.5), pap('#ffe8b0', '#ffc880')); b.teil(falt([[-0.44, 0, 0], [0.44, 0, 0], [0, 0.42, 0]]).translate(0, y, -0.3).rotateY(0.5), pap('#ffe8b0', '#ffc880')); for (const z of [0.31, -0.31]) b.teil(F.zyl(0.09, 0.09, 0.02, b.n(16, 8)).rotateX(1.571).translate(0, y + 0.18, z).rotateY(0.5), WARM);
        b.teil(F.box(0.12, 0.3, 0.12).translate(0.32, y + 0.3, -0.1).rotateY(0.5), { s: 'matt', c: '#ff7a5a', c2: '#c03a4a' }); for (let i = 0; i < 5; i++) { const s = 0.09 + 0.02 * i, a = i * 1.1; b.teil(falt([[-s, 0, -s * 0.7], [0, 0.03, -s * 0.7], [0, 0, s * 0.7], [-s, -0.03, s * 0.7]], [[0, 0.03, -s * 0.7], [s, 0, -s * 0.7], [s, -0.03, s * 0.7], [0, 0, s * 0.7]]).rotateZ(i * 0.7).rotateY(a).translate(0.3 + 0.12 * Math.cos(a) + i * 0.09, y + 0.72 + i * 0.13, -0.24 + 0.1 * Math.sin(a)), { ...pap('#fffaf0', '#f0d8b0'), um: { art: 'schweb', t: 1.4, ph: i, amp: 0.05 } }); }
      },
    },
    windrad: {
      f: ['#ffffff', '#ffffff', '#ffffff', '#ffffff'], v: 4, bau: (b) => {
        b.neig = 0.14; b.kipp = 0.06; b.tempo = 0.24;
        const rad = (o: P3, R: number, k: number, far: [string, string][], t: number, ry: number): void => {
          const M = v3(...o), ax = v3(Math.sin(ry), 0, Math.cos(ry)), um: Um = { art: 'dreh', t, ax, piv: M }, q = (g: G): G => g.rotateY(ry).translate(...o), w = 6.283 / k, bl = (d: number): G => flaeche(b.n(6, 3), b.n(10, 5), (e, t): P3 => { const s = d ? 1 - e : e, g = 0.6 * Math.pow(Math.sin(Math.PI * t), 0.85), l = s * (1 - t); return [(Math.cos(w) * g + l) * R, Math.sin(w) * g * R, (0.21 * (1 - Math.cos(Math.PI * t)) + 0.03) * R]; });
          for (const s of [0, 1]) for (let i = 0; i < k; i++) { const [c, c2] = far[i % far.length]!; for (const d of [0, 1]) b.teil(q(bl(d).rotateZ(i * w).rotateY(s * 3.1416)), { ...(d ? pap(c, c2) : pap('#fff4dc', c)), um }); } for (const s of [1, -1]) { b.teil(q(F.stern(k, 0.6, 0.02).scale(0.17 * R, 0.17 * R, 1).translate(0, 0, s * 0.33 * R)), { ...pap('#fff4d0', '#ffd86a'), um }); b.teil(q(F.kugel(0.075 * R, b.n(3, 1)).translate(0, 0, s * 0.35 * R)), { s: 'glanz', c: '#ff3a6a', c2: '#a01a8a', um }); }
          b.teil(F.rohr([M, v3(o[0] * 0.75, o[1] - 0.45 * R, o[2] * 0.7), v3(o[0] * 0.2, -0.85, o[2] * 0.2), v3(0, -1.5, 0)], 0.038, b.n(22, 9), b.n(8, 5)), { s: 'streifen', c: '#fff8f0', c2: '#ff6a8a' });
        };
        rad([0.05, 0.42, 0.1], 1.05, 6, [['#ff3a5a', '#e01a7a'], ['#ffc82a', '#ff8a1a'], ['#2ac8e8', '#2a6ae0']], 0.9, 0.0); rad([-0.92, -0.32, 0.38], 0.55, 4, [['#8a5af0', '#5a2ac8'], ['#ff9ad0', '#f04a9a']], -1.3, -0.35); rad([0.9, -0.42, 0.42], 0.5, 4, [['#4ad88a', '#1a9a8a'], ['#fff070', '#f0b02a']], 1.5, 0.4);
        // Schleife am Stiel und Wind aus Seidenpapier
        for (const s of [1, -1]) { b.teil(F.kugel(1, b.n(3, 1)).scale(0.2, 0.11, 0.06).rotateZ(s * 0.5).translate(s * 0.18, -0.98, 0.05), { s: 'glanz', c: '#ffc82a', c2: '#ff7a1a' }); b.teil(falt([[0, -0.98, 0.06], [s * 0.1, -1.0, 0.06], [s * 0.3, -1.38, 0.1], [s * 0.17, -1.4, 0.08]]), pap('#ffc82a', '#ff8a1a')); } b.teil(F.kugel(0.07, b.n(3, 1)).translate(0, -0.98, 0.07), { s: 'glanz', c: '#ff8a1a' });
        for (let i = 0; i < 12; i++) { const a = i * 2.4; b.teil(falt([[-0.06, 0, 0], [0, 0.04, 0.02], [0.06, 0, 0], [0, -0.04, 0.02]]).rotateX(i).rotateZ(i * 2).translate(Math.cos(a) * (1.1 + 0.2 * (i % 3)), -0.8 + 0.17 * i, Math.sin(a) * 0.9), { ...pap(bunt(i * 0.17)), um: { art: 'dreh', t: 0.3, ph: 0 } }); }
      },
    },
    faltkarte: {
      f: ['#3ac0e8', '#8ad86a', '#2a3a8a', '#ff3a4a'], v: 5, bau: (b) => {
        b.neig = 0.16; b.kipp = 0.62; b.tempo = 0.22; const N = 8, W = 1.32, D = 0.92, y = (x: number): number => { const q = ((x + W) / (2 * W)) * N, i = Math.floor(q), f = q - i; return (i % 2 ? 1 - f : f) * 0.3 - 0.16 + 0.12 * Math.cos(x * 1.5); }, X = (i: number): number => -W + (i * 2 * W) / N;
        const pos: P3[][] = []; for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) { const x0 = X(i), x1 = X(i + 1), z0 = -D + (j * 2 * D) / 3, z1 = z0 + (2 * D) / 3, e = (z: number): number => 0.05 * Math.sin(z * 5.1); pos.push([[x0, y(x0 + 1e-4) + e(z0), z0], [x0, y(x0 + 1e-4) + e(z1), z1], [x1, y(x1 - 1e-4) + e(z1), z1], [x1, y(x1 - 1e-4) + e(z0), z0]]); } b.teil(falt(...pos), { s: 'boden' });
        const au = (x: number, z: number): number => y(x) + 0.05 * Math.sin(z * 5.1);
        // Papierberge, Bäumchen und ein Boot steigen aus der Karte
        for (const [x, z, s] of [[-0.62, -0.42, 0.56], [-0.98, -0.22, 0.38], [-0.3, -0.62, 0.4]] as const) { const h = au(x, z) - 0.06, k = 5; b.teil(falt(...Array.from({ length: k }, (_, i): P3[] => { const a = (i / k) * 6.283, c = ((i + 1) / k) * 6.283; return [[x + Math.cos(a) * s * 0.55, h, z + Math.sin(a) * s * 0.55], [x + Math.cos(c) * s * 0.55, h, z + Math.sin(c) * s * 0.55], [x, h + s, z]]; })), pap('#ff9a5a', '#d84a6a')); b.teil(falt(...Array.from({ length: k }, (_, i): P3[] => { const a = (i / k) * 6.283, c = ((i + 1) / k) * 6.283, r = s * 0.23; return [[x + Math.cos(a) * r, h + s * (0.58 + 0.08 * (i % 2)), z + Math.sin(a) * r], [x + Math.cos(c) * r, h + s * (0.58 + 0.08 * ((i + 1) % 2)), z + Math.sin(c) * r], [x, h + s * 1.03, z]]; })), pap('#ffffff', '#ffe0f0')); }
        for (const [x, z, s] of [[0.42, -0.6, 0.26], [0.62, -0.42, 0.32], [0.82, -0.62, 0.24], [0.24, -0.4, 0.2]] as const) for (const r of [0, 1.571]) b.teil(falt([[-s * 0.45, 0.1 * s, 0], [s * 0.45, 0.1 * s, 0], [0, s * 1.35, 0]]).rotateY(r).translate(x, au(x, z), z), pap('#4ad87a', '#1a8a6a'));
        // gestrichelte Reise bis zum Kreuz
        const w = new THREE.CatmullRomCurve3([v3(-1.05, 0, 0.62), v3(-0.6, 0, 0.3), v3(-0.15, 0, 0.6), v3(0.2, 0, 0.05), v3(0.62, 0, 0.14), v3(0.86, 0, 0.5)]); for (let i = 0; i < 17; i++) { const o = w.getPointAt(i / 17), t = w.getTangentAt(i / 17); b.teil(F.box(0.085, 0.02, 0.035).rotateY(Math.atan2(-t.z, t.x)).translate(o.x, au(o.x, o.z) + 0.02, o.z), { s: 'matt', c: '#ff3a4a' }); } for (const s of [1, -1]) b.teil(F.box(0.32, 0.03, 0.07).rotateY(s * 0.785).translate(0.95, au(0.95, 0.6) + 0.04, 0.6), { s: 'matt', c: '#ff2a4a', c2: '#c01a4a' });
        for (const [x, z, c, c2, s] of [[-1.05, 0.62, '#ff4a5a', '#a01a5a', 1], [0.95, 0.6, '#ffc02a', '#e0601a', 1.35], [0.2, 0.05, '#5a6aff', '#2a1ab0', 0.8]] as const) { const h = au(x, z), um: Um = { art: 'schweb', t: 1.8, ph: x * 3, amp: 0.04 }; b.teil(F.zyl(0.005, 0.03 * s, 0.4 * s, b.n(8, 5)).translate(x, h, z), { s: 'metall', c: '#e8f0ff', c2: '#8a9ad0', um }); b.teil(F.kugel(0.13 * s, b.n(5, 2)).translate(x, h + 0.5 * s, z), { s: 'glanz', c, c2, um }); }
        // Windrose
        b.teil(F.stern(4, 0.26, 0.04).scale(0.3, 0.3, 1).rotateX(-1.571).translate(-0.05, au(-0.05, 0) + 0.7, 0.05), { ...GOLD, um: { art: 'dreh', t: 0.5, piv: v3(-0.05, 0, 0.05) } }); b.teil(F.stern(4, 0.3, 0.05).scale(0.19, 0.19, 1).rotateZ(0.785).rotateX(-1.571).translate(-0.05, au(-0.05, 0) + 0.7, 0.05), { ...pap('#ff5a6a', '#c02a6a'), um: { art: 'dreh', t: 0.5, piv: v3(-0.05, 0, 0.05) } });
      },
    },
    gleitflug: {
      f: ['#ffffff', '#dce6fa', '#5a9af0', '#ff5a7a'], v: 6, bau: (b) => {
        b.neig = 0.2; b.kipp = 0.24; b.tempo = 0.26; const wip: Um = { art: 'wiege', t: 1.1, amp: 0.12, ax: v3(0, 0, 1), piv: v3(0, 0, 0) };
        b.teil(flieger().scale(1.22, 1.35, 1.2).rotateZ(-0.42).rotateX(-0.3).translate(0, 0.02, 0), { s: 'boden', um: wip });
        // die Flugbahn mit Looping, gestrichelt
        const bahn = new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * 6.283, l = Math.exp(-((a - 4.4) ** 2) * 9), k = (a - 4.4) * 3.4; return v3(Math.cos(a + 0.42 * l * Math.sin(k * 1.9)) * 1.42, -0.28 + 0.12 * Math.sin(a * 2) + l * 0.95, Math.sin(a + 0.42 * l * Math.sin(k * 1.9)) * 1.42); }), true), n = b.n(54, 30); for (let i = 0; i < n; i++) if (i % 3) { const o = bahn.getPointAt(i / n), t = bahn.getTangentAt(i / n); b.teil(F.stelle(F.box(0.026, 0.12, 0.026).translate(0, -0.06, 0), o, t), { s: 'licht', c: '#8ab8e8', c2: '#5a80e0' }); }
        // die Klasse fliegt mit
        [['#ff4a6a', '#d01a7a'], ['#ffc02a', '#ff7a1a'], ['#3ad890', '#1a90a0'], ['#a06aff', '#5a2ae0'], ['#ff8a4a', '#e03a5a']].forEach(([c, c2], i) => { const u = [0.02, 0.17, 0.34, 0.5, 0.85][i]!, o = bahn.getPointAt(u), t = bahn.getTangentAt(u), g = flieger().scale(0.3, 0.34, 0.32); b.teil(g.applyMatrix4(new THREE.Matrix4().compose(o, new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(t, v3(0, 0, 0), v3(-o.x * 0.5, 1, -o.z * 0.5))), v3(1, 1, 1))), { ...pap(c!, c2), um: { art: 'schweb', t: 1.6, ph: i * 1.7, amp: 0.05 } }); });
        for (const [x, y, z, s, r] of [[-0.95, 0.6, 0.35, 0.36, -0.9], [0.85, 0.72, -0.4, 0.42, 0.5], [0.3, -0.95, 0.5, 0.4, 0.2], [-0.5, -0.8, -0.7, 0.3, 1.3]] as const) b.teil(wolke().scale(s, s, 1).rotateY(r).translate(x, y, z), { ...pap('#ffffff', '#b8dcff'), um: { art: 'schweb', t: 0.8, ph: x * 5, amp: 0.05 } });
      },
    },
    aufklappland: {
      f: ['#fff8e6', '#f0d8b4', '#8a7aa8', '#e0a040'], v: 7, bau: (b) => {
        b.neig = 0.12; b.kipp = 0.4; b.tempo = 0.24; const Y = -0.62, st = (g: G, z: number, a: Anstrich, x = 0, y = 0): void => { b.teil(g.translate(x, Y + y, z), a); };
        // Buch, der Falz läuft quer
        for (const s of [1, -1]) { b.teil(flaeche(b.n(14, 6), 1, (u, v): P3 => [(s > 0 ? v : 1 - v) * 2.3 - 1.15, Y - 0.06 + 0.1 * Math.sin(Math.pow(u, 0.6) * 3.0), s * u * 1.02]), { s: 'boden' }); b.teil(F.box(2.28, 0.1, 1.0).translate(0, Y - 0.16, s * 0.51), pap('#f8e4c0', '#d8b080')); b.teil(F.box(2.42, 0.045, 1.08).translate(0, Y - 0.21, s * 0.54), { s: 'matt', c: '#d82a5a', c2: '#7a1a7a' }); } b.teil(F.zyl(0.06, 0.06, 2.42, b.n(10, 6)).rotateZ(1.571).translate(1.21, Y - 0.18, 0), GOLD);
        // Berge, Schloss, Hecke: Lagen aus Karton
        const zack = (p: number[], b0 = 0): [number, number][] => [[-1, b0], ...p.map((h, i): [number, number] => [-1 + (2 * i) / (p.length - 1), h]), [1, b0]];
        st(schnitt(zack([0.12, 0.5, 0.34, 0.82, 0.5, 0.95, 0.42, 0.66, 0.15]), 0.03).scale(1.02, 1, 1), -0.62, pap('#8a7af0', '#5a3ac0')); st(schnitt(zack([0.05, 0.3, 0.2, 0.48, 0.28, 0.4, 0.24, 0.5, 0.1]), 0.03).scale(1.04, 1, 1), -0.4, pap('#c08af8', '#8a4ae0'));
        const turm = (x: number, w: number, h: number, z: number, c: string, c2: string): void => { st(F.box(w, h, w * 0.7), z, pap(c, c2), x); st(falt(...Array.from({ length: 4 }, (_, i): P3[] => { const a = i * 1.571 + 0.785, d = a + 1.571, r = w * 0.92; return [[Math.cos(a) * r, 0, Math.sin(a) * r * 0.8], [Math.cos(d) * r, 0, Math.sin(d) * r * 0.8], [0, w * 1.9, 0]]; })), z, pap('#ff4a7a', '#c01a7a'), x, h); st(F.box(w * 0.3, w * 0.55, w * 0.74), z, WARM, x, h * 0.62); st(F.zyl(0.008, 0.008, 0.2, 4), z, GOLD, x, h + w * 1.8); st(falt([[0, 0, 0], [0, 0.11, 0], [0.17, 0.05, 0.02]]), z, pap('#ffd84a', '#ffa02a'), x, h + w * 1.8 + 0.08); };
        turm(0, 0.3, 1.02, -0.14, '#ffe0ec', '#ffb0d0'); turm(-0.36, 0.22, 0.72, -0.1, '#fff0e0', '#ffc8b0'); turm(0.36, 0.22, 0.8, -0.1, '#fff0e0', '#ffc8b0'); st(schnitt([[-0.62, 0], [-0.62, 0.4], ...Array.from({ length: 12 }, (_, i): [number, number] => [-0.62 + ((i + 0.5) * 1.24) / 12, i % 2 ? 0.4 : 0.48]), [0.62, 0.4], [0.62, 0]], 0.05), 0.06, pap('#ffd0e0', '#ff9ac0')); st(schnitt([[-0.13, 0], [-0.13, 0.18], [-0.08, 0.27], [0, 0.31], [0.08, 0.27], [0.13, 0.18], [0.13, 0]], 0.03), 0.1, pap('#8a2a6a', '#5a1a5a'));
        st(schnitt(zack([0.12, 0.2, 0.13, 0.24, 0.14, 0.08, 0.13, 0.22, 0.14, 0.2, 0.1]), 0.03).scale(1.05, 1, 1), 0.42, pap('#5ad87a', '#1a9a7a')); for (const [x, z, h, c, c2] of [[-0.82, 0.3, 0.62, '#3ac86a', '#0a7a6a'], [0.82, 0.3, 0.7, '#3ac86a', '#0a7a6a'], [-0.98, 0.56, 0.42, '#8ae04a', '#2a9a4a'], [0.62, 0.6, 0.36, '#8ae04a', '#2a9a4a'], [0.98, 0.62, 0.46, '#ffb03a', '#f0602a']] as const) { st(F.box(0.05, 0.12, 0.03), z, HOLZ, x); st(schnitt([[-0.3, 0.1], [0.3, 0.1], [0.12, 0.42], [0.22, 0.42], [0, 1], [-0.22, 0.42], [-0.12, 0.42]], 0.03).scale(h * 0.75, h, 1), z, pap(c, c2), x); st(schnitt([[-0.3, 0.1], [0.3, 0.1], [0.12, 0.42], [0.22, 0.42], [0, 1], [-0.22, 0.42], [-0.12, 0.42]], 0.03).scale(h * 0.75, h, 1).rotateY(1.571), z, pap(c, c2), x); }
        // Sonne und Wolken an Papierstreifen
        const so: Um = { art: 'wiege', t: 0.9, amp: 0.08, ax: v3(0, 0, 1), piv: v3(-0.72, Y, -0.5) }; b.teil(schnitt([[-0.02, 0], [0.02, 0], [0.02, 1.3], [-0.02, 1.3]], 0.015).translate(-0.72, Y, -0.5), { ...pap('#fff0c0'), um: so }); b.teil(schnitt(Array.from({ length: 28 }, (_, i): [number, number] => { const a = (i / 28) * 6.283, r = i % 2 ? 0.2 : 0.32; return [Math.cos(a) * r, Math.sin(a) * r]; }), 0.03).translate(-0.72, Y + 1.36, -0.5), { ...pap('#ffd23a', '#ff8a1a'), um: so }); b.teil(F.zyl(0.17, 0.17, 0.07, b.n(20, 10)).rotateX(1.571).translate(-0.72, Y + 1.36, -0.535), { ...pap('#ffec8a', '#ffc83a'), um: so });
        for (const [x, y, z, s] of [[0.66, 1.3, -0.4, 0.4], [0.28, 1.55, -0.6, 0.28], [-0.5, 1.12, 0.12, 0.24]] as const) { const um: Um = { art: 'schweb', t: 0.8, ph: x * 5, amp: 0.04 }; b.teil(schnitt([[-0.014, 0], [0.014, 0], [0.014, y], [-0.014, y]], 0.012).translate(x, Y, z), { ...pap('#ffffff'), um }); b.teil(wolke().scale(s, s, 1).translate(x, Y + y, z), { ...pap('#ffffff', '#c8e4ff'), um }); }
      },
    },
    lampionfest: {
      f: ['#ffb03a', '#e0203a', '#8a0a3a', '#ffe08a'], v: 8, bau: (b) => {
        b.neig = 0.08; b.kipp = 0.1; b.tempo = 0.22; const wi: Um = { art: 'wiege', t: 1, amp: 0.07, ax: v3(0, 0, 1), piv: v3(0, 1.4, 0) }, R = 14;
        // der große Lampion aus Reispapier über Drahtreifen
        b.teil(flaeche(b.n(56, 24), b.n(R * 5, 18), (u, t): P3 => { const a = u * 6.283, y = t * 2 - 1, r = 0.97 * Math.pow(1 - Math.pow(Math.abs(y), 2.6) * 0.82, 0.62) * (1 - 0.028 * Math.cos(t * R * 6.283)); return [Math.cos(a) * r, y * 0.86, Math.sin(a) * r]; }, true), { s: 'boden', um: wi });
        for (const s of [1, -1]) { b.teil(F.dreh(s > 0 ? [[0.36, 0], [0.38, 0.12], [0.24, 0.17], [0, 0.17]] : [[0, -0.17], [0.24, -0.17], [0.38, -0.12], [0.36, 0]], b.n(32, 12)).translate(0, s * 0.83, 0), { s: 'glanz', c: '#4a1a5a', c2: '#2a0a3a', um: wi }); b.teil(F.reif(0.38, 0.03, b.n(32, 12)).translate(0, s * 0.94, 0), { ...GOLD, um: wi }); }
        b.teil(F.reif(0.12, 0.026, b.n(18, 9)).rotateX(1.571).translate(0, 1.12, 0), { ...GOLD, um: wi }); b.teil(F.kugel(0.095, b.n(4, 2)).translate(0, -1.08, 0), { s: 'glanz', c: '#2ad8a8', c2: '#0a6a8a', um: wi }); b.teil(F.kegel(0.1, 0.12, 10).translate(0, -1.27, 0), { ...GOLD, um: wi }); for (let i = 0; i < b.n(14, 7); i++) { const a = i * 2.4, r = 0.03 + 0.05 * ((i * 5) % 4) / 3; b.teil(F.zyl(0.012, 0.012, 0.42, 4).rotateX(0.1).rotateY(a).translate(Math.cos(a) * r, -1.68, Math.sin(a) * r), { s: 'matt', c: '#ff3a5a', c2: '#ffb03a', um: wi }); }
        // Girlande mit kleinen Laternen
        const N = 9, ho = (a: number): number => 0.62 - 0.2 * Math.abs(Math.sin((a * N) / 2)); b.teil(F.rohr(Array.from({ length: N * 6 }, (_, i) => { const a = (i / (N * 6)) * 6.283; return v3(Math.cos(a) * 1.42, ho(a), Math.sin(a) * 1.42); }), 0.013, b.n(130, 60), 4, true), { s: 'matt', c: '#ffd86a', c2: '#e08a3a' });
        for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * 6.283, o = v3(Math.cos(a) * 1.42, ho(a), Math.sin(a) * 1.42), um: Um = { art: 'wiege', t: 1.5, ph: i * 1.3, amp: 0.2, ax: v3(Math.cos(a), 0, Math.sin(a)), piv: o }, [c, c2] = [['#e0a030', '#d8500a'], ['#d8407a', '#a01a8a'], ['#38b8c8', '#1a5ad0'], ['#58c860', '#0a8a6a'], ['#9a5ae0', '#4a1ac0']][i % 5]!, li: Anstrich = { s: 'licht', c, c2, um }, n = b.n(14, 8), l = o.y - 0.42;
          const g = i % 3 === 0 ? F.dreh([[0.07, -0.13], [0.16, -0.08], [0.18, 0], [0.16, 0.08], [0.07, 0.13]], n) : i % 3 === 1 ? F.zyl(0.11, 0.11, 0.32, n).translate(0, -0.16, 0) : F.gem(6, 0.34, 0.17).translate(0, -0.17, 0); b.teil(g.translate(o.x, l, o.z), li); b.teil(F.zyl(0.006, 0.006, 0.28, 4).translate(o.x, l + 0.13, o.z), { ...GOLD, um }); for (const s of [1, -1]) b.teil(F.zyl(0.075, 0.075, 0.035, n).translate(o.x, l + s * 0.15 - 0.017, o.z), { s: 'glanz', c: '#3a1a4a', um }); b.teil(F.kegel(0.035, 0.16, 6).translate(o.x, l - 0.34, o.z), { s: 'matt', c, c2: '#ffe08a', um }); }
        b.funken({ n: 46, c: '#ffd070', c2: '#ff7a5a', art: 'steig', size: 1.5, r: 1.3 });
      },
    },
    bildrolle: {
      f: ['#fff6e2', '#e8d8c0', '#2a2850', '#e8362a'], v: 9, bau: (b) => {
        b.neig = 0.14; b.kipp = 0.2; b.tempo = 0.3; const H = 0.65, T0 = -0.44, T1 = 1.5, P = 0.86, R = 1.04, wo = (t: number, v: number, d = 0): P3 => { const a = t * 6.283, r = R + d + 0.03 * Math.sin(t * 17); return [Math.cos(a) * r, -1.12 + P * t + v * H, Math.sin(a) * r]; };
        // ein Bild ohne Ende, im Kreis gemalt; die Rückseite ist Goldpapier
        b.teil(flaeche(b.n(150, 56), 2, (u, v) => wo(T0 + (T1 - T0) * u, v, 0.006)), { s: 'boden' }); b.teil(flaeche(b.n(150, 56), 2, (u, v) => wo(T0 + (T1 - T0) * u, 1 - v, -0.006)), pap('#e0a050', '#b0603a'));
        for (const t of [T0, T1]) { const [x, y, z] = wo(t, 0), n = b.n(20, 9); b.teil(F.zyl(0.105, 0.105, H, n).translate(x, y, z), pap('#fff0d0', '#e0c090')); b.teil(F.zyl(0.055, 0.055, H + 0.3, n).translate(x, y - 0.15, z), HOLZ); for (const s of [-0.19, H + 0.19]) { b.teil(F.kugel(0.085, b.n(4, 2)).translate(x, y + s, z), { s: 'glanz', c: '#ff4a3a', c2: '#8a1a2a' }); b.teil(F.zyl(0.085, 0.085, 0.035, n).translate(x, y + s * 0.92 - 0.017 + 0.02, z), GOLD); } }
        // in der Mitte: Tuscheberge und eine rote Sonne
        b.teil(F.kugel(0.36, b.n(9, 4)).translate(0, 0.5, 0), { s: 'licht', c: '#d8402a', c2: '#c0102a', um: { art: 'schweb', t: 0.7, amp: 0.06 } }); const be = (x: number, z: number, r: number, h: number, c: string, c2: string): void => { b.teil(F.knolle(b.n(7, 3), (v) => 0.72 + 0.28 * Math.abs(Math.sin(v.x * 5 + x * 9) * Math.cos(v.z * 5 + v.y * 2)), true).scale(r, h, r).translate(x, -0.55, z), { s: 'fels', c, c2 }); }; be(0, 0, 0.42, 0.78, '#7a80c8', '#2a2a6a'); be(-0.34, 0.2, 0.3, 0.46, '#9aa8e0', '#3a3a88'); be(0.34, 0.12, 0.28, 0.56, '#8a94d4', '#32327a'); be(0.05, -0.34, 0.3, 0.42, '#a8b4e8', '#44449a');
        for (let i = 0; i < 4; i++) { const a = i * 1.7; b.teil(wolke().scale(0.34, 0.26, 1).rotateY(1.571 - a).translate(Math.cos(a) * 0.55, -0.62 + 0.3 * i, Math.sin(a) * 0.55), { ...pap('#ffffff', '#ffe0d0'), um: { art: 'dreh', t: 0.25 } }); } for (let i = 0; i < 7; i++) { const a = i * 0.9, r = 0.62; b.teil(falt(...paar([[0, 0, 0.05], [0, 0, -0.05], [0.13, 0.06, -0.02]])).rotateY(-a).translate(Math.cos(a) * r, 0.75 + 0.06 * (i % 3), Math.sin(a) * r), { ...pap('#fffaf0'), um: { art: 'dreh', t: 0.45 } }); }
        b.funken({ n: 44, c: '#ffc8d0', c2: '#ffe8c0', art: 'fall', size: 1.7, r: 1.35 });
      },
    },
    kranichtanz: {
      f: ['#ffd878', '#d8143a', '#ff8a2a', '#ff9a3a'], v: 10, bau: (b) => {
        b.neig = 0.12; b.kipp = 0.2; b.tempo = 0.26; const k = kranich(), S = 1.25, gr = (g: G): G => g.scale(S, S, S).translate(0, 0.12, -0.06);
        b.teil(gr(k.leib), { s: 'boden' }); for (const s of [1, -1]) b.teil(gr(s > 0 ? k.r : k.l), { s: 'boden', um: { art: 'wiege', t: 1.9, ph: s > 0 ? 0 : 3.1416, amp: 0.3, ax: v3(0, 0, 1), piv: v3(s * 0.07, 0.4, 0) } });
        // tausend sind es nicht ganz, aber sie steigen im Wirbel auf
        const N = b.gross ? 26 : 18, wi = (t: number): P3 => { const a = t * 6.283 * 2.6, r = 0.16 + 1.26 * Math.pow(t, 0.8); return [Math.cos(a) * r, -1.36 + 1.08 * t, Math.sin(a) * r]; };
        for (let i = 0; i < N; i++) { const t = Math.pow((i + 0.6) / N, 0.72), [x, y, z] = wi(t), s = 0.1 + 0.17 * t, q = kranich(), f = 0.4 * Math.sin(i * 1.8); b.teil(fuege(q.leib, q.l.rotateZ(-f), q.r.rotateZ(f)).scale(s, s, s).rotateX(-0.2).rotateY(-Math.atan2(z, x)).translate(x, y, z), { ...pap(bunt(0.92 + t * 0.95, 0.66), bunt(1.02 + t * 0.95, 0.5)), glow: 0.3, um: { art: 'dreh', t: -0.35 } }); }
        for (const o of [0, 0.12]) b.teil(doppelt(flaeche(b.n(120, 44), 1, (u, v): P3 => { const [x, y, z] = wi(u), w = 0.06 * Math.sin(Math.PI * Math.min(1, u * 1.02)) * (v * 2 - 1), a = 0.5 + o * 9; return [x * Math.cos(a) - z * Math.sin(a), y - 0.1 + w, x * Math.sin(a) + z * Math.cos(a)]; })), { ...pap(o ? '#ff5a9a' : '#ffd04a', o ? '#a02ae0' : '#ff7a3a'), glow: 0.35, um: { art: 'dreh', t: -0.35 } });
        // Sterne aus gefalteten Streifen
        for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.85 + 0.55 * ((i * 7) % 5) / 4, s = 0.045 + 0.02 * (i % 3); b.teil(F.stern(5, 0.62, 0.7).scale(s, s, s).rotateY(a).translate(Math.cos(a) * r, -0.9 + 0.14 * i, Math.sin(a) * r), { ...pap(bunt(i * 0.19, 0.66)), glow: 0.3, um: { art: 'schweb', t: 1.2, ph: i, amp: 0.07 } }); }
        b.funken({ n: 80, c: '#ffe08a', c2: '#ff9ad0', art: 'glueh', size: 1.6, r: 1.4 });
      },
    },
    urtinte: {
      f: ['#5a3aff', '#0a0a3a', '#ff5ac8', '#5af0ff'], v: 11, bau: (b) => {
        b.neig = 0.08; b.kipp = 0.26; b.tempo = 0.22; const n = b.n(40, 16);
        // das Fass: darin ist es Nacht, und zwar überall
        b.teil(F.dreh([[0, -1.06], [0.62, -1.06], [0.76, -0.98], [0.82, -0.72], [0.76, -0.44], [0.52, -0.24], [0.34, -0.14], [0.31, 0.0]], n), { s: 'boden' }); b.teil(F.dreh([[0.31, -0.03], [0.42, -0.02], [0.45, 0.04], [0.41, 0.1], [0.3, 0.1], [0.26, 0.02]], n), GOLD); b.teil(F.dreh([[0.3, 0.05], [0, 0.05]], n), { s: 'boden' }); b.teil(F.reif(0.79, 0.03, n).translate(0, -0.94, 0), GOLD); b.teil(F.reif(0.68, 0.022, n).translate(0, -0.355, 0), GOLD);
        for (let i = 0; i < 4; i++) { const a = i * 1.571; b.teil(F.stern(8, 0.5, 0.03).scale(0.17, 0.17, 1).translate(0, -0.72, 0.82).rotateY(a), GOLD); b.teil(F.kugel(0.05, b.n(3, 1)).translate(0, -0.72, 0.85).rotateY(a), { s: 'licht', c: '#d8409a', c2: '#8a1ad8' }); }
        // die Feder schreibt
        const um: Um = { art: 'wiege', t: 1.7, amp: 0.09, ax: v3(0.3, 0, 1), piv: v3(0.12, 0.05, 0) }, K = new THREE.CatmullRomCurve3([v3(0.1, 0.0, 0.04), v3(0.24, 0.42, 0.02), v3(0.46, 0.95, -0.04), v3(0.6, 1.4, -0.12), v3(0.52, 1.78, -0.22)]);
        b.teil(doppelt(flaeche(b.n(56, 20), b.n(8, 4), (u, v): P3 => { const t = 0.2 + 0.8 * u, o = K.getPoint(t), s = v * 2 - 1, br = Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.94 + 0.05)), 0.6) * (s > 0 ? 0.24 : 0.36) * (0.9 + 0.1 * Math.sin(u * 60 * (s > 0 ? 1 : 0.7)) * Math.abs(s)), k = Math.abs(s) * br; return [o.x + Math.sign(s) * k * 0.92, o.y + k * 0.55 - 0.1 * br, o.z + 0.1 * s * s]; })), { ...pap('#fff4ff', '#ff9ae8'), glow: 0.18, um }); b.teil(F.rohr(K.getPoints(8), 0.02, b.n(24, 10), 6), { ...GOLD, um }); b.teil(F.zyl(0.001, 0.035, 0.24, 7).rotateZ(-0.3).translate(0.03, -0.12, 0.03), { ...GOLD, um });
        // die Schrift läuft um die Welt und wird unterwegs lebendig
        const zeile = (r: number, y: number, m: number, h: number, w: number, c: string, c2: string): void => { const N = m * 10; b.teil(F.rohr(Array.from({ length: N }, (_, i) => { const t = i / N, a = t * 6.283, q = a * m, gr = 0.8 + 0.35 * Math.sin(a * 5 + r * 9) * Math.sin(a * 3), l = h * gr, A = a + (l * 1.05 * Math.cos(q)) / r; return v3(Math.cos(A) * r, y + l * Math.sin(q) + 0.1 * Math.sin(a * 2 + r), Math.sin(A) * r).applyAxisAngle(v3(0, 0, 1), w); }), 0.017, b.n(N * 2.6, N * 2.2), b.n(5, 3), true), { s: 'licht', c, c2, um: { art: 'dreh', t: 0.2, ax: v3(-Math.sin(w), Math.cos(w), 0) } }); }; zeile(1.36, -0.32, b.gross ? 26 : 15, 0.105, 0.14, '#e0a030', '#e0609a'); zeile(1.12, 0.32, b.gross ? 20 : 12, 0.08, -0.1, '#38a8d8', '#7a4ae0');
        // was geschrieben wurde: kleine Welten, eben erst getrocknet
        ([[1.36, -0.1, 0.17, '#ff8a4a', '#ffd86a', 0.3, 'streifen'], [1.3, 0.72, 0.13, '#5ae0b0', '#2a6ae0', 1.6, 'fels'], [1.42, 0.24, 0.1, '#ff7ac8', '#fff0c0', 2.8, 'streifen'], [1.2, 0.98, 0.11, '#ffd04a', '#ff6a3a', 4.1, 'fels'], [1.4, -0.7, 0.12, '#a07aff', '#5af0ff', 5.2, 'streifen']] as const).forEach(([r, y, s, c, c2, ph, art], i) => { const d: Um = { art: 'dreh', t: 0.24, ph }; b.teil(F.kugel(s, b.n(5, 2)).translate(r, y, 0), { s: art, c, c2, glow: 0.2, um: d }); if (i % 2 === 0) b.teil(F.reif(s * 1.55, 0.012, b.n(28, 12)).rotateX(0.5).translate(r, y, 0), { ...GOLD, um: d }); });
        for (let i = 0; i < 9; i++) { const a = i * 0.7, t = i / 9, r = 0.1 + 0.42 * t; b.teil(F.kugel(0.075 - 0.045 * t, b.n(3, 1)).scale(1, 1.25, 1).translate(Math.cos(a * 2) * r - 0.12, 0.2 + t * 1.0, Math.sin(a * 2) * r), { s: 'boden', um: { art: 'schweb', t: 1.2, ph: -i * 0.6, amp: 0.05 } }); }
        b.funken({ n: 80, c: '#ffd86a', c2: '#8a7aff', art: 'steig', size: 1.7, r: 1.2 });
      },
    },
  },
});
