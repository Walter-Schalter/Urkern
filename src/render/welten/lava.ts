import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { doppelt, F, familie, v3, vnoise, type Anstrich, type G } from './kit';

type P = THREE.Vector3;
/** Schlauch mit veränderlicher Dicke, r(t) von 0 bis 1; für Hälse, Schwänze, Äste */
export const schlauch = (p: P[], r: (t: number) => number, n = 24, k = 8): G => {
  const c = new THREE.CatmullRomCurve3(p), g = new THREE.TubeGeometry(c, n, 1, k), q = g.attributes.position as THREE.BufferAttribute, x = v3(0, 0, 0);
  for (let i = 0; i <= n; i++) { const m = c.getPointAt(i / n), s = r(i / n); for (let j = 0; j <= k; j++) { const o = i * (k + 1) + j; x.fromBufferAttribute(q, o).sub(m).multiplyScalar(s).add(m); q.setXYZ(o, x.x, x.y, x.z); } }
  return g;
};
/** gerades Glied von a nach b mit zwei Dicken */
export const glied = (a: P, b: P, ra: number, rb: number, n = 8): G => F.stelle(F.zyl(ra, rb, a.distanceTo(b), n), a, b.clone().sub(a));
/** gestauchte Kugel an einem Ort */
export const ei = (o: P, x: number, y: number, z: number, d = 3): G => F.kugel(1, d).scale(x, y, z).translate(o.x, o.y, o.z);
/** Quader mit gebrochenen Kanten, um den Ursprung */
export const quader = (x: number, y: number, z: number, kante = 0.03): G => new RoundedBoxGeometry(x, y, z, 1, kante);
/** harte Kanten statt weicher Übergänge */
export const flach = (g: G): G => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; };
/** Fläche aus zwei Richtungen u, w (0 bis 1); aussen zeigt nach du x dw */
export const tuch = (f: (u: number, w: number) => P, nu: number, nw: number): G => {
  const pos: number[] = [], idx: number[] = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nw; j++) { const q = f(i / nu, j / nw); pos.push(q.x, q.y, q.z); if (i < nu && j < nw) { const o = i * (nw + 1) + j; idx.push(o, o + nw + 1, o + 1, o + 1, o + nw + 1, o + nw + 2); } }
  return F.netz(pos, idx);
};
const pol = (a: number, r: number, y = 0): P => v3(Math.cos(a) * r, y, Math.sin(a) * r);
const flamme = (h: number, r: number, n: number): G => F.dreh([[0.01, 0], [r * 0.8, h * 0.12], [r, h * 0.3], [r * 0.62, h * 0.6], [r * 0.2, h * 0.88], [0.001, h]], n);

/** Lava: dunkle Kruste in Schollen, dazwischen fließende Glut. Zweiter Stoff: flüssige Lava */
export default familie({
  hoehe: `if(v>2.5&&v<4.5) return .035*f3(p*6.+v); if(v>9.5&&v<10.5) return .035*smoothstep(.0,.3,vor(p*vec3(7.,9.,7.)).y);
    vec3 w=vor(p*2.2+.3*f3(p*3.)+v*4.); return .10*smoothstep(.0,.16,w.y)+.035*f3(p*9.);`,
  boden: `if(v>7.5&&v<8.5){ vec3 o=p-vec3(0.,sign(p.y)*.36,0.); float R=length(o); if(R<.865){ float x=R+.035*(f3(p*5.)-.5)*2.; float a=smoothstep(.66,.68,x),b=smoothstep(.78,.80,x); base=mix(mix(uA,uC,smoothstep(.40,.62,x)),mix(uC*.62,uD,.2),a); base=mix(base,uB*1.5,b); em=mix(uA*.35,uC*.35,smoothstep(.4,.66,x))*(1.-a); glow=(1.-a)*.6; em+=uA*(1.-smoothstep(.0,.02,abs(x-.67)))*.6; gl=.3; return; } }
    if(v>2.5&&v<3.5){ vec3 c=floor(p/.56+.5),f=abs(p/.56-c); float z=h31(c+7.),m=max(max(min(f.x,f.y),min(f.y,f.z)),min(f.x,f.z)); base=mix(uB,uD,z)*(.7+.6*f3(p*5.)); float ri=1.-smoothstep(.0,.05,abs(f3(p*3.+z*9.)-.5)); em=mix(uC,uA,ri)*ri*(.75+.25*sin(uT*1.6+z*20.))*step(.35,z); em+=uC*smoothstep(.34,.46,m)*.55; gl=.35; return; }
    if(v>3.5&&v<4.5){ float w=f3(p*vec3(5.,2.,5.)); base=mix(uB,uD,smoothstep(.3,.7,w)); float l=smoothstep(.42,.5,abs(fract(p.y*5.+n3(p*3.)*.6)-.5)); base*=1.-.45*l; em=uC*.55*(1.-smoothstep(-1.,-.1,p.y)); gl=.5; return; }
    if(v>9.5&&v<10.5){ vec3 w=vor(p*vec3(7.,9.,7.)); float k=smoothstep(.0,.22,w.y); base=mix(uB*.5,mix(uB,uD,w.z),k); em=uC*(1.-smoothstep(.0,.1,w.y))*(.35+.35*sin(uT*1.7+p.y*5.)); gl=.85; me=.15; return; }
    vec3 w=vor(p*2.2+.3*f3(p*3.)+v*4.); float k=1.-smoothstep(.02,.17,w.y),fl=n3(p*6.-vec3(0.,uT*.45,0.)); base=mix(uB*.45,uB*1.25,f3(p*6.+w.z*4.)); base=mix(base,uD,smoothstep(.62,.75,f3(p*3.+7.))*.55); base=mix(base,uC*.5,k);
    vec3 glut=mix(uC,uA,clamp(k*k*(.5+.8*fl),0.,1.)); em=glut*k*(.85+.25*sin(uT*1.8+w.z*20.))+uC*(1.-smoothstep(.0,.42,w.y))*.28; gl=.2;`,
  boden2: `if(v>4.5&&v<5.5){ vec3 d=normalize(transpose(vRot)*(vW-cameraPosition)); float s=0.; for(int i=0;i<7;i++){ float k=float(i),t=uT*(.12+.035*k)+k*2.4; vec3 c=vec3(.13*sin(k*2.1+uT*.2),sin(t)*.86,.13*cos(k*3.7)); float R=.30-.022*k; R*=1.-.28*abs(c.y); vec3 o=c-p; float a=length(o-d*dot(o,d))/R; s+=exp(-a*a*1.5); } s+=1.3*(1.-smoothstep(-1.,-.72,p.y));
      float f=smoothstep(.40,.47,s); vec3 gr=mix(uD,uB,smoothstep(-.9,.9,p.y)); base=mix(gr*(.55+.4*nv),mix(uC,uA,smoothstep(.4,1.4,s)),f); em=base*(.18+.3*f)+uC*.35*smoothstep(.12,.42,s)*(1.-f); glow=.35+.4*f; gl=1.; return; }
    if(v>8.5&&v<9.5){ float x=length(p-vec3(0.,.1,0.)),w=f3(vec3(atan(p.y,p.x)*9.,x*2.5-uT*.35,p.z*3.)); base=mix(uA,uC,smoothstep(.25,.95,x+w*.35)); base=mix(base,uD,smoothstep(1.0,1.65,x+w*.4)); float st=sin(atan(p.y-.2,abs(p.x)-.3)*34.+x*3.)*.5+.5; base=mix(base,base*vec3(.75,.28,.5),st*.6*smoothstep(.35,.7,x)); base*=.7+.4*w+1.2*clamp(p.z+.05,0.,.25); em=base*.2+uA*smoothstep(.62,.72,w)*.5; glow=.5; gl=.3; return; }
    float a=n3(p*3.2-vec3(0.,uT*.2,0.)),w=f3(p*3.4+a*1.7-vec3(uT*.07,uT*.16,0.)); base=mix(uC*.9,uA,smoothstep(.40,.66,w)); base=mix(base,uC*.45,1.-smoothstep(.28,.42,w)); em=uA*smoothstep(.56,.70,w)*.35; glow=.8; gl=.5;`,
  welten: {
    schmelztiegel: {
      f: ['#ffe45a', '#3a5878', '#ff5a1a', '#5ac0c8'], v: 2, bau: (b) => {
        b.neig = 0.12; b.kipp = 0.5; b.luft = ['#ff8a3a', 0.12]; const n = b.n(44, 18), st: Anstrich = { s: 'metall', c: '#8ab0d0', c2: '#2a3a68' };
        b.teil(F.dreh([[0.01, -0.86], [0.4, -0.82], [0.76, -0.6], [0.98, -0.22], [1.02, 0.1]], n), { s: 'boden' });
        b.teil(F.dreh([[1.0, 0.08], [1.12, 0.1], [1.15, 0.18], [1.1, 0.26], [0.98, 0.26], [0.92, 0.16], [0.92, 0]], n), st);
        b.teil(F.dreh([[0.94, 0.08], [0.6, 0.11], [0.3, 0.13], [0.001, 0.14]], n), { s: 'boden2' });
        // Griffe mit Ringen, drei Füße
        for (const s of [-1, 1]) { b.teil(F.kugel(0.13, 2).translate(s * 1.1, 0.02, 0), st); b.teil(F.reif(0.2, 0.05, b.n(20, 10)).rotateX(Math.PI / 2).translate(s * 1.22, -0.18, 0), { s: 'metall', c: '#ffd06a', c2: '#c0602a', um: { art: 'wiege', t: 1.1, amp: 0.18, ph: s, piv: v3(s * 1.2, 0, 0), ax: v3(0, 0, 1) } }); }
        for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; b.teil(glied(pol(a, 0.6, -0.62), pol(a, 0.86, -1.1), 0.15, 0.08), st); }
        // übergelaufene Tropfen
        for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2, l = 0.25 + 0.4 * b.z.next(), d = 0.055 + 0.03 * b.z.next(); b.teil(schlauch([pol(a, 0.95, 0.16), pol(a, 1.1, 0.29), pol(a, 1.19, 0.14), pol(a, 1.13, 0.1 - l * 0.6), pol(a, 1.09 - l * 0.16, 0.05 - l)], (t) => d * (t < 0.75 ? 0.8 : 0.8 + 2 * (t - 0.75) - 12 * Math.max(0, t - 0.92)), b.n(14, 7), 6), { s: 'boden2' }); }
        // Insel mit Schlot und Blasen in der Suppe
        const k = vnoise(8); b.teil(F.knolle(b.n(6, 3), (v) => 1 + 0.3 * k(v.x * 2, v.y * 2, v.z * 2), true).scale(0.33, 0.16, 0.28).translate(-0.12, 0.16, -0.1), { s: 'fels', c: '#7a6ab0', c2: '#2a2050' });
        b.teil(F.dreh([[0.24, 0.16], [0.13, 0.36], [0.09, 0.5], [0.05, 0.49]], b.n(12, 6)).translate(-0.12, 0.05, -0.1), { s: 'fels', c: '#8a7ac0', c2: '#2a2050' }); b.teil(flamme(0.34, 0.075, 7).translate(-0.12, 0.5, -0.1), { s: 'licht', c: '#fff2a0', c2: '#ff7a1a', um: { art: 'puls', t: 3, amp: 0.13, piv: v3(-0.12, 0.5, -0.1) } });
        for (let i = 0; i < 9; i++) { const p = pol(i * 2.4 + 1, 0.42 + 0.36 * b.z.next(), 0.1); b.teil(ei(p, 0.09, 0.075, 0.09, b.n(3, 1)).scale(1, 1, 1), { s: 'boden2', um: { art: 'puls', t: 1.6 + b.z.next(), amp: 0.5, ph: i, piv: p } }); }
        b.funken({ n: 34, c: '#ffc04a', c2: '#ff5a1a', art: 'steig', size: 1, r: 1.2 });
      },
    },
    glutwuerfel: {
      f: ['#ffd84a', '#6a2a8a', '#ff4a2a', '#c03a7a'], v: 3, bau: (b) => {
        b.neig = 0.35; b.kipp = 0.5; b.tempo = 0.22; b.luft = ['#ff5a6a', 0.14];
        b.teil(quader(1.42, 1.42, 1.42, 0.1), { s: 'boden2' });
        for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
          if (!x && !y && !z) continue; const d = v3(x, y, z), eck = Math.abs(x) + Math.abs(y) + Math.abs(z) === 3, los = eck && (x === -y || z === y), h = los ? 0.16 : 0;
          b.teil(quader(0.5, 0.5, 0.5, 0.05).translate(x * 0.56, y * 0.56, z * 0.56).translate(x * h, y * h, z * h), { s: 'boden', ...(los ? { um: { art: 'schweb', t: 0.9, amp: 0.07, ph: x + z * 2, ax: d } } : {}) });
        }
        // Flämmchen tanzen auf der Oberseite
        for (const [x, z, h] of [[0, 0, 0.5], [-0.5, 0.1, 0.32], [0.45, -0.15, 0.36], [0.1, 0.55, 0.28]] as const) { b.teil(flamme(h, h * 0.27, b.n(9, 5)).translate(x, 0.8, z), { s: 'licht', c: '#ffd24a', c2: '#ff4a2a', um: { art: 'puls', t: 3.4, amp: 0.14, ph: x * 9, piv: v3(x, 0.8, z) } }); b.teil(flamme(h * 0.6, h * 0.17, 6).translate(x + 0.03, 0.8, z + h * 0.17), { s: 'licht', c: '#ffffe0', c2: '#ffe06a' }); }
        b.funken({ n: 30, c: '#ffb03a', c2: '#ff4a6a', art: 'steig', size: 1, r: 1.25 });
      },
    },
    basaltorgel: {
      f: ['#ffe06a', '#2a3a9a', '#ff6a1a', '#4a8ad8'], v: 4, bau: (b) => {
        b.neig = 0.08; b.kipp = 0.3; b.tempo = 0.22; b.luft = ['#5a8aff', 0.1]; const r = 0.165;
        for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
          const x = (i + j / 2) * r * 1.8, z = j * r * 1.56, d = Math.hypot(x, z); if (d > 0.98) continue;
          // außen niedrig, innen hohe Pfeifen, unten hängen kurze Stümpfe
          const h = d < 0.2 ? 1.62 : d < 0.4 ? 1.3 : d < 0.65 ? 0.78 : 0.34, o = -0.6 + h * (0.86 + 0.28 * b.z.next()), u = -1.25 + d * 0.65 + 0.24 * b.z.next(), sa = (g: G): G => flach(g).translate(x, 0, z);
          b.teil(sa(F.zyl(r * 0.96, r * 0.96, o - u, 6).translate(0, u, 0)), { s: 'boden' }); b.teil(sa(F.zyl(r * 0.96, r * 0.8, 0.05, 6).translate(0, o, 0)), { s: 'metall', c: '#a8d0ff', c2: '#4a5ac0' });
          b.teil(sa(F.zyl(r * 0.58, r * 0.56, 0.02, 6).translate(0, o + 0.045, 0)), d < 0.4 || b.z.next() > 0.4 ? { s: 'licht', c: '#ffe88a', c2: '#ff7a1a' } : { s: 'glanz', c: '#1a1a4a', c2: '#3a4ab0' });
          // Pfeifenmund: glühender Spalt mit Lippe, ringsum an den hohen Säulen
          if (d < 0.65) for (let q = 0; q < 6; q += 2) { const a = (q + 0.5) * 1.0472, m = pol(a, r * 0.84), y = d < 0.4 ? o - 0.4 : o - 0.32; b.teil(F.box(0.13, 0.055, 0.03).rotateY(Math.PI / 2 - a).translate(x + m.x, y, z + m.z), { s: 'licht', c: '#ffe07a', c2: '#ff6a1a' }); b.teil(flach(F.kegel(0.09, 0.22, 3)).scale(1, 1, 0.3).rotateY(Math.PI / 2 - a).translate(x + m.x, y + 0.03, z + m.z), { s: 'metall', c: '#b8dcff', c2: '#5a6ad0' }); }
          // Lava läuft über den Rand
          if (d > 0.65 && b.z.next() > 0.45) { const a = Math.atan2(z, x), l = 0.25 + 0.45 * b.z.next(), p = (k: number, y: number): P => v3(x, 0, z).add(pol(a, k, y)); b.teil(schlauch([p(0, o + 0.05), p(r * 0.9, o + 0.07), p(r * 1.08, o - 0.06), p(r * 1.05, o - l)], (t) => 0.045 + 0.02 * t - 0.6 * Math.max(0, t - 0.9), b.n(10, 5), 6), { s: 'boden2' }); }
        }
        b.ring({ c: '#ffb04a', c2: '#3a4ac0', art: 'staub', r0: 1.25, r1: 1.6, neig: 0.22 }); b.funken({ n: 30, c: '#ffc05a', c2: '#6aa8ff', art: 'steig', size: 1, r: 1.2 });
      },
    },
    glutkrone: {
      f: ['#ffe07a', '#4a3040', '#ff4a12', '#8a6a78'], v: 1, bau: (b) => {
        const n = vnoise(3); b.neig = 0.3; b.tempo = 0.2; b.luft = ['#ff7a3a', 0.5]; b.koerper((v) => 0.92 + 0.06 * n(v.x * 2, v.y * 2, v.z * 2), 22);
        // Vulkane mit glühendem Schlund und Lavastrom
        b.streu(9, (_z, i) => { const h = i % 3 ? 0.2 : 0.36, r = i % 3 ? 0.17 : 0.29; return [{ g: F.dreh([[r, -0.03], [r * 0.72, h * 0.35], [r * 0.45, h * 0.8], [r * 0.36, h], [r * 0.28, h * 0.98], [r * 0.18, h * 0.8]], b.n(14, 7)), a: { s: 'fels', c: '#7a5262', c2: '#2a1a28' } }, { g: F.kugel(r * 0.3, 2).scale(1, 0.4, 1).translate(0, h * 0.86, 0), a: { s: 'licht', c: '#ffe88a', c2: '#ff5a1a' } },
          { g: F.rohr([0, 1, 2, 3].map((k) => v3(r * (0.34 + 0.2 * k), h * (0.98 - 0.3 * k), 0.03 * Math.sin(k * 2 + i))), r * 0.13, b.n(8), 5), a: { s: 'licht', c: '#ffc04a', c2: '#ff3a0a' } }]; }, { size: [0.85, 1.2], tief: 0.03 });
        b.ring({ c: '#ffb04a', c2: '#6a2a2a', art: 'staub', r0: 1.35, r1: 1.75, neig: 0.3 });
        b.funken({ n: 46, c: '#ffb03a', c2: '#ff4a1a', art: 'steig', size: 1 });
      },
    },
    lavalampe: {
      f: ['#ffe45a', '#5a2ad8', '#ff5a2a', '#e02aa0'], v: 5, bau: (b) => {
        b.neig = 0.2; b.tempo = 0.3; b.luft = ['#ff5ac0', 0.1]; const n = b.n(40, 18), me: Anstrich = { s: 'metall', c: '#7af0e8', c2: '#1a6a98' };
        b.teil(F.dreh([[0.36, -0.98], [0.5, -0.72], [0.56, -0.42], [0.54, -0.1], [0.45, 0.36], [0.33, 0.8], [0.27, 0.98]], n), { s: 'boden2' });
        // Fuß und Hut aus türkisem Blech, Goldringe
        b.teil(F.dreh([[0.001, -1.62], [0.66, -1.62], [0.66, -1.54], [0.5, -1.38], [0.27, -1.24], [0.4, -1.06], [0.39, -0.96]], n), me); b.teil(F.dreh([[0.3, 0.96], [0.285, 1.04], [0.17, 1.42], [0.08, 1.48], [0.001, 1.49]], n), me);
        for (const [r, y] of [[0.39, -0.96], [0.29, 0.98], [0.66, -1.56], [0.28, -1.24]] as const) b.teil(F.reif(r, 0.035, n).translate(0, y, 0), { s: 'metall', c: '#ffd86a', c2: '#d07a2a' });
        b.teil(F.kugel(0.09, b.n(3, 2)).translate(0, 1.55, 0), { s: 'licht', c: '#fff0a0', c2: '#ff8a3a' });
        for (let i = 0; i < 7; i++) b.teil(F.kugel(0.045, 2).translate(...(pol(i * 0.898, 0.6, -1.47).toArray() as [number, number, number])), { s: 'licht', c: '#ffe88a', c2: '#ff5a9a' });
        // ein entwischter Tropfen kreist
        b.mond(F.kugel(1, b.n(5, 3)), { s: 'glanz', c: '#ff7a2a', c2: '#ffd84a', glow: 0.5 }, { r: 1.02, size: 0.16, t: 0.7, neig: 0.3 }); b.mond(F.kugel(1, b.n(4, 2)), { s: 'glanz', c: '#ff4a9a', c2: '#ffb0d0', glow: 0.4 }, { r: 0.95, size: 0.09, t: 0.7, neig: 0.3, ph: 0.45 });
        b.funken({ n: 22, c: '#ff9ad8', c2: '#ffe07a', art: 'glueh', size: 1.2, r: 1.1 });
      },
    },
    glutpanzer: {
      f: ['#ffe06a', '#7a2a4a', '#ff5a1a', '#d05a5a'], v: 6, bau: (b) => {
        b.neig = 0.05; b.kipp = 0.22; b.tempo = 0.2; b.luft = ['#ff8a4a', 0.08]; const ha: Anstrich = { s: 'fels', c: '#5ae0c0', c2: '#1a7a90' }, d = b.n(6, 3);
        b.teil(F.knolle(b.n(20, 7), (v) => (v.y < 0 ? 0.98 : 1)).scale(1.02, 0.66, 0.86).translate(0.1, 0, 0), { s: 'boden' });
        b.teil(ei(v3(0.1, -0.2, 0), 1.0, 0.36, 0.84, b.n(8, 4)), { s: 'fels', c: '#ffe0a0', c2: '#d08a5a' }); b.teil(F.reif(1, 0.075, b.n(36, 18)).scale(1.06, 1, 0.9).translate(0.1, -0.1, 0), { s: 'fels', c: '#ffb06a', c2: '#a03a4a' });
        // Vulkan obenauf
        b.teil(F.dreh([[0.52, 0.4], [0.34, 0.66], [0.21, 0.94], [0.17, 1.02], [0.11, 0.92]], b.n(16, 8)).translate(0.14, 0, 0), { s: 'fels', c: '#a04a62', c2: '#401a38' }); b.teil(F.kugel(0.14, 2).scale(1, 0.5, 1).translate(0.14, 0.96, 0), { s: 'boden2' });
        for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.6; b.teil(schlauch([pol(a, 0.12, 1.0), pol(a, 0.24, 0.9), pol(a + 0.12, 0.35, 0.68), pol(a, 0.5, 0.52), pol(a - 0.1, 0.66, 0.44)].map((p) => p.add(v3(0.14, 0, 0))), (t) => 0.04 + 0.02 * t - 0.05 * Math.max(0, t - 0.8) * 5 * 0.9, b.n(12, 6), 6), { s: 'boden2' }); }
        b.teil(flamme(0.36, 0.1, 8).translate(0.14, 0.96, 0), { s: 'licht', c: '#ffe45a', c2: '#ff6a1a', um: { art: 'puls', t: 3, amp: 0.16, piv: v3(0.14, 0.96, 0) } });
        // Kopf mit großen Augen, vier Beine, Schwanz
        const um = { art: 'wiege' as const, t: 1.1, amp: 0.09, piv: v3(-0.8, -0.1, 0), ax: v3(0, 0, 1) }; b.teil(schlauch([v3(-0.7, -0.2, 0), v3(-1.0, -0.08, 0), v3(-1.24, 0.14, 0)], (t) => 0.24 - 0.05 * t, b.n(8, 4), 10), { ...ha, um }); b.teil(ei(v3(-1.36, 0.24, 0), 0.32, 0.26, 0.27, d), { ...ha, um }); b.teil(ei(v3(-1.54, 0.16, 0), 0.18, 0.15, 0.2, d), { ...ha, um });
        for (const s of [-1, 1]) {
          b.teil(ei(v3(-1.46, 0.33, s * 0.19), 0.095, 0.115, 0.08, d), { s: 'glanz', c: '#ffffff', c2: '#d0f0ff', um }); b.teil(ei(v3(-1.52, 0.33, s * 0.23), 0.055, 0.075, 0.05, 3), { s: 'glanz', c: '#1a1030', c2: '#4a2a7a', um }); b.teil(F.kugel(0.02, 1).translate(-1.565, 0.37, s * 0.245), { s: 'licht', c: '#ffffff', um });
          for (const x of [-0.5, 0.72]) { const w = { art: 'wiege' as const, t: 1.1, amp: 0.13, ph: x * 3 + s, piv: v3(x, -0.2, s * 0.5), ax: v3(0, 0, 1) }; b.teil(schlauch([v3(x, -0.15, s * 0.5), v3(x + (x < 0 ? -0.1 : 0.1), -0.42, s * 0.76), v3(x + (x < 0 ? -0.14 : 0.12), -0.74, s * 0.82)], () => 0.19, b.n(6, 3), 9), { ...ha, um: w }); b.teil(ei(v3(x + (x < 0 ? -0.2 : 0.06), -0.76, s * 0.83), 0.27, 0.11, 0.22, d), { ...ha, um: w }); for (let k = -1; k < 2; k++) b.teil(F.kugel(0.05, 1).translate(x + (x < 0 ? -0.44 : -0.18), -0.78, s * 0.83 + k * 0.12), { s: 'glanz', c: '#ffe8b0', c2: '#ffb06a', um: w }); }
        }
        b.teil(schlauch([v3(0.95, -0.2, 0), v3(1.25, -0.22, 0), v3(1.5, -0.08, 0)], (t) => 0.13 * (1 - t) + 0.005, b.n(8, 4), 7), ha); b.funken({ n: 26, c: '#ffc04a', c2: '#ff5a1a', art: 'steig', size: 1 });
      },
    },
    feuerfall: {
      f: ['#fff07a', '#5a2a5a', '#ff6a1a', '#a85a9a'], v: 7, bau: (b) => {
        const k = vnoise(21); b.neig = 0.08; b.kipp = 0.32; b.tempo = 0.22; b.luft = ['#ff9a4a', 0.12]; const n = b.n(36, 16);
        const insel = (R: number, h: number, y: number, s: number): void => { b.teil(F.knolle(b.n(13, 5), (v) => { const w = 1 + 0.16 * k(v.x * 2.6 + s, v.y * 2.6, v.z * 2.6); return v.y > 0 ? w : w * (1 - 0.35 * (1 - Math.abs(v.y)) * -v.y * 2); }).scale(R, h, R).translate(0, y, 0), { s: 'boden' }); };
        // oben kleiner Kessel, unten breites Becken; Felsgrate rundum
        const kranz = (R: number, y: number, m: number, g: number): void => { for (let i = 0; i < m; i++) { const a = (i / m) * 6.283 + 0.2 * b.z.next(), p = pol(a, R, y); b.teil(F.stelle(flach(F.dreh([[g, -g], [g * 0.85, g * 0.5], [g * 0.45, g * (1.2 + b.z.next())], [0.001, g * (1.9 + 1.2 * b.z.next())]], 5)), p, pol(a, 0.35, 1)), { s: 'fels', c: '#c87ad0', c2: '#4a1a6a' }); } };
        insel(0.62, 0.5, 0.86, 0); b.teil(F.dreh([[0.58, 1.12], [0.25, 1.17], [0.001, 1.18]], n), { s: 'boden2' }); kranz(0.55, 1.1, 9, 0.11);
        insel(1.12, 0.66, -0.66, 5); b.teil(F.dreh([[1.02, -0.3], [0.5, -0.26], [0.001, -0.25]], n), { s: 'boden2' }); kranz(1.07, -0.32, 17, 0.16);
        // drei Fälle, die unten aufgischten
        for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.35, br = i % 2 ? 0.13 : 0.2, q = v3(-Math.sin(a), 0, Math.cos(a)); b.teil(doppelt(tuch((u, w) => { const x = (w - 0.5) * 2, r = 0.42 + 0.3 * Math.min(1, u * 3) + 0.05 * u, y = u < 0.2 ? 1.2 - u * u * 2 : 1.12 - (u - 0.2) * 1.72; return pol(a, r + 0.05 * (1 - x * x), y).addScaledVector(q, x * br * (1 + 0.35 * u)); }, b.n(14, 7), 5)), { s: 'boden2' });
          for (let j = 0; j < 5; j++) { const p = pol(a + (j - 2) * 0.13, 0.74 + 0.06 * (j % 2), -0.24); b.teil(ei(p, 0.1, 0.085, 0.1, b.n(3, 1)), { s: 'licht', c: '#fff6b0', c2: '#ffb03a', um: { art: 'puls', t: 2.6, amp: 0.3, ph: j * 1.9 + i, piv: p } }); } }
        // Kegel im Becken, herausgebrochene Steine
        for (const [a, r, h] of [[0.95, 0.72, 0.34], [3.3, 0.7, 0.26], [5.4, 0.74, 0.3]] as const) { const p = pol(a + 0.35, r, -0.3); b.teil(F.kegel(0.15, h, b.n(8, 5)).translate(p.x, p.y, p.z), { s: 'fels', c: '#c07ab8', c2: '#3a1a4a' }); }
        for (let i = 0; i < 7; i++) b.teil(F.knolle(1, (v) => 1 + 0.3 * k(v.x * 3 + i, v.y * 3, v.z * 3), true).scale(0.09, 0.07, 0.08).translate(...(pol(i * 0.9, 0.95 + 0.25 * b.z.next(), 0.25 + 0.7 * b.z.next()).toArray() as [number, number, number])), { s: 'fels', c: '#b06aa8', c2: '#3a1a4a', um: { art: 'schweb', t: 0.8, amp: 0.06, ph: i * 2 } });
        b.funken({ n: 40, c: '#ffd05a', c2: '#ff6a2a', art: 'steig', size: 1.1, r: 1.2 });
      },
    },
    hammerschlag: {
      f: ['#ffe86a', '#3a3a6a', '#ff5a12', '#6a6ab8'], v: 12, bau: (b) => {
        b.neig = 0.06; b.kipp = 0.24; b.tempo = 0.24; b.luft = ['#ff9a4a', 0.08]; const st: Anstrich = { s: 'metall', c: '#8ac0ff', c2: '#3a4aa0' }, go: Anstrich = { s: 'metall', c: '#ffd86a', c2: '#e0702a' };
        // Schlackensockel, darauf der Amboss mit Horn
        const k = vnoise(4); b.teil(F.knolle(b.n(14, 5), (v) => 1 + 0.12 * k(v.x * 2.4, v.y * 2.4, v.z * 2.4)).scale(0.86, 0.5, 0.74).translate(0, -1.0, 0), { s: 'boden' });
        const am: [number, number][] = [[-0.62, -0.72], [0.62, -0.72], [0.62, -0.56], [0.36, -0.44], [0.28, -0.16], [0.4, 0.06], [0.86, 0.12], [0.86, 0.38], [-0.62, 0.38], [-0.62, 0.12], [-0.38, 0.04], [-0.28, -0.16], [-0.36, -0.44], [-0.62, -0.56]];
        b.teil(F.platte(am, 0.62), st); b.teil(schlauch([v3(-0.55, 0.2, 0), v3(-0.95, 0.22, 0), v3(-1.38, 0.34, 0)], (t) => 0.18 * (1 - t) ** 0.7 + 0.004, b.n(14, 6), b.n(12, 7)), st); b.teil(quader(1.52, 0.07, 0.68, 0.025).translate(0.12, 0.38, 0), { s: 'metall', c: '#d8ecff', c2: '#6a8ae0' });
        for (const s of [-1, 1]) b.teil(F.stern(6, 0.5, 0.05).scale(0.15, 0.15, 1).translate(0, -0.16, s * 0.32), go); b.teil(quader(1.3, 0.1, 0.68, 0.03).translate(0, -0.68, 0), go);
        // glühende Klinge
        b.teil(F.platte([[-1.0, 0], [-0.72, 0.1], [0.42, 0.1], [0.42, -0.1], [-0.72, -0.1]], 0.05).rotateX(Math.PI / 2).rotateY(-0.35).translate(0, 0.46, 0), { s: 'licht', c: '#fff6b0', c2: '#ff8a1a' }); b.teil(quader(0.07, 0.09, 0.4, 0.02).translate(0.44, 0, 0).rotateY(-0.35).translate(0, 0.46, 0), go); b.teil(F.stab(0.045, 0.28).rotateZ(Math.PI / 2).translate(0.64, 0, 0).rotateY(-0.35).translate(0, 0.46, 0), { s: 'stoff', c: '#ff4a6a', c2: '#a01a5a' }); b.teil(F.kugel(0.065, 2).translate(0.83, 0, 0).rotateY(-0.35).translate(0, 0.46, 0), go);
        // Hammer schwingt über der Klinge, darunter der Schlagstern
        const um = { art: 'wiege' as const, t: 1.7, amp: 0.2, piv: v3(1.05, 1.0, 0), ax: v3(0, 0, 1) }, hm = (g: G): G => g.rotateZ(0.22).scale(1.15, 1.15, 1.15).translate(-0.16, 1.0, 0);
        b.teil(hm(quader(0.34, 0.62, 0.36, 0.05)), { ...st, um }); for (const y of [-0.32, 0.32]) b.teil(hm(quader(0.4, 0.13, 0.42, 0.04).translate(0, y, 0)), { ...go, um }); b.teil(hm(quader(1.05, 0.11, 0.11, 0.035).translate(0.58, 0, 0)), { s: 'holz', c: '#ff9a6a', c2: '#8a2a4a', um }); b.teil(hm(F.kugel(0.1, 2).translate(1.12, 0, 0)), { ...go, um });
        for (let i = 0; i < 10; i++) { const a = i * 0.628 + 0.2, l = i % 2 ? 0.2 : 0.34; b.teil(F.stelle(F.kegel(0.028, l, 4), v3(-0.18 + Math.cos(a) * 0.12, 0.52, Math.sin(a) * 0.12), v3(Math.cos(a), 0.55, Math.sin(a))), { s: 'licht', c: '#ffffd0', c2: '#ffb02a', um: { art: 'puls', t: 3.4, amp: 0.5, ph: 1.6, piv: v3(-0.18, 0.5, 0) } }); }
        b.ring({ c: '#ffc05a', c2: '#ff4a1a', art: 'staub', r0: 1.35, r1: 1.6, neig: 0.2, alpha: 0.7 }); b.funken({ n: 50, c: '#fff0a0', c2: '#ff7a1a', art: 'steig', size: 1.2, r: 1.2 });
      },
    },
    kernbruch: {
      f: ['#fff6a0', '#4a2a8a', '#ff5a1a', '#2ab8c8'], v: 8, bau: (b) => {
        b.neig = 0.45; b.kipp = 0.4; b.tempo = 0.26; b.luft = ['#ffb04a', 0.6]; const k = vnoise(12), nu = b.n(60, 24), nw = b.n(20, 7);
        for (const s of [1, -1]) {
          const rand = (a: number): number => 0.07 * k(Math.cos(a) * 3 + s * 5, Math.sin(a) * 3, 2) + 0.05 * k(Math.cos(a) * 8, Math.sin(a) * 8, s), R = (x: number, y: number, z: number): number => 0.93 + 0.05 * k(x * 2.3, y * 2.3 + s * 4, z * 2.3);
          // Schale vom gezackten Rand bis zum Pol, Bruchfläche vom Rand bis zur Mitte
          b.teil(tuch((u, w) => { const a = -u * 6.2832 * s, h = w * 1.5708, y0 = rand(a) * (1 - w), x = Math.cos(a) * Math.cos(h), z = Math.sin(a) * Math.cos(h), y = Math.sin(h), r = R(x, y, z); return v3(x * r, s * (0.36 + y * r + y0), z * r); }, nu, nw).scale(1, 1, 1), { s: 'boden' });
          b.teil(tuch((u, w) => { const a = u * 6.2832 * s, r = R(Math.cos(a), 0, Math.sin(a)) * (1 - w); return v3(Math.cos(a) * r, s * (0.36 + rand(a) * (1 - w) ** 3 + 0.05 * w), Math.sin(a) * r); }, nu, b.n(9, 4)), { s: 'boden' });
        }
        // Kern und Feuerbögen, die beide Hälften halten
        b.teil(F.kugel(0.47, b.n(9, 4)), { s: 'boden2', um: { art: 'puls', t: 1.8, amp: 0.05 } });
        for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.15 * b.z.next(), r = 0.68 + 0.14 * (i % 2), z = (): number => b.z.range(-0.07, 0.07); b.teil(schlauch([pol(a, r, -0.42), pol(a + z(), r + 0.07 + z(), -0.13), pol(a + z(), r + 0.09 + z(), 0.07), pol(a, r, 0.42)], (t) => 0.026 - 0.05 * t * (1 - t), b.n(10, 5), 5), { s: 'licht', c: '#ffffc8', c2: '#ffb03a', um: { art: 'dreh', t: 0.35 } }); }
        for (let i = 0; i < b.n(26, 14); i++) { const p = pol(i * 2.4, 0.85 + 0.45 * b.z.next(), b.z.range(-0.16, 0.16)), g = 0.03 + 0.06 * b.z.next() ** 2; b.teil(F.knolle(1, () => 1, true).scale(g * 1.3, g, g).rotateY(i).translate(p.x, p.y, p.z), i % 3 ? { s: 'fels', c: '#7a5ac8', c2: '#2a1a5a', um: { art: 'dreh', t: 0.22 } } : { s: 'licht', c: '#ffd86a', c2: '#ff5a1a', um: { art: 'dreh', t: 0.22 } }); }
        // Kristalle auf der heilen Außenseite
        for (const s of [1, -1]) for (let i = 0; i < 7; i++) { const h = 0.75 + 0.6 * b.z.next(), a = i * 0.9 + s, d = v3(Math.cos(a) * Math.cos(h), s * Math.sin(h), Math.sin(a) * Math.cos(h)); b.teil(F.stelle(F.gem(5, 0.2 + 0.18 * b.z.next(), 0.06), d.clone().multiplyScalar(0.9).add(v3(0, s * 0.36, 0)), d), { s: 'kristall', c: '#7afff0', c2: '#1a7ac8', glow: 0.15 }); }
        b.funken({ n: 50, c: '#ffe07a', c2: '#ff6a2a', art: 'kreis', size: 1, r: 1.05 });
      },
    },
    aschevogel: {
      f: ['#ffcf3a', '#4a2a5a', '#ff6a1a', '#ff1a7a'], v: 9, bau: (b) => {
        b.neig = 0; b.kipp = 0.08; b.tempo = 0.18; b.luft = ['#ff7a3a', 0.14]; const L: Anstrich = { s: 'boden2' }, d = b.n(6, 3);
        const feder = (o: P, dir: P, l: number, br: number, um?: Anstrich['um']): void => { const g = F.blatt(br / l, 0.12, b.n(5, 2)).scale(l, l, l), y = dir.clone().normalize(), z = v3(0, 0.1, 1).addScaledVector(y, -y.z - 0.1 * y.y).normalize(), x = y.clone().cross(z); b.teil(g.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition(o)), { ...L, um }); };
        // Aschenest, aus dem er aufsteigt
        const k = vnoise(6); b.teil(F.knolle(b.n(12, 5), (v) => 1 + 0.12 * k(v.x * 3, v.y * 3, v.z * 3)).scale(0.56, 0.36, 0.5).translate(0, -1.2, 0), { s: 'boden' });
        // Rumpf, Hals, Kopf
        b.teil(ei(v3(0, 0.02, 0), 0.27, 0.42, 0.26, d), L); b.teil(schlauch([v3(0, 0.25, 0), v3(0, 0.55, 0.1), v3(0.02, 0.8, 0.02), v3(0, 1.0, 0.12)], (t) => 0.2 - 0.09 * t, b.n(12, 6), 9), L); b.teil(ei(v3(0, 1.06, 0.15), 0.15, 0.14, 0.17, d), { s: 'licht', c: '#fff6a0', c2: '#ffa02a' });
        b.teil(F.stelle(F.kegel(0.06, 0.24, 6), v3(0, 1.05, 0.27), v3(0, -0.35, 1)), { s: 'glanz', c: '#ff3a5a', c2: '#ffb0a0' }); for (const s of [-1, 1]) b.teil(F.kugel(0.035, 2).translate(s * 0.1, 1.1, 0.25), { s: 'glanz', c: '#1a4ae0', c2: '#7af0ff', glow: 0.3 });
        for (let i = -2; i <= 2; i++) feder(v3(i * 0.03, 1.14, 0.06), v3(i * 0.34, 1, -0.35), 0.42 - 0.05 * Math.abs(i), 0.07);
        // Schwingen: drei Federreihen, schlagen langsam
        for (const s of [-1, 1]) {
          const um = { art: 'wiege' as const, t: 1.3, amp: 0.13 * s, piv: v3(s * 0.15, 0.25, 0), ax: v3(0, 0, 1) }, arm = new THREE.CatmullRomCurve3([v3(s * 0.12, 0.25, 0), v3(s * 0.5, 0.46, -0.05), v3(s * 0.8, 0.74, -0.08), v3(s * 0.92, 0.88, -0.08)]);
          b.teil(schlauch(arm.points, (t) => 0.1 - 0.06 * t, b.n(10, 5), 7), { ...L, um });
          const m = b.n(12, 8); for (let i = 0; i < m; i++) { const t = i / (m - 1), o = arm.getPointAt(0.12 + 0.88 * t), a = -1.75 + 2.5 * t ** 1.25; feder(o, v3(s * Math.cos(a), Math.sin(a), -0.08), 0.5 + 0.18 * Math.sin(t * 2.2), 0.11, um); }
          const q = b.n(9, 6); for (let i = 0; i < q; i++) { const t = i / (q - 1), a = -1.6 + 2.2 * t; feder(arm.getPointAt(0.1 + 0.85 * t).add(v3(0, 0, 0.06)), v3(s * Math.cos(a), Math.sin(a), 0.02), 0.4, 0.09, um); }
          for (let i = 0; i < 6; i++) { const t = i / 5, a = -1.4 + 1.9 * t; feder(arm.getPointAt(0.08 + 0.8 * t).add(v3(0, 0, 0.11)), v3(s * Math.cos(a), Math.sin(a), 0.06), 0.24, 0.07, um); }
        }
        // lange Schweiffedern mit Augen
        for (let i = -3; i <= 3; i++) { const x = i * 0.25, e = v3(x * 1.3, -1.36 + 0.07 * i * i, 0.62 - 0.03 * i * i), um = { art: 'wiege' as const, t: 0.9, amp: 0.07, ph: i, piv: v3(0, -0.3, 0), ax: v3(0, 0, 1) }; b.teil(schlauch([v3(i * 0.04, -0.28, 0), v3(x * 0.45, -0.65, 0.3), v3(x * 0.85, -1.0, 0.55), e], (t) => 0.05 + 0.015 * Math.sin(t * 9) - 0.02 * t, b.n(14, 6), 6), { ...L, um }); feder(e.clone().add(v3(0, 0.2, 0)), v3(x * 0.4, -1, 0.05), 0.4, 0.14, um); b.teil(ei(e.clone().add(v3(0, 0.02, 0.05)), 0.065, 0.085, 0.045, 3), { s: 'licht', c: '#7afff0', c2: '#1a8aff', um }); }
        b.funken({ n: 70, c: '#ffd84a', c2: '#ff3a6a', art: 'steig', size: 1.3, r: 1.35 });
      },
    },
    lindwurm: {
      f: ['#fff08a', '#3a2ac0', '#ff6a12', '#2ad0e8'], v: 10, bau: (b) => {
        b.neig = 0.16; b.kipp = 0.12; b.tempo = 0.24; b.luft = ['#ffb04a', 0.7]; b.teil(F.kugel(0.66, b.n(14, 6)), { s: 'boden2' });
        // Leib windet sich zweieinhalb Mal um die Sonne, Kopf oben vorn
        const pf: P[] = []; for (let i = 0; i <= 30; i++) { const t = i / 30, a = 0.9 + t * 14.6, y = -1.12 + 1.95 * t, r = 0.5 + 0.55 * Math.sin(Math.min(1, t * 1.02) * Math.PI) ** 0.6 + (t > 0.9 ? (t - 0.9) * 2.4 : 0); pf.push(pol(-a, r, y + (t > 0.88 ? (t - 0.88) * 2.2 : 0))); }
        const c = new THREE.CatmullRomCurve3(pf), dick = (t: number): number => 0.02 + 0.155 * Math.sin(Math.min(1, t * 1.35) * 1.571) * (t > 0.86 ? 1 - (t - 0.86) * 2.2 : 1);
        b.teil(schlauch(pf, dick, b.n(150, 64), b.n(12, 7)), { s: 'boden' });
        // Rückenkamm nach außen, leuchtend
        const m = b.n(64, 34); for (let i = 2; i < m; i++) { const t = i / m * 0.94, p = c.getPointAt(t), o = v3(p.x, 0, p.z).normalize().add(v3(0, 0.75, 0)).normalize(), h = dick(t); b.teil(F.stelle(F.kegel(h * 0.42, h * 1.5, 4).scale(1, 1, 1), p.addScaledVector(o, h * 0.8), o), { s: 'licht', c: '#8afff4', c2: '#2a7aff' }); }
        const e = c.getPointAt(1), dir = c.getTangentAt(1).add(v3(e.x, 0, e.z).normalize().multiplyScalar(0.55)).setY(0.02).normalize(), hoch = v3(0, 1, 0), quer = dir.clone().cross(hoch).normalize(), M = new THREE.Matrix4().makeBasis(dir, hoch, quer).setPosition(e.clone().addScaledVector(dir, 0.06)), kopf = (g: G, a: Anstrich): void => { b.teil(g.applyMatrix4(M), a); }, d = b.n(5, 3);
        kopf(ei(v3(0.02, 0.05, 0), 0.23, 0.18, 0.2, d), { s: 'boden' }); kopf(quader(0.4, 0.13, 0.22, 0.05).translate(0.32, 0.05, 0), { s: 'boden' }); kopf(quader(0.36, 0.06, 0.18, 0.025).rotateZ(-0.38).translate(0.26, -0.13, 0), { s: 'boden' }); kopf(ei(v3(0.5, 0.12, 0), 0.08, 0.06, 0.1, 3), { s: 'boden' });
        for (const s of [-1, 1]) {
          kopf(ei(v3(0.14, 0.17, s * 0.13), 0.075, 0.06, 0.05, 3), { s: 'licht', c: '#fff2a0', c2: '#ff9a1a' }); kopf(ei(v3(0.175, 0.17, s * 0.165), 0.02, 0.055, 0.02, 2), { s: 'glanz', c: '#1a0a30' });
          kopf(schlauch([v3(-0.06, 0.16, s * 0.1), v3(-0.24, 0.34, s * 0.18), v3(-0.44, 0.4, s * 0.2), v3(-0.56, 0.56, s * 0.17)], (t) => 0.05 * (1 - t) + 0.004, b.n(12, 6), 6), { s: 'metall', c: '#ffe08a', c2: '#ff8a2a' }); kopf(schlauch([v3(-0.28, 0.36, s * 0.18), v3(-0.3, 0.5, s * 0.25), v3(-0.38, 0.6, s * 0.28)], (t) => 0.03 * (1 - t) + 0.004, 6, 5), { s: 'metall', c: '#ffe08a', c2: '#ff8a2a' });
          kopf(schlauch([v3(0.5, 0.08, s * 0.1), v3(0.68, 0.06, s * 0.24), v3(0.66, -0.14, s * 0.4), v3(0.48, -0.26, s * 0.46)], (t) => 0.017 * (1.1 - t), b.n(12, 6), 5), { s: 'licht', c: '#ffe88a', c2: '#ff8a2a', um: { art: 'schweb', t: 1.6, amp: 0.03, ph: s } });
          for (let i = 0; i < 5; i++) kopf(F.stelle(F.kegel(0.055, 0.34 - 0.03 * i, 5), v3(-0.1, 0.1 - i * 0.055, s * 0.14), v3(-1, 0.42 - i * 0.24, s * 0.65)), { s: 'licht', c: '#7afff0', c2: '#2a6aff' }); for (const x of [0.24, 0.34, 0.44]) kopf(F.kegel(0.018, 0.07, 4).rotateX(Math.PI).translate(x, 0, s * 0.085), { s: 'glanz', c: '#ffffff', c2: '#ffe8c0' });
        }
        // Klauen und Schwanzflamme
        for (const t of [0.42, 0.55, 0.72, 0.82]) { const p = c.getPointAt(t), o = v3(p.x, 0, p.z).normalize(), k = p.clone().addScaledVector(o, 0.16).add(v3(0, -0.2, 0)); b.teil(glied(p.clone().addScaledVector(o, 0.06), k, 0.085, 0.045, 7), { s: 'boden' }); for (let i = -1; i <= 1; i++) b.teil(F.stelle(F.kegel(0.025, 0.12, 4), k, o.clone().multiplyScalar(0.5).add(v3(i * 0.5, -0.8, 0))), { s: 'glanz', c: '#ffe8a0', c2: '#ffa04a' }); }
        for (let i = -1; i <= 1; i++) b.teil(F.stelle(flamme(0.36, 0.08, 7), c.getPointAt(0), c.getTangentAt(0).negate().add(v3(0, i * 0.5, 0))), { s: 'licht', c: '#8afff4', c2: '#2a6aff', um: { art: 'puls', t: 2.4, amp: 0.15, piv: c.getPointAt(0) } });
        b.ring({ c: '#7af0ff', c2: '#4a3aff', art: 'bogen', r0: 1.42, r1: 1.62, neig: 0.3, alpha: 0.7 }); b.funken({ n: 60, c: '#ffe07a', c2: '#5ad0ff', art: 'kreis', size: 1.1, r: 1.25 });
      },
    },
  },
});
