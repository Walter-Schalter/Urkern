import * as THREE from 'three';
import { type Anstrich, type Bau, doppelt, F, familie, fuege, type G, type Um, v3 } from './kit';

type P3 = [number, number, number];
/** Fläche aus zwei Laufzahlen 0..1; zu = schließt sich in dieser Richtung; außen liegt bei dv × du */
const flaeche = (nu: number, nv: number, f: (u: number, v: number) => P3, zuU = false, zuV = false): G => {
  const pos: number[] = [], idx: number[] = [], a = zuU ? nu : nu + 1, c = zuV ? nv : nv + 1; for (let i = 0; i < a; i++) for (let j = 0; j < c; j++) pos.push(...f(i / nu, j / nv));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const o = i * c + j, p = ((i + 1) % a) * c + j, k = (j + 1) % c - j; idx.push(o, o + k, p, o + k, p + k, p); } return F.netz(pos, idx);
};
/** Schlauch mit wechselndem Radius: Hörner, Schlüssel, Mond */
const schlauch = (p: P3[], r: (t: number) => number, n: number, k: number, hoch = 1): G => {
  const c = new THREE.CatmullRomCurve3(p.map((q) => v3(...q))), fr = c.computeFrenetFrames(n, false); return flaeche(n, k, (u, w) => { const i = Math.round(u * n), o = c.getPointAt(u), a = w * Math.PI * 2, q = Math.max(0.001, r(u)); return o.addScaledVector(fr.normals[i]!, Math.cos(a) * q).addScaledVector(fr.binormals[i]!, Math.sin(a) * q * hoch).toArray() as P3; }, false, true);
};
/** gleiche Form mit harten Kanten */
const kantig = (g: G): G => { g.computeVertexNormals(); return g; };
/** Ellipsoid aus Halbachsen, Ort und Drehung um z */
const ei = (r: P3, o: P3, d = 3, rz = 0): G => F.kugel(1, d).scale(...r).rotateZ(rz).translate(...o);
const GOLD: Anstrich = { s: 'boden2', c: '#ffc83a', c2: '#d0561a' }, SILBER: Anstrich = { s: 'boden2', c: '#dceeff', c2: '#6a74d8' }, WARM: Anstrich = { s: 'licht', c: '#e0a030', c2: '#d8600a' }, HOLZ: Anstrich = { s: 'holz', c: '#e8985a', c2: '#8a3a2a' };
/** Regenbogen in kräftigen Spielzeugfarben, x = 0..1 */
const bunt = (x: number, l = 0.56): string => '#' + new THREE.Color().setHSL(((x % 1) + 1) % 1, 0.88, l).getHexString(THREE.LinearSRGBColorSpace);
/** Musiknote in der x-y-Ebene, etwa 1 hoch; art 0 = Achtel, 1 = zwei Achtel mit Balken */
const note = (art: number, d = 2): G => { const k = (x: number): G[] => [ei([0.2, 0.14, 0.11], [x, 0, 0], d, 0.35), F.box(0.055, 0.8, 0.055).translate(x + 0.17, 0.02, 0)]; return art ? fuege(...k(-0.27), ...k(0.33), F.platte([[-0.13, 0.66], [0.53, 0.76], [0.53, 0.94], [-0.13, 0.84]], 0.07)) : fuege(...k(-0.1), F.platte([[0.05, 0.82], [0.08, 0.6], [0.3, 0.46], [0.36, 0.2], [0.46, 0.42], [0.36, 0.6], [0.14, 0.78], [0.1, 0.86]], 0.06)); };
const noten = (b: Bau, l: [number, number, number, number, string][], t = 0): void => l.forEach(([x, y, z, s, c], i) => { b.teil(note(i % 2, b.gross ? 2 : 1).scale(s, s, s).rotateZ(0.15 - (i % 3) * 0.15).rotateY(Math.atan2(x, z)).translate(x, y, z), { s: 'glanz', c, c2: '#5a1ac0', um: t ? { art: 'dreh', t, ph: 0 } : { art: 'schweb', t: 1.4, ph: i * 1.3, amp: 0.07 } }); });

/** Klang: Lack, Vinyl, Messing und Licht im Takt */
export default familie({
  hoehe: `if(v>7.5&&v<8.5){ vec3 w=vor(p*3.2); return -.05*(1.-smoothstep(.1,.34,w.x))*step(.45,w.z)+.012*n3(p*12.); } return 0.;`,
  boden: `vec3 o=n*vRot; if(v<1.5){ if(o.y>.8){ float R=length(p.xz),z=fract(uT*.55),w=1.-smoothstep(.0,.10,abs(R-z*1.05)); base=mix(uA,uB*1.15,smoothstep(.55,.98,R)*.6)*(.93+.1*n3(p*7.)); base=mix(base,uC,(1.-smoothstep(.012,.03,abs(R-.62)))*.8); em=uC*w*(1.-z)*.5; gl=.2; } else { vec2 a=vec2(atan(p.z,p.x)*2.54648,p.y*1.36); float d=abs(fract(a.x)-.5)+abs(a.y); base=mix(uB,uC,smoothstep(.49,.51,d)); base=mix(base,uD,(1.-smoothstep(.02,.035,abs(d-.5)))); gl=.95; } }
    else if(v<2.5){ float R=length(p.xz); vec3 w=vRot*vec3(p.x,0.,p.z); float an=atan(w.z,w.x),s=pow(.5+.5*cos(an*2.+1.3),14.),g=.5+.5*sin(R*190.),fw=1.-smoothstep(.2,.9,fwidth(R*30.)); base=vec3(.045,.035,.09)*(1.+.8*g*fw); vec3 ir=.5+.5*cos(6.28318*(R*1.5+an*.32+vec3(0.,.33,.67))); em=ir*s*(.42+.35*g*fw)+uD*.05; float l=1.-smoothstep(.44,.45,R),t=atan(p.z,p.x); vec3 la=mix(uA,uB,smoothstep(.0,.06,sin(t*3.+R*9.))); la=mix(la,uC,1.-smoothstep(.012,.03,abs(R-.385))); base=mix(base,la,l); em*=1.-l; em+=uA*(1.-smoothstep(.0,.02,abs(R-1.33)))*.6; gl=mix(1.,.5,l); }
    else if(v<3.5){ float a=atan(p.z,p.x)*2.54648,y=p.y; vec3 R=reflect(normalize(vW-cameraPosition),n); float k=smoothstep(-.9,.3,R.y+.25*R.x); base=mix(uB,uA,k); float b1=1.-smoothstep(.0,.02,abs(y+.30)-.10); vec2 f=vec2(fract(a)-.5,(y+.30)*2.); float st=.20*(.62+.38*cos(atan(f.y,f.x)*5.)); base=mix(base,uC,b1); base=mix(base,uD,b1*(1.-smoothstep(st,st+.03,length(f)))); base=mix(base,uB*.8,1.-smoothstep(.008,.02,min(abs(y-.12),min(abs(y-.17),abs(y+.55))))); em=uA*pow(1.-nv,3.)*.3; gl=.9; }
    else if(v<4.5){ float w=n3(p*4.+vec3(0.,uT*.3,0.)); base=mix(uB,uA,w); em=uA*.35*(.7+.3*sin(uT*2.))+uC*pow(1.-nv,2.)*.6; gl=.8; }
    else if(v<6.5){ base=mix(uB,uA,n3(p*6.)); gl=.8; }
    else if(v<7.5){ float a=atan(p.y+.35,p.x)*8.2761,f=fract(a); base=mix(uB,uA,smoothstep(.1,.5,f)*(1.-smoothstep(.5,.9,f))); base=mix(base,uC,1.-smoothstep(.05,.09,abs(f-.5))); base=mix(base,uD,step(.93,abs(p.z)/.46)*.5); em=uB*.10; gl=.35; }
    else if(v<8.5){ vec3 w=vor(p*3.2); float kr=(1.-smoothstep(.26,.34,w.x))*step(.45,w.z); base=mix(uB,uA,.45+.55*n3(p*3.)); base=mix(base,uC,kr*.75); em=uA*.16+uD*pow(1.-nv,2.)*.55; gl=.25; }
    else if(v<9.5){ float R=length(p.xz),z=fract(R*1.6-uT*.35),a=atan(p.z,p.x); base=mix(uB,uC*.35,n3(p*4.)); vec3 c=mix(uA,uD,smoothstep(.2,1.2,R)); em=c*(smoothstep(.75,1.,z)*.55+(1.-smoothstep(.01,.03,abs(fract(R*3.6)-.5)*.28))*.7); gl=1.; }
    else if(v<10.5){ float y=p.y,w=.5+.5*sin(y*4.-uT*1.6),k=n3(p*3.); base=mix(uB,uA,smoothstep(-.6,.9,o.y+.4*k)); base=mix(base,uC,smoothstep(.55,.9,k)*.5); em=uA*(.10+.30*w*w*w)+uD*pow(1.-nv,1.8)*.9; gl=1.; }
    else { base=vC; float s=n3(p*9.); base=mix(vC,vD,smoothstep(.55,.75,s)*.35+pow(1.-nv,2.)*.5); em=vC*(.12+.10*sin(uT*2.2+p.x*4.)); gl=.7; }`,
  // poliertes Messing und Silber
  boden2: `vec3 R=reflect(normalize(vW-cameraPosition),n); float y=R.y+.25*R.x; base=mix(vD,vC,smoothstep(-.95,.25,y)); base=mix(base,vD,.6*(1.-smoothstep(.0,.09,abs(y+.1)))); base=mix(base,mix(vC,vec3(1.),.55),smoothstep(.55,.68,y)*(1.-smoothstep(.8,.95,y))*.5); em=vC*pow(1.-nv,3.)*.35; gl=.85; me=.06;`,
  welten: {
    trommelfell: {
      f: ['#f0d4a8', '#ff3a4a', '#ffb83a', '#fff2d8'], v: 1, bau: (b) => {
        b.neig = 0.18; b.kipp = 0.5; b.tempo = 0.24; const n = b.n(48, 20), T = 0.36;
        b.teil(F.dreh([[0.94, -T], [0.99, -0.12], [0.99, 0.12], [0.94, T]], n), { s: 'boden' }); b.teil(F.dreh([[0.97, T + 0.04], [0, T + 0.04]], n), { s: 'boden' }); b.teil(F.dreh([[0, -T - 0.04], [0.97, -T - 0.04]], n), { s: 'matt', c: '#fff2d8', c2: '#ffb88a' });
        for (const s of [1, -1]) { b.teil(F.dreh([[0.95, -0.09], [1.06, -0.07], [1.07, 0.05], [1.0, 0.09], [0.94, 0.06]], n).translate(0, s * T, 0), { s: 'glanz', c: '#2a6aff', c2: '#3a1ab0' }); }
        // Seil im Zickzack, Kugeln an den Ecken
        const z = 14; b.teil(F.rohr(Array.from({ length: z * 2 }, (_, i) => { const a = (i / (z * 2)) * 6.283; return v3(Math.cos(a) * 1.08, i % 2 ? T - 0.02 : -T + 0.02, Math.sin(a) * 1.08); }), 0.024, b.n(170, 70), b.n(6, 4), true), { s: 'matt', c: '#fffaf0', c2: '#ffd0a0' }); for (let i = 0; i < z; i++) { const a = ((i * 2 + 1) / (z * 2)) * 6.283; b.teil(F.kugel(0.06, b.n(2, 1)).translate(Math.cos(a) * 1.09, T, Math.sin(a) * 1.09), GOLD); }
        // zwei Schlägel im Wechsel
        for (const s of [1, -1]) { const um: Um = { art: 'wiege', t: 3.45, ph: s > 0 ? 0 : 3.14, amp: 0.2, ax: v3(0.3, 0, s), piv: v3(s * 1.45, 0.95, 0.35) }, m = new THREE.Matrix4().compose(v3(s * 0.38, 0.64, 0.12), new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), v3(s * 1.0, 0.52, 0.2).normalize()), v3(1, 1, 1)); b.teil(F.zyl(0.04, 0.055, 1.05, b.n(10, 6)).applyMatrix4(m), { ...HOLZ, um }); b.teil(F.kugel(0.125, b.n(4, 2)).applyMatrix4(m), { s: 'matt', c: '#fff8ea', c2: '#ff9a8a', um }); b.teil(F.zyl(0.06, 0.06, 0.1, b.n(10, 6)).translate(0, 0.94, 0).applyMatrix4(m), { s: 'glanz', c: '#ff3a4a', um }); }
        noten(b, [[-0.55, 0.95, -0.5, 0.34, '#ffc82a'], [0.1, 1.2, -0.45, 0.42, '#3ad0ff'], [0.68, 0.9, -0.55, 0.3, '#ff7ac8']]);
      },
    },
    rillenlauf: {
      f: ['#ff4a7a', '#ffb02a', '#fff4e0', '#5a3aff'], v: 2, bau: (b) => {
        b.neig = 0.24; b.kipp = 0.78; b.tempo = 0.55; const n = b.n(80, 32);
        b.teil(F.dreh([[0, -0.03], [1.36, -0.03], [1.39, 0], [1.36, 0.03], [0, 0.03]], n), { s: 'boden' });
        // die kleine Platte schwebt darüber
        const um: Um = { art: 'schweb', t: 1.1, amp: 0.05 }; b.teil(F.dreh([[0.2, 0], [0.62, 0], [0.65, 0.025], [0.62, 0.05], [0.2, 0.05], [0.2, 0]], b.n(52, 22)).translate(0, 0.44, 0), { s: 'glanz', c: '#2ae0d0', c2: '#1a5ae0', um }); for (const r of [0.32, 0.41, 0.5]) b.teil(F.reif(r, 0.01, b.n(44, 18)).translate(0, 0.49, 0), { s: 'glanz', c: '#a8fff0', c2: '#ffffff', um }); b.teil(F.reif(0.2, 0.035, b.n(30, 14)).translate(0, 0.465, 0), { ...GOLD, um });
        b.teil(F.zyl(0.05, 0.05, 0.75, b.n(12, 7)).translate(0, -0.05, 0), SILBER); b.teil(F.kugel(0.095, b.n(4, 2)).translate(0, 0.74, 0), { s: 'licht', c: '#e03a7a', c2: '#c01a8a' });
        for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; b.teil(note(i % 2, b.gross ? 2 : 1).scale(0.36, 0.36, 0.36).translate(1.02, 0.12, 0).rotateY(a), { s: 'glanz', c: ['#ffc82a', '#ff6ab8', '#4ad8ff'][i]!, c2: '#5a1ac0', um: { art: 'schweb', t: 1.5, ph: i * 2, amp: 0.06 } }); }
        b.funken({ n: 18, c: '#ff8ad0', c2: '#8af0ff', art: 'kreis', size: 1, r: 1.3 });
      },
    },
    morgenglocke: {
      f: ['#ffd24a', '#d8601a', '#2a5ae0', '#fff0c0'], v: 3, bau: (b) => {
        b.neig = 0.1; b.kipp = 0.12; b.tempo = 0.24; const n = b.n(52, 20), um: Um = { art: 'wiege', t: 1.7, amp: 0.2, ax: v3(0, 0, 1), piv: v3(0, 0.86, 0) };
        b.teil(F.dreh([[0.99, -0.82], [1.02, -0.76], [0.9, -0.6], [0.74, -0.36], [0.64, -0.08], [0.6, 0.18], [0.54, 0.42], [0.38, 0.58], [0.14, 0.64], [0, 0.65]], n), { s: 'boden', um }); b.teil(F.dreh([[0, 0.5], [0.4, 0.42], [0.52, 0.1], [0.66, -0.36], [0.99, -0.82]], n), { s: 'matt', c: '#c8501a', c2: '#5a1a3a', um }); b.teil(F.reif(0.99, 0.055, n).translate(0, -0.8, 0), { ...GOLD, um }); b.teil(F.reif(0.14, 0.05, b.n(20, 10)).rotateX(1.571).translate(0, 0.76, 0), { ...GOLD, um });
        const kl: Um = { ...um, amp: 0.34, ph: -0.5 }; b.teil(F.zyl(0.035, 0.035, 1.2, 7).translate(0, -0.72, 0), { ...SILBER, um: kl }); b.teil(F.kugel(0.17, b.n(5, 2)).translate(0, -0.92, 0), { s: 'glanz', c: '#ff4a5a', c2: '#a01a6a', um: kl });
        // geschwungenes Joch mit Bändern
        b.teil(schlauch([[-1.28, -0.5, 0], [-1.3, 0.2, 0], [-1.05, 0.86, 0], [-0.5, 1.04, 0], [0, 0.98, 0], [0.5, 1.04, 0], [1.05, 0.86, 0], [1.3, 0.2, 0], [1.28, -0.5, 0]], () => 0.095, b.n(46, 18), b.n(10, 6)), HOLZ); for (const s of [1, -1]) { b.teil(F.kugel(0.15, b.n(4, 2)).translate(s * 1.28, -0.55, 0), GOLD); for (let i = 0; i < 2; i++) b.teil(F.kugel(1, b.n(3, 2)).scale(0.2, 0.1, 0.07).rotateZ(i ? 0.6 : -0.6).translate(s * 0.62 + (i ? 0.13 : -0.13), 1.07, 0.1), { s: 'stoff', c: '#ff4a7a', c2: '#d01a6a' }); b.teil(F.kugel(0.07, 2).translate(s * 0.62, 1.05, 0.14), { s: 'stoff', c: '#ff8aa8', c2: '#ff4a7a' }); }
        for (let i = 0; i < 3; i++) b.teil(F.reif(0.62 - i * 0.17, 0.026 - i * 0.004, b.n(40, 16)).translate(0, -1.1 - i * 0.13, 0), { s: 'licht', c: ['#e0a030', '#e0609a', '#5a8ae8'][i]!, c2: ['#d8600a', '#c02a8a', '#3a3ad8'][i]!, um: { art: 'schweb', t: 3.4, ph: -i, amp: 0.035 } });
        b.funken({ n: 20, c: '#ffe08a', c2: '#ffb0a0', art: 'steig', size: 1.2, r: 1.2 });
      },
    },
    tastenring: {
      f: ['#ff5ab0', '#5a1ae0', '#4af0ff', '#ffffff'], v: 4, bau: (b) => {
        b.neig = 0.26; b.kipp = 0.66; b.tempo = 0.24; const N = 28, n = b.n(72, 30);
        b.teil(F.dreh([[0.56, -0.05], [0.6, -0.22], [0.95, -0.3], [1.34, -0.2], [1.42, -0.04]], n), { s: 'glanz', c: '#ff2f55', c2: '#6a0a6a' }); b.teil(F.reif(0.56, 0.045, n), GOLD); b.teil(F.reif(1.42, 0.05, n), GOLD); b.teil(F.dreh([[1.4, -0.05], [0.56, -0.05]], n), { s: 'matt', c: '#2a1050' });
        // Tasten; eine Welle läuft als Akkord im Kreis
        for (let i = 0; i < N; i++) { const a = (i / N) * 6.283, um = (d: number): Um => ({ art: 'schweb', t: 1.8, ph: -(i + d) * (6.283 / N) * 3, amp: 0.05 }), w = 0.135, W = 0.3; b.teil(kantig(F.netz([...[[0.6, -w / 2 * 0.97], [1.37, -W / 2 * 0.97], [1.37, W / 2 * 0.97], [0.6, w / 2 * 0.97]].flatMap(([x, z]) => [x!, 0.13, z!]), ...[[0.6, -w / 2 * 0.97], [1.37, -W / 2 * 0.97], [1.37, W / 2 * 0.97], [0.6, w / 2 * 0.97]].flatMap(([x, z]) => [x!, -0.06, z!])], [0, 2, 1, 0, 3, 2, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7])).rotateY(-a), { s: 'glanz', c: '#e4dcf2', c2: '#a894f0', um: um(0) }); if ([0, 1, 3, 4, 5].includes(i % 7)) b.teil(F.box(0.46, 0.13, 0.1).translate(0.86, 0.1, 0).rotateY(-a - 3.1416 / N), { s: 'glanz', c: '#2a1460', c2: '#ff5ac8', um: um(0.5) }); }
        b.teil(F.kugel(0.36, b.n(9, 4)).translate(0, 0.06, 0), { s: 'boden', um: { art: 'puls', t: 2.4, amp: 0.05 } }); b.teil(F.reif(0.47, 0.018, b.n(40, 16)).rotateX(0.35), { s: 'licht', c: '#2ab8d8', c2: '#1a60d8' });
        noten(b, [[0.62, 0.62, 0, 0.36, '#ffc82a'], [-0.3, 0.8, 0.5, 0.34, '#4ae0ff'], [-0.3, 0.55, -0.55, 0.3, '#ff7ac8']], 0.5); b.funken({ n: 20, c: '#ff9ad8', c2: '#8af0ff', art: 'steig', size: 1.1, r: 1.15 });
      },
    },
    stabspiel: {
      f: ['#ffffff', '#ffffff', '#ffffff', '#ffffff'], v: 5, bau: (b) => {
        b.neig = 0.12; b.kipp = 0.46; b.tempo = 0.2; const N = 11, X = (i: number): number => (i - 5) * 0.245, Y = (x: number): number => 0.3 * x * x - 0.12, L = (i: number): number => 1.5 - i * 0.082;
        // Klangstäbe im Regenbogen, darunter die Röhren
        for (let i = 0; i < N; i++) { const x = X(i), y = Y(x), w = Math.atan(0.6 * x), l = L(i), um: Um = { art: 'schweb', t: 2.6, ph: -i * 0.6, amp: 0.022 }, g = (q: G): G => q.rotateZ(w).translate(x, y, 0); b.teil(g(F.box(0.205, 0.075, l)), { s: 'glanz', c: bunt(i / 12.5), c2: bunt(i / 12.5 + 0.1, 0.38), um }); for (const s of [1, -1]) b.teil(g(F.kugel(0.036, b.n(2, 1)).translate(0, 0.085, s * l * 0.36)), GOLD); const h = 0.92 - i * 0.055; b.teil(F.zyl(0.092, 0.092, h, b.n(16, 7)).translate(x, y - 0.12 - h, 0), GOLD); b.teil(F.zyl(0.1, 0.1, 0.04, b.n(16, 7)).translate(x, y - 0.14 - h, 0), { s: 'glanz', c: bunt(i / 12.5), c2: bunt(i / 12.5, 0.4) }); }
        for (const s of [1, -1]) b.teil(schlauch(Array.from({ length: 9 }, (_, i): P3 => { const x = -1.42 + i * 0.355; return [x, Y(x) - 0.07, s * (0.55 - (x + 1.42) * 0.12)]; }), () => 0.055, b.n(30, 12), b.n(8, 5)), HOLZ); for (const x of [-1.44, 1.44]) b.teil(F.kugel(0.13, b.n(4, 2)).scale(0.8, 1, 4.2 - (x > 0 ? 0.9 : 0)).translate(x, Y(x) - 0.07, 0), HOLZ);
        // Schlägel, die abwechselnd tippen
        for (const [x, z, ph, c, r] of [[-0.62, 0.15, 0, '#ff3a5a', -0.5], [0.5, 0.1, 3.14, '#3a8aff', 0.5]] as const) { const o = v3(x, Y(x) + 0.26, z), um: Um = { art: 'wiege', t: 3, ph, amp: 0.14, ax: v3(1, 0, r), piv: v3(x + r * 1.1, 0.85, z + 1.0) }; b.teil(F.kugel(0.115, b.n(4, 2)).translate(o.x, o.y, o.z), { s: 'glanz', c, c2: '#5a1ac0', um }); b.teil(F.stelle(F.zyl(0.026, 0.026, 1.1, 7), o, v3(r * 0.8, 0.62, 0.75)), { ...HOLZ, um }); }
        noten(b, [[-0.95, 0.72, -0.3, 0.32, '#ffc82a'], [0, 0.82, -0.5, 0.38, '#ff6ab8'], [0.95, 0.8, -0.3, 0.3, '#5ad8ff']]);
      },
    },
    hornruf: {
      f: ['#ffc83a', '#d0561a', '#ffffff', '#ffffff'], v: 6, bau: (b) => {
        b.neig = 0.1; b.kipp = 0.14; b.tempo = 0.22;
        // ein einziges Rohr: Mundstück, zwei Windungen, großer Trichter
        const p: P3[] = [[-1.5, 0.62, 0.12], [-1.15, 0.6, 0.12], [-0.75, 0.62, 0.12]]; for (let i = 0; i <= 26; i++) { const a = 1.95 - (i / 26) * 6.283 * 1.9, r = 0.74 - 0.12 * (i / 26); p.push([Math.cos(a) * r - 0.2, Math.sin(a) * r, 0.12 - 0.3 * (i / 26)]); } p.push([0.42, -0.42, -0.12], [0.72, -0.12, 0.0], [0.95, 0.28, 0.08], [1.08, 0.66, 0.12]);
        const r = (t: number): number => t < 0.8 ? 0.06 + 0.04 * t : 0.092 + 0.56 * Math.pow((t - 0.8) / 0.2, 2.6), ro = schlauch(p, r, b.n(190, 76), b.n(20, 9)); b.teil(ro, GOLD); b.teil(schlauch(p.slice(-6), (t) => 0.09 + 0.54 * Math.pow(Math.max(0, (t - 0.12) / 0.88), 2.8), b.n(28, 12), b.n(20, 9)).scale(1, 1, 1), { s: 'matt', c: '#ff5a4a', c2: '#8a1a5a' });
        const e = v3(...p[p.length - 1]!), d = e.clone().sub(v3(...p[p.length - 2]!)).normalize(); b.teil(doppelt(F.stelle(new THREE.RingGeometry(0.1, 0.64, b.n(36, 14), 3).rotateX(-1.571).translate(0, -0.02, 0), e, d)), { s: 'glanz', c: '#ff4a3a', c2: '#7a0a4a' }); b.teil(F.stelle(F.kugel(0.2, b.n(4, 2)).scale(1, 0.4, 1), e, d), { s: 'licht', c: '#e0a030', c2: '#d8500a', um: { art: 'puls', t: 2.4, amp: 0.12, piv: e } }); b.teil(F.stelle(F.reif(0.65, 0.05, b.n(40, 16)), e, d), GOLD); b.teil(F.kegel(0.11, 0.2, b.n(14, 7)).rotateZ(-1.571).translate(-1.58, 0.62, 0.12), SILBER);
        // Ventile in der Mitte
        for (let i = 0; i < 3; i++) { const x = -0.42 + i * 0.24; b.teil(F.zyl(0.095, 0.095, 0.42, b.n(16, 8)).translate(x, -0.2, -0.02), SILBER); b.teil(F.zyl(0.11, 0.11, 0.05, b.n(16, 8)).translate(x, 0.2, -0.02), GOLD); b.teil(F.zyl(0.03, 0.03, 0.14, 6).translate(x, 0.25, -0.02), SILBER); b.teil(F.kugel(0.075, b.n(3, 1)).translate(x, 0.42, -0.02), { s: 'glanz', c: ['#ff4a6a', '#3ad8a0', '#4a8aff'][i]!, c2: '#ffffff', um: { art: 'schweb', t: 2.4, ph: i * 1.5, amp: 0.035 } }); b.teil(F.rohr([v3(x, -0.12, 0.05), v3(x, -0.3, 0.22), v3(x + 0.1, -0.42, 0.22), v3(x + 0.12, -0.12, 0.05)], 0.03, b.n(12, 6), 5), GOLD); }
        noten(b, [[1.15, 1.1, 0.3, 0.36, '#4ae0ff'], [0.62, 1.25, 0, 0.44, '#ff6ab8'], [0.05, 1.2, -0.2, 0.32, '#b8ff5a']]); b.funken({ n: 16, c: '#ffe08a', c2: '#ffb0a0', art: 'steig', size: 1.2, r: 1.2 });
      },
    },
    ziehharmonie: {
      f: ['#ff5a7a', '#8a1a8a', '#ffd86a', '#ffd86a'], v: 7, bau: (b) => {
        b.neig = -0.06; b.kipp = 0.12; b.tempo = 0.24; const M = v3(0, -0.35, 0), A0 = 3.35, A1 = -0.21, FO = 15, R = 0.86, um: Um = { art: 'puls', t: 1.3, amp: 0.035, piv: M };
        // Balg: gefaltetes Rohr im Bogen
        b.teil(kantig(flaeche(FO * 2, 8, (u, w) => { const a = A0 + (A1 - A0) * u, k = Math.round(u * FO * 2) % 2 ? 1 : 0.8, q = -w * 6.283 + 0.3927, h = 0.44 * k / Math.max(Math.abs(Math.cos(q)), Math.abs(Math.sin(q))) * 0.94, rr = R + Math.cos(q) * h; return [M.x + Math.cos(a) * rr, M.y + Math.sin(a) * rr, -Math.sin(q) * h]; }, false, true)), { s: 'boden', um });
        for (const s of [1, -1]) {
          const a = s > 0 ? A1 : A0, m = new THREE.Matrix4().makeRotationZ(a - (s > 0 ? 0 : 3.1416)).setPosition(M.x + Math.cos(a) * R, M.y + Math.sin(a) * R, 0), an = (g: G, x: Anstrich): void => { b.teil(g.applyMatrix4(m), { ...x, um }); };
          an(F.box(0.98, 0.09, 0.98).translate(0, -0.06, 0), GOLD); an(F.knolle(b.n(8, 5), (v) => 1 / Math.pow(Math.abs(v.x) ** 9 + Math.abs(v.y) ** 9 + Math.abs(v.z) ** 9, 1 / 9)).scale(0.47, 0.25, 0.47).translate(0, -0.3, 0), { s: 'glanz', c: '#ff3a5a', c2: '#7a0a7a' });
          if (s < 0) for (const z of [1, -1]) { for (let i = 0; i < 7; i++) an(F.box(0.115, 0.36, 0.05).translate(-0.37 + i * 0.123, -0.5, z * 0.48), { s: 'glanz', c: '#fffaf0', c2: '#d0c0ff' }); for (const i of [0, 1, 3, 4, 5]) an(F.box(0.07, 0.2, 0.06).translate(-0.31 + i * 0.123, -0.34, z * 0.5), { s: 'glanz', c: '#2a1460', c2: '#8a5aff' }); }
          else for (const z of [1, -1]) for (let i = 0; i < 12; i++) an(F.kugel(0.05, b.n(2, 1)).translate(-0.3 + (i % 4) * 0.2, -0.2 - Math.floor(i / 4) * 0.125, z * 0.47), { s: 'glanz', c: ['#ffffff', '#4ae0ff', '#ffd04a'][(i + (i >> 2)) % 3]!, c2: '#c0b0ff' });
          an(F.rohr([v3(-0.3, -0.52, 0), v3(-0.1, -0.68, 0), v3(0.1, -0.68, 0), v3(0.3, -0.52, 0)], 0.05, b.n(12, 6), 6), { s: 'glanz', c: '#5a3ae0', c2: '#2a1a8a' });
        }
        noten(b, [[-0.28, -0.35, 0.35, 0.4, '#ffc82a'], [0.24, -0.15, -0.1, 0.34, '#4ae0ff'], [-1.2, 0.85, 0.1, 0.32, '#ff7ac8'], [1.2, 0.9, 0, 0.36, '#8aff9a']]); b.funken({ n: 18, c: '#ffd86a', c2: '#ff9ad8', art: 'steig', size: 1.1, r: 1.2 });
      },
    },
    mondharfe: {
      f: ['#ffe89a', '#ffb040', '#e8783a', '#ffd86a'], v: 8, bau: (b) => {
        b.neig = -0.22; b.kipp = 0.08; b.tempo = 0.22; const A = 0.72, R = 1.02, n = b.n(60, 24);
        // Sichel; zwischen ihren Spitzen klingen die Saiten
        b.teil(schlauch(Array.from({ length: 17 }, (_, i): P3 => { const a = A + (i / 16) * (6.283 - 2 * A); return [Math.cos(a) * R, Math.sin(a) * R, 0]; }), (t) => 0.03 + 0.31 * Math.pow(Math.sin(Math.PI * t), 1.15), n, b.n(20, 9)), { s: 'boden' });
        for (const s of [1, -1]) { b.teil(F.kugel(0.085, b.n(3, 2)).translate(Math.cos(A) * R, s * Math.sin(A) * R, 0), GOLD); }
        b.teil(schlauch([[0.77, 0.67, 0], [0.98, 0.42, 0], [0.86, 0.1, 0], [0.98, -0.3, 0], [0.77, -0.67, 0]], (t) => 0.045 + 0.025 * Math.sin(t * 9.4) ** 2, b.n(26, 10), b.n(9, 5)), GOLD);
        for (let i = 0; i < 11; i++) { const x = -0.58 + i * 0.128, t = (Math.PI - Math.acos(Math.max(-1, Math.min(1, x / 0.98))) ), di = 0.28 * Math.pow(Math.max(0, Math.cos(t * 0.8)), 1.2), h = Math.sqrt(Math.max(0.02, (R - di) ** 2 - x * x)) + 0.02; b.teil(F.zyl(0.0125, 0.0125, 2 * h, 5).translate(x, -h, 0), { s: 'licht', c: bunt(0.12 + i * 0.075, 0.5), c2: bunt(0.12 + i * 0.075, 0.4), um: { art: 'schweb', t: 7, ph: i * 1.3, amp: 0.012, ax: v3(0, 0, 1) } }); const y = Math.sin(i * 1.1) * h * 0.6; b.teil(F.kugel(0.038, b.n(2, 1)).translate(x, y, 0), { s: 'licht', c: '#e8c060', c2: '#e0902a', um: { art: 'schweb', t: 0.9, ph: i * 0.8, amp: 0.16 } }); }
        // Sterne hängen an Fäden von der Sichel
        for (const [x, l, s] of [[-0.95, 0.42, 0.13], [-0.68, 0.3, 0.1], [-1.2, 0.3, 0.09]] as const) { const y = -Math.sqrt(Math.max(0, 1.5 - x * x)) * 0.92; b.teil(F.zyl(0.007, 0.007, l, 4).translate(x, y - l, 0), GOLD); b.teil(F.stern(5, 0.45, 0.05).scale(s, s, 1).translate(x, y - l - s * 0.7, 0), { ...WARM, um: { art: 'wiege', t: 1.3, amp: 0.2, ph: x * 5, piv: v3(x, y - l, 0) } }); }
        for (let i = 0; i < 7; i++) { const a = i * 0.898; b.teil(F.stern(4, 0.35, 0.03).scale(0.08 + 0.03 * (i % 3), 0.08 + 0.03 * (i % 3), 1).rotateY(1.57).translate(1.5, 0.35 * Math.sin(i * 2.4), 0).rotateY(a), { ...WARM, um: { art: 'dreh', t: 0.2 } }); }
        b.funken({ n: 40, c: '#fff0b0', c2: '#a8c0ff', art: 'glueh', size: 1.6, r: 1.3 });
      },
    },
    bassbeben: {
      f: ['#ff3ac0', '#1a0a4a', '#5a2aff', '#2af0ff'], v: 9, bau: (b) => {
        b.neig = 0.2; b.kipp = 0.52; b.tempo = 0.2; const n = b.n(64, 26);
        b.teil(F.dreh([[1.36, -0.2], [1.42, -0.12], [1.38, -0.04], [0, -0.04]], n), { s: 'boden' }); b.teil(F.reif(1.4, 0.045, n).translate(0, -0.1, 0), { s: 'licht', c: '#2ab8d8', c2: '#1a60d8' });
        b.teil(F.dreh([[0, -0.4], [0.3, -0.44], [0.42, -0.4], [0.8, -0.62], [1.0, -0.66], [1.24, -0.5], [1.36, -0.2]], n), { s: 'glanz', c: '#4a2ac0', c2: '#ff3ac0' }); b.teil(F.kugel(0.34, b.n(6, 3)).scale(1, 0.5, 1).translate(0, -0.44, 0), { s: 'licht', c: '#d83aa8', c2: '#8a1ad8', um: { art: 'puls', t: 5, amp: 0.1, piv: v3(0, -0.44, 0) } });
        // Säulen in Ringen; der Schlag läuft von innen nach außen
        [[0, 1, 1.05, 0.2], [0.3, 7, 0.82, 0.17], [0.57, 13, 0.58, 0.165], [0.84, 19, 0.38, 0.165], [1.11, 25, 0.24, 0.165]].forEach(([r, k, h, w], j) => { for (let i = 0; i < k!; i++) { const a = (i / k!) * 6.283 + j * 0.3, hh = h! * (0.72 + 0.5 * Math.abs(Math.sin(i * 1.9 + j * 2.3))), f = 0.87 - j * 0.085, um: Um = { art: 'schweb', t: 4.2, ph: -j * 1.1 + Math.sin(i * 2.4) * 0.5, amp: 0.13 - j * 0.012 }, g = (q: G): G => q.rotateY(0).translate(r!, 0, 0).rotateY(-a), m = 5; for (let s = 0; s < m; s++) if (b.gross || !(s % 2) || s === m - 1) b.teil(g(F.box(w!, (hh / m) * (b.gross ? 0.78 : 1.7) + (s ? 0 : 0.2), w!).translate(0, (s * hh) / m - (s ? 0 : 0.2) + 0.1, 0)), { s: s === m - 1 ? 'licht' : 'glanz', c: bunt(f + s * 0.02, s === m - 1 ? 0.5 : 0.52), c2: bunt(f + 0.08, 0.36), glow: s === m - 1 ? 0 : 0.3 + s * 0.12, um }); } });
        b.funken({ n: 44, c: '#ff6ad8', c2: '#5af0ff', art: 'steig', size: 1.3, r: 1.3 }); b.ring({ c: '#5af0ff', c2: '#ff3ac0', art: 'bogen', r0: 1.58, r1: 1.76, neig: 0, alpha: 0.85 });
      },
    },
    sphaerenlied: {
      f: ['#ffcc3a', '#ff5a3a', '#ff5ac0', '#ffb84a'], v: 10, bau: (b) => {
        b.neig = 0.1; b.kipp = 0.36; b.tempo = 0.26;
        // der Schlüssel aus einem Zug
        const K: P3[] = [[0.06, -0.46, 0.08], [-0.14, -0.42, 0.09], [-0.17, -0.22, 0.09], [0.04, -0.08, 0.08], [0.32, -0.2, 0.07], [0.37, -0.52, 0.05], [0.1, -0.78, 0.03], [-0.32, -0.72, 0.02], [-0.55, -0.36, 0.02], [-0.4, 0.06, 0.03], [-0.02, 0.4, 0.06], [0.27, 0.78, 0.08], [0.24, 1.2, 0.04], [0.06, 1.34, 0], [-0.1, 1.06, -0.05], [-0.04, 0.5, -0.08], [0.06, -0.3, -0.08], [0.17, -0.95, -0.05], [0.08, -1.3, 0], [-0.17, -1.32, 0.03], [-0.24, -1.14, 0.04]];
        b.teil(schlauch(K, (t) => 0.03 + 0.085 * Math.min(1, t * 6) * (0.62 + 0.38 * Math.sin(t * 15 - 1.2)) * (t > 0.96 ? 0.8 : 1), b.n(210, 80), b.n(16, 7), 1.35), { s: 'boden' }); b.teil(F.kugel(0.15, b.n(5, 2)).translate(-0.24, -1.12, 0.04), { s: 'boden' });
        b.teil(F.kugel(0.13, b.n(5, 2)).translate(0.1, -0.38, 0.02), { s: 'licht', c: '#d8509a', c2: '#a01ae0', um: { art: 'puls', t: 2, amp: 0.16, piv: v3(0.1, -0.38, 0.02) } });
        // fünf Notenlinien als Ringe, darauf kreisen Noten und kleine Welten
        const w = 0.16, ax = v3(Math.sin(w), Math.cos(w), 0), L = ['#e04a8a', '#e0801a', '#d8b020', '#28b8a8', '#5a6af0']; for (let i = 0; i < 5; i++) { const r = 0.98 + i * 0.155; b.teil(F.reif(r, 0.017, b.n(90, 34)).rotateZ(-w), { s: 'licht', c: L[i]!, c2: L[i]! }); }
        for (let i = 0; i < 13; i++) { const j = (i * 3) % 5, r = 0.98 + j * 0.155, a = i * 0.4833, um: Um = { art: 'dreh', t: 0.2 + 0.03 * (4 - j), ax }, s = 0.28; b.teil((i % 4 === 3 ? F.kugel(0.3, b.n(4, 2)) : note(i % 3 === 0 ? 1 : 0, b.gross ? 2 : 0)).scale(s, s, s).rotateY(1.571).translate(r, 0.01, 0).rotateY(a).rotateZ(-w), { s: i % 4 === 3 ? 'streifen' : 'glanz', c: ['#ffd84a', '#ff6ab0', '#5ae0ff', '#c88aff', '#8aff9a'][i % 5]!, c2: i % 4 === 3 ? '#ffffff' : '#7a2ad0', glow: 0.25, um }); }
        b.funken({ n: 70, c: '#ffe08a', c2: '#ff9ae0', art: 'kreis', size: 1.5, r: 1.15 });
      },
    },
    ohrwurm: {
      f: ['#ffffff', '#ffffff', '#ffffff', '#ffffff'], v: 11, bau: (b) => {
        b.neig = 0.06; b.kipp = 0.2; b.tempo = 0.2; const N = 13, wo = (t: number): THREE.Vector3 => { const c = new THREE.CatmullRomCurve3([v3(-1.12, -0.55, -0.35), v3(-0.86, -0.72, 0.15), v3(-0.3, -0.62, 0.5), v3(0.35, -0.42, 0.42), v3(0.62, -0.12, 0.0), v3(0.38, 0.12, -0.3), v3(0.02, 0.34, -0.12), v3(0, 0.56, 0.16)]); return c.getPointAt(t); };
        // Leib aus bunten Kugeln, durch die ein Rhythmus wandert
        for (let i = 0; i < N; i++) { const t = i / N, o = wo(t), r = 0.13 + 0.16 * Math.sin(Math.min(1, t * 1.6 + 0.12) * 1.571), c = bunt(0.02 + i * 0.068), um: Um = { art: 'schweb', t: 2.4, ph: -i * 0.62, amp: 0.045 }; b.teil(F.kugel(r, b.n(6, 2)).scale(1, 0.96, 1).translate(o.x, o.y, o.z), { s: 'boden', c, c2: bunt(0.12 + i * 0.068, 0.42), um }); if (i > 1) for (const s of [1, -1]) { const v = wo(Math.min(1, t + 0.03)).sub(o).setY(0).normalize(), q = v3(-v.z, 0, v.x).multiplyScalar(s * r * 0.75); if (i < 9) b.teil(F.kugel(0.055, b.n(2, 1)).translate(o.x + q.x, o.y - r * 0.82, o.z + q.z), { s: 'glanz', c: '#ffe08a', c2: '#ff8a4a', um }); } }
        // Kopf mit Kopfhörern, Augen zu vor Glück
        const um: Um = { art: 'wiege', t: 2.4, amp: 0.12, ax: v3(0, 0, 1), piv: v3(0, 0.45, 0.2) }, H = v3(0, 0.76, 0.24), an = (g: G, a: Anstrich): void => { b.teil(g.translate(H.x, H.y, H.z), { ...a, um }); }, R = 0.45;
        an(F.kugel(R, b.n(9, 4)).scale(1.06, 0.95, 1), { s: 'boden', c: '#ffd23a', c2: '#ff7a2a' });
        for (const s of [1, -1]) {
          an(F.rohr([v3(s * 0.08, 0.06, R * 0.985), v3(s * 0.13, 0.135, R * 0.965), v3(s * 0.2, 0.135, R * 0.935), v3(s * 0.26, 0.06, R * 0.905)], 0.024, b.n(10, 5), 5), { s: 'glanz', c: '#3a1a5a' }); an(ei([0.085, 0.055, 0.03], [s * 0.27, -0.07, R * 0.85], b.n(2, 1)), { s: 'matt', c: '#ff7a8a' });
          an(F.dreh([[0, 0.12], [0.16, 0.12], [0.23, 0.07], [0.24, -0.02], [0.19, -0.07], [0, -0.07]].reverse() as [number, number][], b.n(26, 11)).rotateZ(-s * 1.571).translate(s * 0.5, 0.0, 0), { s: 'glanz', c: '#ff3a7a', c2: '#8a1ae0' }); an(F.reif(0.155, 0.026, b.n(24, 10)).rotateZ(1.571).translate(s * 0.625, 0, 0), { s: 'licht', c: '#2ab8d8', c2: '#1a60d8' }); an(F.kugel(0.07, b.n(3, 1)).scale(0.5, 1, 1).translate(s * 0.63, 0, 0), WARM); an(F.reif(0.17, 0.06, b.n(22, 10)).rotateZ(1.571).translate(s * 0.44, 0, 0), { s: 'stoff', c: '#3a1a7a', c2: '#5a2ab0' });
          an(F.rohr([v3(s * 0.14, 0.36, 0.1), v3(s * 0.18, 0.54, 0.16), v3(s * 0.3, 0.62, 0.18)], 0.022, b.n(10, 5), 5), { s: 'boden', c: '#ff8a3a', c2: '#ff5a2a' }); an(note(s > 0 ? 0 : 1, b.gross ? 2 : 1).scale(0.26, 0.26, 0.26).translate(s * 0.32, 0.62, 0.18), { s: 'glanz', c: s > 0 ? '#4ae0ff' : '#ff6ac8', c2: '#5a1ac0' });
        }
        an(F.rohr(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * 3.1416; return v3(Math.cos(a) * 0.52, Math.sin(a) * 0.54, 0); }), 0.05, b.n(26, 11), b.n(8, 5)), { s: 'glanz', c: '#ff3a7a', c2: '#8a1ae0' }); an(F.rohr([v3(-0.12, -0.09, R * 0.955), v3(-0.06, -0.16, R * 0.945), v3(0, -0.18, R * 0.94), v3(0.06, -0.16, R * 0.945), v3(0.12, -0.09, R * 0.955)], 0.02, b.n(10, 5), 5), { s: 'glanz', c: '#c01a4a' });
        // fünf Notenlinien, die in Wellen um ihn laufen
        for (let i = 0; i < 5; i++) { const c = bunt(0.52 + i * 0.09, 0.5); b.teil(F.rohr(Array.from({ length: 28 }, (_, k) => { const a = (k / 28) * 6.283, r = 1.02 + i * 0.1; return v3(Math.cos(a) * r, -0.52 + 0.16 * Math.sin(a * 3) - i * 0.012, Math.sin(a) * r); }), 0.017, b.n(110, 40), b.n(5, 3), true), { s: 'licht', c, c2: c }); }
        for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2, r = 1.03 + 0.1 * ((i * 3) % 5); b.teil(note(i % 2, b.gross ? 2 : 0).scale(0.3, 0.3, 0.3).rotateY(1.571 - a).translate(Math.cos(a) * r, -0.5 + 0.16 * Math.sin(a * 3), Math.sin(a) * r), { s: 'glanz', c: bunt(i * 0.13), c2: '#ffffff', glow: 0.2, um: { art: 'schweb', t: 2.4, ph: i * 0.9, amp: 0.05 } }); }
        b.funken({ n: 54, c: '#ff9ae0', c2: '#8af0ff', art: 'steig', size: 1.4, r: 1.3 });
      },
    },
  },
});
