import * as THREE from 'three';
import { type Anstrich, type Bau, doppelt, F, familie, fuege, type G, v3, vnoise } from './kit';

type V = THREE.Vector3;
/** Fläche aus Umfang u und Höhe w (0..1), in u geschlossen; außen ist, was links herum (x nach z) von unten nach oben läuft */
export const haut = (nu: number, nw: number, f: (u: number, w: number) => V, zu = true): G => {
  const pos: number[] = [], idx: number[] = [], m = zu ? nu : nu + 1;
  for (let i = 0; i < m; i++) for (let j = 0; j <= nw; j++) { const q = f(i / nu, j / nw); pos.push(q.x, q.y, q.z); if (i < nu && j < nw) { const o = i * (nw + 1) + j, e = ((i + 1) % m) * (nw + 1) + j; idx.push(o, o + 1, e, o + 1, e + 1, e); } }
  return F.netz(pos, idx);
};
/** Schlauch mit veränderlicher Dicke r(t); form = Radius je Winkel (Rippen, platter Bauch) */
export const wurst = (p: V[], r: (t: number) => number, n: number, k: number, form: (a: number, t: number) => number = () => 1): G => {
  const c = new THREE.CatmullRomCurve3(p), q = c.computeFrenetFrames(n), o = c.getSpacedPoints(n);
  return haut(k, n, (u, w) => { const i = Math.round(w * n), a = u * Math.PI * 2, R = Math.max(r(w), 0.001) * form(a, w); return o[i]!.clone().addScaledVector(q.normals[i]!, Math.cos(a) * R).addScaledVector(q.binormals[i]!, -Math.sin(a) * R); });
};
/** weich verschmolzene Kugeln [x, y, z, r] als Körperform für lump/koerper (vom Ursprung aus gesehen) */
export const weich = (ks: number[][], k = 0.12): ((v: V) => number) => (v) => {
  let t = 1.9; for (let i = 0; i < 16; i++) { let d = 9; for (const [x, y, z, r] of ks as [number, number, number, number][]) { const e = Math.hypot(v.x * t - x, v.y * t - y, v.z * t - z) - r, h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; } t -= d; if (d < 0.002) break; } return Math.max(t, 0.05);
};
/** alles, was hierüber gebaut wird, steht gedreht, vergrößert und verschoben in der Welt */
export interface Bauer { teil(g: G, a?: Anstrich): Bauer; n(x: number, min?: number): number }
export const stell = (b: Bauer, ry: number, s = 1, o = v3(0, 0, 0)): Bauer => {
  const m = new THREE.Matrix4().compose(o, new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), ry), v3(s, s, s));
  const w: Bauer = { n: (x, min) => b.n(x, min), teil: (g, a = {}) => { const u = a.um; b.teil(g.clone().applyMatrix4(m), u ? { ...a, um: { ...u, amp: u.art === 'schweb' ? (u.amp ?? 0.1) * s : u.amp, piv: (u.piv ?? v3(0, 0, 0)).clone().applyMatrix4(m), ax: (u.ax ?? v3(0, 1, 0)).clone().transformDirection(m) } } : a); return w; } };
  return w;
};
/** Auge mit Glanzpunkt, Blick nach +z */
export const auge = (b: Bauer, x: number, y: number, z: number, r: number, c = '#2a1430'): void => { b.teil(F.kugel(r, b.n(4, 2)).scale(1, 1.15, 0.7).translate(x, y, z), { s: 'glanz', c, c2: c }).teil(F.kugel(r * 0.34, 1).translate(x - r * 0.3, y + r * 0.45, z + r * 0.62), { s: 'licht', c: '#ffffff', c2: '#ffffff' }); };
/** Farben für boden2: Glasur ist der Normalfall, die Zahl in glow wählt die anderen */
const STANGE = 0.1, GELEE = 0.2;
const beere = (b: Bau, g: (x: G) => G, um?: object): void => { b.teil(g(F.kugel(0.17, b.n(5, 2)).scale(1, 1.15, 1)), { s: 'glanz', c: '#ff2f52', c2: '#ff9a8a', ...um }); for (let i = 0; i < 5; i++) b.teil(g(F.blatt(0.3, 0.3, b.n(3, 1)).scale(0.17, 0.17, 0.17).rotateX(1.25).translate(0, 0.17, 0).rotateY(i * 1.257)), { s: 'matt', c: '#7ae85a', c2: '#2a9a4a', ...um }); };

/** Süßes: Teig als Boden, Glasur als zweiter Stoff */
export default familie({
  hoehe: `if(v<1.5) return .035*f3(p*6.)+.02*n3(p*18.); if(v>4.5&&v<5.5){ float a=atan(p.z,p.x)*3.8197; vec2 g=abs(fract(vec2(a+p.y*5.,a-p.y*5.))-.5); return -.06*smoothstep(.34,.5,max(g.x,g.y)); }
    if(v>8.5&&v<9.5){ float a=atan(p.z,p.x)*2.5465; return .03*sin(a*3.1416+n3(vec3(p.xz*3.,p.y*2.+uT*.8))*5.); } if(v>3.5&&v<4.5||v>7.5&&v<8.5) return .02*n3(p*16.); return 0.;`,
  boden: `if(v<1.5){ float w=f3(p*4.+v*3.); base=mix(uB,uA,smoothstep(.3,.65,w)); base*=.86+.22*n3(p*24.); gl=.15; }
    else if(v<2.5){ float a=fract(atan(p.z,p.x)*.95493); base=mix(uA,uB,smoothstep(.46,.5,a)*smoothstep(1.,.96,a)); base=mix(base,uB*.8,smoothstep(-.7,-.95,p.y)*.5); gl=.35; }
    else if(v<3.5){ vec2 c=p.xy-vec2(0.,.42); float a=fract(atan(c.y,c.x)*.95493-length(c)*1.5)*4.; base=mix(uD,uA,smoothstep(0.,.06,a)); base=mix(base,uB,smoothstep(1.,1.06,a)); base=mix(base,uC,smoothstep(2.,2.06,a)); base=mix(base,uD,smoothstep(3.,3.06,a)); gl=1.; em=base*.08; }
    else if(v<4.5){ base=mix(vD,vC,smoothstep(.15,.6,n3(p*7.)*.5+.5*(n0y()*.5+.5))); base*=.93+.14*n3(p*30.); gl=.4; }
    else if(v<5.5){ float a=atan(p.z,p.x)*3.8197; vec2 g=abs(fract(vec2(a+p.y*5.,a-p.y*5.))-.5); float k=smoothstep(.32,.46,max(g.x,g.y)); base=mix(uB,uA,k*.8+.2*n3(p*9.)); gl=.3; }
    else if(v<6.5){ float a=fract(atan(p.y,p.z)*1.27324+p.x*1.3+.12*sin(p.x*9.)); float k=smoothstep(0.,.03,a)*smoothstep(.5,.47,a); base=mix(uB,uA,k); base=mix(base,uC,smoothstep(.62,.64,a)*smoothstep(.88,.86,a)); gl=1.; em=uC*pow(1.-nv,3.)*.5; }
    else if(v<7.5){ base=mix(uB,uA,smoothstep(.2,.7,n3(p*8.)*.6+.4*n3(p*40.))); em=vec3(1.,.8,1.)*step(.86,n3(p*46.))*(.4+.4*sin(uT*2.+p.x*30.)); gl=.7; }
    else if(v<8.5){ float y=p.y*5.5+.35*n3(p*4.); float k=fract(y); base=mix(uB,uA,.35+.65*n3(p*11.)); base=mix(base,uC,smoothstep(.62,.68,k)*smoothstep(.98,.92,k)); base=mix(base,uD,smoothstep(-.31,-.28,p.y-.16*n3(vec3(q.xz*6.,2.)))); gl=.2; }
    else if(v<9.5){ float l=n3(vec3(q.xz*5.,p.y*1.3+uT*.5)); base=mix(uB,uA,smoothstep(.3,.75,l)*.8); base=mix(base,mix(vec3(.95,.32,.5),vec3(1.,.62,.72),l),smoothstep(.0,.02,p.y)); base=mix(base,mix(vec3(1.,.8,.55),vec3(1.,.95,.84),l),smoothstep(.52,.54,p.y)); float w=n3(vec3(q.xz*9.,p.y*2.6+uT*1.1)); em=uC*smoothstep(.68,.86,w)*.34+uD*pow(1.-nv,3.)*.25; gl=1.; }
    else if(v<10.5){ float a=fract(atan(p.z,p.x)*1.27324); float k=smoothstep(.0,.03,a)*smoothstep(.5,.47,a); base=mix(uA,uB,k); gl=.6; }
    else { float a=atan(p.y-.32,p.x+.12); base=mix(uB,uA,smoothstep(.2,.75,f3(p*5.))); base=mix(base,uB*.7,smoothstep(.3,.42,abs(p.z))*.0); gl=.45; em=uC*smoothstep(.75,1.,sin(a*3.-uT*.8+length(p.xy)*9.)*.5+.5)*.10; }`.replace('n0y()', 'n.y'),
  boden2: `int k=int(vS.y*10.+.5); glow=0.; if(k==0){ float w=n3(p*3.+v); base=mix(uC,uD,smoothstep(.45,.75,w)*.5+pow(1.-nv,2.)*.4); gl=1.; em=uC*.06; }
    else if(k==1){ float w=fract(p.y*5.+(p.x-p.z)*4.); base=mix(vC,vD,smoothstep(.0,.05,w)*smoothstep(.5,.45,w)); gl=1.; }
    else { float w=n3(p*4.+vec3(0.,-uT*.12,0.)); base=mix(vC,vD,pow(1.-nv,1.3)); em=vC*(.14+.4*nv*nv*nv)*(.7+.6*w); gl=1.; if(v>10.5){ vec3 z=vor(p*4.5); float d=smoothstep(.3,.24,z.x)*step(.35,z.z); base=mix(base,vec3(1.,.93,.7),d); em=mix(em,vec3(1.,.75,.3)*(.25+.2*sin(uT*1.6+z.z*40.)),d); } }`,
  welten: {
    kuechlein: {
      f: ['#fff4e0', '#3ac8e0', '#ff9ccc', '#fff0f8'], v: 2, bau: (b) => {
        b.neig = 0.2; b.kipp = 0.22;
        b.teil(haut(b.n(96, 48), b.n(5, 2), (u, w) => { const a = u * 6.2832, z = Math.abs(((u * 24) % 1) - 0.5) * 2, r = (0.6 + 0.32 * w) * (0.955 + 0.075 * z); return v3(Math.cos(a) * r, -1.12 + 0.92 * w, Math.sin(a) * r); }), { s: 'boden' });
        b.teil(F.kugel(0.84, b.n(10, 5)).scale(1, 0.5, 1).translate(0, -0.18, 0), { s: 'matt', c: '#ffc46a', c2: '#c87a3a' }).teil(F.zyl(0.6, 0.6, 0.02, 24).translate(0, -1.12, 0), { s: 'matt', c: '#2a9ab8' });
        // Sahnewirbel mit Rippen
        const sp: V[] = []; for (let i = 0; i <= 44; i++) { const t = i / 44, a = t * 20, r = 0.62 * (1 - t) ** 0.8; sp.push(v3(Math.cos(a) * r, -0.05 + 1.0 * t, Math.sin(a) * r)); }
        b.teil(wurst(sp, (t) => 0.3 * (1 - t * 0.5) * Math.min(1, t * 14 + 0.15) * Math.min(1, (1 - t) * 12), b.n(110, 40), b.n(20, 8), (a) => 1 + 0.1 * Math.sin(a * 5)), { s: 'boden2' });
        const C = ['#fff27a', '#5ae8ff', '#b88aff', '#8aff9a']; for (let i = 0; i < b.n(46, 22); i++) { const t = b.z.next(), a = b.z.next() * 6.28, r = 0.9 * (1 - t) ** 0.8; b.teil(F.kugel(0.036, 1).translate(Math.cos(a) * r, 0.02 + 0.95 * t, Math.sin(a) * r), { s: 'glanz', c: C[i % 4]!, c2: '#ffffff' }); }
        beere(b, (g) => g.scale(1.55, 1.55, 1.55).rotateX(0.15).translate(0, 1.16, 0)); b.funken({ n: 20, c: '#ffd0f0', c2: '#fff6c0', art: 'glueh', size: 1.2, r: 1.2 });
      },
    },
    schleckrad: {
      f: ['#ff4a8a', '#ffd84a', '#3ad0f0', '#fff6ff'], v: 3, bau: (b) => {
        b.neig = -0.28; b.tempo = 0.35; const sp: V[] = []; for (let i = 0; i <= 90; i++) { const t = i / 90, a = t * 19.5, r = 0.02 + 0.84 * t; sp.push(v3(Math.cos(a) * r, 0.42 + Math.sin(a) * r, 0)); }
        b.teil(wurst(sp, (t) => 0.165 * Math.min(1, (1 - t) * 14) + 0.05 * (1 - t), b.n(170, 70), b.n(14, 7)), { s: 'boden' }).teil(F.zyl(0.8, 0.8, 0.12, b.n(30, 16)).rotateX(1.5708).translate(0, 0.42, -0.06), { s: 'boden' });
        b.teil(F.zyl(0.055, 0.055, 1.05, 10).translate(0, -1.6, 0), { s: 'matt', c: '#fff8f0', c2: '#e8c8d8' }).teil(F.kugel(0.055, 2).translate(0, -1.6, 0), { s: 'matt', c: '#fff8f0' });
        for (const x of [-1, 1]) { b.teil(F.kugel(1, b.n(5, 2)).scale(0.25, 0.15, 0.09).rotateZ(x * 0.35).translate(x * 0.24, -0.66, 0.06), { s: 'glanz', c: '#a86aff', c2: '#ff9af0' }); b.teil(doppelt(F.platte([[0, 0], [0.12, -0.42], [0.2, -0.33], [0.29, -0.38], [0.1, 0.02]], 0.03)).scale(x, 1, 1).translate(0, -0.68, 0.05), { s: 'glanz', c: '#9a5af0', c2: '#ff9af0' }); }
        b.teil(F.kugel(0.095, 2).translate(0, -0.66, 0.09), { s: 'glanz', c: '#ffe06a', c2: '#ff9a4a' });
        for (const [r, ph, c] of [[1.35, 0, '#ff8ac0'], [1.5, 2.4, '#6ae8ff'], [1.42, 4.4, '#ffe06a']] as const) b.mond(F.kugel(1, 2), { s: 'glanz', c, c2: '#ffffff' }, { r, size: 0.075, t: 0.5, ph, neig: 0.3 });
        b.funken({ n: 18, c: '#ffffff', c2: '#ffb0e0', art: 'glueh', size: 1.3, r: 1.2 });
      },
    },
    makronen: {
      f: ['#ffb0d0', '#a8f0d0', '#ffe08a', '#c8a0ff'], v: 4, bau: (b) => {
        b.neig = 0.12; b.kipp = 0.25; b.tempo = 0.3; const n = b.n(40, 20);
        const mak = (y: number, R: number, x: number, z: number, k: number, c: string, c2: string, sahne: string): void => { const h = R * 0.36, dreh = (g: G): G => g.rotateZ(k).translate(x, y, z), rueschen = (o: number): G => haut(n * 2, b.n(5, 3), (u, w) => { const a = u * 6.2832, r = R * (0.985 + 0.07 * Math.sin(w * 3.14) * (0.6 + 0.4 * Math.sin(a * 23 + o * 9) * Math.sin(a * 9 + o))); return v3(Math.cos(a) * r, o * R * 0.13 + (w - 0.5) * R * 0.13, Math.sin(a) * r); });
          const kuppe = F.dreh([[R * 0.97, 0], [R * 0.985, h * 0.3], [R * 0.9, h * 0.66], [R * 0.7, h * 0.9], [R * 0.4, h], [0, h * 1.03]], n);
          b.teil(dreh(kuppe.clone().translate(0, R * 0.18, 0)), { s: 'boden', c, c2 }).teil(dreh(kuppe.clone().rotateX(Math.PI).translate(0, -R * 0.18, 0)), { s: 'boden', c, c2 }); for (const o of [1, -1]) b.teil(dreh(rueschen(o)), { s: 'boden', c: c2, c2: c }); b.teil(dreh(F.dreh([[0, -R * 0.1], [R * 0.95, -R * 0.09], [R * 1.0, 0], [R * 0.95, R * 0.09], [0, R * 0.1]], n)), { s: 'glanz', c: sahne, c2: '#ffffff' }); };
        mak(-0.74, 0.95, 0, 0, 0.02, '#ff8ab8', '#ffc8dc', '#ff3a7a'); mak(0.02, 0.78, 0.1, 0.02, -0.1, '#8af0c8', '#d0ffea', '#3ab88a'); mak(0.64, 0.62, -0.06, 0, 0.12, '#ffd85a', '#fff2b0', '#ff9a3a');
        // Himbeere und Minzblatt
        const h: G[] = [F.kugel(0.12, 2)]; for (const d of b.orte(b.n(38, 20), () => true, 0.1)) h.push(F.kugel(0.052, 1).translate(d.x * 0.14, d.y * 0.16, d.z * 0.14)); b.teil(fuege(...h).scale(1.25, 1.25, 1.25).translate(-0.12, 1.15, 0), { s: 'glanz', c: '#e82a6a', c2: '#ff9ac0' });
        for (const a of [0.2, 1.5]) b.teil(F.blatt(0.32, 0.25, b.n(4, 2)).scale(0.36, 0.36, 0.36).rotateX(0.95).rotateY(a).translate(-0.05, 1, 0.02), { s: 'matt', c: '#5ae88a', c2: '#1a9a6a' });
        b.mond(F.kugel(1, 3), { s: 'streifen', c: '#ffffff', c2: '#b88aff' }, { r: 1.4, size: 0.1, t: 0.5, neig: 0.25 }); b.funken({ n: 16, c: '#fff0c0', c2: '#ffc0e0', art: 'glueh', size: 1.2, r: 1.2 });
      },
    },
    schleckturm: {
      f: ['#ffcf7a', '#c8782f', '#7a3a24', '#c87848'], v: 5, bau: (b) => {
        b.neig = -0.22; b.tempo = 0.3; const w = vnoise(4), n = b.n(40, 18);
        b.teil(F.dreh([[0.02, -1.62], [0.09, -1.55], [0.56, -0.2], [0.6, -0.12], [0.5, -0.1]], n), { s: 'boden' }).teil(F.reif(0.57, 0.05, n).translate(0, -0.14, 0), { s: 'boden' });
        const kugel = (x: number, y: number, z: number, r: number, c: string, c2: string, k: number): void => { b.teil(F.knolle(b.n(17, 7), (v) => { const a = Math.atan2(v.z, v.x), rand = Math.exp(-((v.y + 0.42) ** 2) * 30); return v.y < -0.55 ? 0.9 : 1 + 0.03 * w(v.x * 5, v.y * 5 + k, v.z * 5) + rand * (0.1 + 0.05 * Math.sin(a * 7 + k) + 0.04 * Math.sin(a * 12)); }).scale(r, r, r).translate(x, y, z), { s: 'boden2', glow: 0.3, c, c2 }); };
        kugel(-0.33, 0.12, 0.05, 0.5, '#ff7ab0', '#ffd0e4', 1); kugel(0.35, 0.14, -0.05, 0.48, '#6ae8c0', '#d8ffe8', 4); kugel(0.02, 0.72, 0.02, 0.47, '#fff0c0', '#ffd070', 8);
        // Schokosoße mit Nasen, Kirsche, Waffelröllchen, Schirmchen
        b.teil(haut(n * 2, b.n(10, 5), (u, t) => { const a = u * 6.2832, l = 1.15 + 0.32 * Math.sin(a * 5) + 0.2 * Math.sin(a * 3 + 1), th = l * (1 - t), r = 0.5 + 0.02 * Math.sin(t * 3.14); return v3(0.02 + Math.cos(a) * Math.sin(th) * r, 0.73 + Math.cos(th) * r, 0.02 + Math.sin(a) * Math.sin(th) * r); }), { s: 'boden2' });
        b.teil(F.kugel(0.13, b.n(4, 2)).translate(0, 1.31, 0), { s: 'glanz', c: '#ff2a5a', c2: '#ff9ab0' }).teil(F.rohr([v3(0, 1.4, 0), v3(0.05, 1.53, 0), v3(0.15, 1.6, 0)], 0.014, 6, 5), { s: 'matt', c: '#6ad85a' });
        b.teil(F.zyl(0.07, 0.07, 0.75, 10).rotateZ(-0.55).translate(0.33, 0.75, -0.15), { s: 'boden2', glow: STANGE, c: '#ffcf8a', c2: '#8a4a2a' });
        b.teil(F.zyl(0.016, 0.016, 0.8, 5).rotateZ(0.65).translate(-0.4, 0.45, 0.2), { s: 'holz', c: '#ffe0a0', c2: '#c08a4a' }); for (let i = 0; i < 8; i++) b.teil(doppelt(new THREE.ConeGeometry(0.36, 0.17, 1 + b.n(2, 1), 1, true, (i * Math.PI) / 4, Math.PI / 4)).rotateZ(0.65).translate(-0.87, 1.07, 0.2), { s: 'glanz', c: i % 2 ? '#ff5a9a' : '#fff27a', c2: i % 2 ? '#ff9ac8' : '#ffffff' });
        for (let i = 0; i < b.n(30, 14); i++) { const a = b.z.next() * 6.28, th = b.z.range(0.15, 0.8); b.teil(F.kugel(0.022, 1).translate(0.02 + Math.cos(a) * Math.sin(th) * 0.53, 0.73 + Math.cos(th) * 0.53, Math.sin(a) * Math.sin(th) * 0.53), { s: 'glanz', c: ['#fff27a', '#6af0ff', '#ff9ad0'][i % 3]!, c2: '#ffffff' }); }
        b.funken({ n: 16, c: '#ffffff', c2: '#a8fff0', art: 'glueh', size: 1.2, r: 1.2 });
      },
    },
    knisterling: {
      f: ['#ff3a5a', '#fff4e8', '#ffb02a', '#ffe0a0'], v: 6, bau: (b) => {
        b.neig = 0.35; b.kipp = 0.15; b.tempo = 0.22; b.koerper((v) => 0.8 - 0.05 * v.x * v.x, 20);
        for (const x of [-1, 1]) {
          const fa = haut(b.n(84, 36), b.n(8, 4), (u, w) => { const a = -x * u * 6.2832, r = 0.13 + 0.62 * w ** 0.8, f = 1 + (0.05 + 0.13 * w) * Math.sin(a * 11); return v3(x * (0.72 + 0.62 * w - 0.12 * w * w + 0.07 * w * Math.cos(a * 11)), Math.cos(a) * r * f, Math.sin(a) * r * f); }); b.teil(doppelt(fa), { s: 'boden' });
          b.teil(F.reif(0.15, 0.05, b.n(18, 9)).rotateZ(1.5708).translate(x * 0.77, 0, 0), { s: 'glanz', c: '#ffc83a', c2: '#fff0a0' });
        }
        const C = [['#ffffff', '#3ad0ff'], ['#fff27a', '#ff8a3a'], ['#eaffea', '#4ad87a']] as const;
        C.forEach(([c, c2], i) => { const g = fuege(F.kugel(1, b.n(4, 2)), F.kegel(0.75, 1, 8).rotateZ(1.5708).translate(1.85, 0, 0), F.kegel(0.75, 1, 8).rotateZ(-1.5708).translate(-1.85, 0, 0)); b.mond(g, { s: 'streifen', c, c2 }, { r: 1.45, size: 0.1, t: 0.45, ph: i * 2.1, neig: 1.35, dreh: 0.3 }); });
        b.funken({ n: 26, c: '#fff0c0', c2: '#ff9ac0', art: 'glueh', size: 1.6, r: 1.1 });
      },
    },
    kringel: {
      f: ['#ffcf8a', '#d08a45', '#ff7ab8', '#ffb8dc'], v: 1, bau: (b) => {
        b.neig = 0.25; b.kipp = 0.75; b.tempo = 0.3; const R = 0.78, r = 0.42;
        const ring = (k: number, von: number, bis: number, rand: boolean): ReturnType<typeof F.kugel> => {
          // Ring als Fläche aus Umfang und Querschnitt; die Glasur läuft in Tropfen aus
          const nu = b.n(72, 24), nv = b.n(28, 10), pos: number[] = [], idx: number[] = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = (i / nu) * Math.PI * 2, zu = rand ? 0.32 * Math.sin(u * 7) + 0.2 * Math.sin(u * 12 + 1) : 0, a = von - zu + ((bis + zu - (von - zu)) * j) / nv, q = r + k * (rand ? Math.sin((j / nv) * Math.PI) ** 0.3 : 1); pos.push(Math.cos(u) * (R + Math.cos(a) * q), Math.sin(a) * q * 0.92, Math.sin(u) * (R + Math.cos(a) * q)); if (i < nu && j < nv) { const o = i * (nv + 1) + j; idx.push(o, o + 1, o + nv + 1, o + 1, o + nv + 2, o + nv + 1); } }
          return F.netz(pos, idx);
        };
        b.teil(ring(0, 0, Math.PI * 2, false), { s: 'boden' }); b.teil(ring(0.045, 0.1, Math.PI - 0.1, true), { s: 'boden2' });
        // Streusel
        const C = ['#fff27a', '#6af0ff', '#ffffff', '#8aff9a', '#b88aff']; const n = b.n(110, 46);
        for (let i = 0; i < n; i++) { const u = b.z.next() * 6.283, a = b.z.range(0.35, 2.8), q = r + 0.055, nor = v3(Math.cos(u) * Math.cos(a), Math.sin(a), Math.sin(u) * Math.cos(a)), g = F.stab(0.017, 0.075).rotateZ(1.5708).rotateY(b.z.next() * 6.28); b.teil(F.stelle(g, v3(Math.cos(u) * R + nor.x * q, nor.y * q * 0.92, Math.sin(u) * R + nor.z * q), nor), { s: 'glanz', c: C[i % 5]!, c2: C[i % 5]! }); }
        // Kirsche als Mond im Loch, Sahne obenauf
        b.teil(F.kugel(0.24, b.n(4, 2)), { s: 'glanz', c: '#ff2a5a', c2: '#ff9ab0', um: { art: 'schweb', t: 1.3, amp: 0.12 } }); b.teil(F.rohr([v3(0, 0.2, 0), v3(0.04, 0.36, 0), v3(0.14, 0.5, 0)], 0.016, 8, 5), { s: 'matt', c: '#6ad85a', c2: '#2a8a3a', um: { art: 'schweb', t: 1.3, amp: 0.12 } });
        b.mond(F.kugel(1, 3), { s: 'streifen', c: '#ffffff', c2: '#ff5a8a' }, { r: 1.55, size: 0.12, t: 0.7, neig: 0.25 }); b.mond(F.kugel(1, 3), { s: 'streifen', c: '#eaffff', c2: '#3ad0ff' }, { r: 1.72, size: 0.085, t: -0.5, ph: 2, neig: -0.3 });
        b.funken({ n: 26, c: '#ffffff', c2: '#ffc0e0', art: 'glueh', size: 1.2, r: 1.2 });
      },
    },
    gummipetz: {
      f: ['#fff6ff', '#ffc0f0', '#ff5a2a', '#ffd04a'], v: 7, bau: (b) => {
        b.neig = 0.08; b.kipp = 0.12; b.tempo = 0.2; const g = { s: 'boden2', glow: GELEE, c: '#ff5a1a', c2: '#ffc83a' } as const, d = b.n(12, 5);
        const f = weich([[0, -0.42, 0, 0.58], [0, -0.1, 0, 0.44], [0, 0.42, 0.04, 0.45], [0, 0.32, 0.36, 0.2]], 0.18); b.teil(F.knolle(b.n(20, 9), f), g);
        for (const x of [-1, 1]) { b.teil(F.kugel(0.19, d).scale(1, 1, 0.6).translate(x * 0.34, 0.83, 0), g).teil(F.kugel(0.1, b.n(4, 2)).scale(1, 1, 0.5).translate(x * 0.34, 0.83, 0.1), { s: 'boden2', glow: GELEE, c: '#ffb03a', c2: '#ffe08a' });
          b.teil(wurst([v3(x * 0.32, -0.02, 0.08), v3(x * 0.5, -0.12, 0.36), v3(x * 0.38, -0.2, 0.62)], (t) => 0.17 * Math.sqrt(Math.max(0, 1 - (t * 1.15 - 0.15) ** 6)), b.n(14, 7), b.n(14, 7)), g); b.teil(wurst([v3(x * 0.28, -0.72, 0.1), v3(x * 0.46, -0.8, 0.5), v3(x * 0.5, -0.7, 0.82)], (t) => 0.235 * Math.sqrt(Math.max(0, 1 - (t * 1.12 - 0.12) ** 6)), b.n(14, 7), b.n(14, 7)), g);
          auge(b, x * 0.17, 0.5, 0.47, 0.062, '#7a1a10'); b.teil(F.kugel(0.09, 2).scale(1, 0.7, 0.4).translate(x * 0.32, 0.36, 0.41), { s: 'licht', c: '#ff7a8a', c2: '#ff5a5a' }); }
        b.teil(F.kugel(0.075, 3).scale(1.3, 0.9, 0.8).translate(0, 0.4, 0.57), { s: 'glanz', c: '#a02a18', c2: '#ff8a5a' });
        // Zuckerstern in den Pfoten, Zuckerberg darunter
        b.teil(F.stern(5, 0.5, 0.12).scale(0.27, 0.27, 1).translate(0, -0.14, 0.72), { s: 'licht', c: '#fff2a0', c2: '#ffb03a' });
        const w = vnoise(9); b.teil(F.knolle(b.n(15, 7), (v) => 1.02 + 0.07 * w(v.x * 4, v.y * 4, v.z * 4)).scale(1.02, 0.34, 1.02).translate(0, -1.02, 0.08), { s: 'boden' });
        const C = ['#ff4a7a', '#6ae85a', '#4ac8ff', '#ffe04a', '#c87aff']; for (let i = 0; i < b.n(22, 12); i++) { const a = i * 0.285 * (22 / b.n(22, 12)), r = 0.83 + 0.18 * b.z.next(); b.teil(F.box(0.13, 0.13, 0.13).rotateY(b.z.next() * 3).rotateX(b.z.next()).translate(Math.cos(a) * r, -0.88, 0.08 + Math.sin(a) * r), { s: 'boden2', glow: GELEE, c: C[i % 5]!, c2: '#ffffff' }); }
        b.funken({ n: 22, c: '#ffe0a0', c2: '#ffb0f0', art: 'glueh', size: 1.4, r: 1.15 });
      },
    },
    pfefferhaus: {
      f: ['#ffcf8a', '#c8783a', '#ff7aa8', '#fff6ff'], v: 8, bau: (b) => {
        b.neig = 0.1; b.kipp = 0.3; b.tempo = 0.22; const w = vnoise(12), Z2 = '#8a4420', E = '#fff8ff', y0 = -0.17;
        b.teil(F.knolle(b.n(26, 8), (v) => (v.y > 0 ? Math.min(1.12, 0.4 / v.y + 0.02) : 1.12 - 0.1 * v.y + 0.09 * w(v.x * 3, v.y * 3, v.z * 3))).scale(1, 0.62, 1).translate(0, -0.42, 0), { s: 'boden' });
        const H = 0.52, B = 0.4, T = 0.46, g = 0.5, wand = F.platte([[-B, 0], [B, 0], [B, H], [0, H + g], [-B, H]], T * 2).translate(0, y0, 0); b.teil(wand, { s: 'holz', c: '#e09048', c2: Z2 });
        for (const x of [-1, 1]) { const a = Math.atan2(g, B), L = Math.hypot(g, B) + 0.2, da = (q: G): G => q.rotateZ(x * -a).translate(x * B * 0.5 + x * 0.05, y0 + H + g * 0.5 + 0.02, 0); b.teil(da(F.box(L, 0.07, T * 2 + 0.24)), { s: 'glanz', c: '#ff6a9a', c2: '#ffb0cc' }).teil(da(F.box(L + 0.03, 0.03, T * 2 + 0.28).translate(0, 0.055, 0)), { s: 'glanz', c: E, c2: '#ffd0e8' });
          for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) b.teil(da(F.kugel(0.062, b.n(2, 1)).scale(1, 0.6, 1).translate((i - 1) * 0.21, 0.1, (k - 1.5) * 0.27)), { s: 'glanz', c: ['#ff3a6a', '#4ad0ff', '#ffe04a', '#6ae86a'][(i + k) % 4]!, c2: '#ffffff' });
          for (let i = 0; i < 7; i++) b.teil(F.kugel(0.055, b.n(2, 1)).scale(1, 1.3 + 0.7 * (i % 2), 1).translate(x * (B + 0.14), y0 + H - 0.13, (i - 3) * 0.17), { s: 'glanz', c: E, c2: '#ffd0e8' }); }
        b.teil(F.rohr([v3(-B - 0.14, y0 + H - 0.14, T + 0.13), v3(0, y0 + H + g + 0.06, T + 0.13), v3(B + 0.14, y0 + H - 0.14, T + 0.13)].flatMap((p, i) => i === 1 ? [p.clone().add(v3(-0.03, -0.02, 0)), p.clone().add(v3(0.03, -0.02, 0))] : [p]), 0.045, b.n(20, 10), 6), { s: 'glanz', c: E, c2: '#ffd0e8' });
        // Tür, Fenster, Herz, Schornstein
        b.teil(F.platte([[-0.12, 0], [0.12, 0], [0.12, 0.24], [0.07, 0.33], [0, 0.36], [-0.07, 0.33], [-0.12, 0.24]], 0.06).translate(0, y0, T + 0.02), { s: 'glanz', c: '#7a3a9a', c2: '#c87aff' }).teil(F.kugel(0.022, 1).translate(0.07, y0 + 0.16, T + 0.06), { s: 'licht', c: '#fff0a0' });
        for (const [x, y, z, ry] of [[-0.26, 0.26, T, 0], [0.26, 0.26, T, 0], [0, 0.6, T, 0], [B, 0.27, 0.2, 1], [B, 0.27, -0.2, 1], [-B, 0.27, 0.2, 1], [-B, 0.27, -0.2, 1], [0, 0.4, -T, 0]] as const) { const o = (q: G): G => q.rotateY(ry * 1.5708).translate(x, y0 + y, z); b.teil(o(F.box(0.17, 0.17, 0.05).translate(0, -0.085, 0)), { s: 'licht', c: '#ffd860', c2: '#ff9a2a' }).teil(o(F.reif(0.12, 0.024, 4).rotateX(1.5708).rotateZ(0.7854)), { s: 'glanz', c: E, c2: '#ffd0e8' }); }
        b.teil(F.box(0.17, 0.34, 0.17).translate(0.24, y0 + H + 0.24, -0.25), { s: 'boden2', glow: STANGE, c: '#ff4a6a', c2: '#fff6f0' }).teil(F.kugel(0.13, b.n(2, 1)).scale(1, 0.5, 1).translate(0.24, y0 + H + 0.59, -0.25), { s: 'glanz', c: E, c2: '#ffd0e8' });
        for (let i = 0; i < 3; i++) b.teil(F.kugel(0.075 + 0.03 * i, b.n(2, 1)).translate(0.26 + 0.07 * i, y0 + 1.25 + 0.17 * i, -0.25), { s: 'matt', c: '#ffd8f0', c2: '#ffa8d8', um: { art: 'schweb', t: 1, amp: 0.03, ph: i } });
        // Zuckerstangen, Gummitannen, Pfad aus Drops
        for (const [x, z] of [[-0.62, 0.62], [0.62, 0.62]] as const) b.teil(F.rohr([v3(x, y0 - 0.05, z), v3(x, y0 + 0.36, z), v3(x * 0.95, y0 + 0.5, z), v3(x * 0.8, y0 + 0.5, z), v3(x * 0.76, y0 + 0.38, z)], 0.042, b.n(20, 10), 7), { s: 'boden2', glow: STANGE, c: '#ff3a5a', c2: '#ffffff' });
        for (const [x, z, s, c, c2] of [[-0.82, 0.1, 1, '#6af08a', '#1a9a5a'], [0.84, 0.05, 0.85, '#8af0e0', '#1a8aaa'], [-0.62, -0.6, 1.2, '#6af08a', '#1a9a5a'], [0.6, -0.66, 1.1, '#d0f06a', '#5aa82a'], [0, -0.88, 0.8, '#8af0e0', '#1a8aaa']] as const) for (let i = 0; i < 3; i++) b.teil(F.kegel(0.2 - 0.05 * i, 0.24, b.n(14, 7)).scale(s, s, s).translate(x, y0 - 0.06 + (0.03 + i * 0.15) * s, z), { s: 'glanz', c, c2: '#ffffff' }).teil(F.zyl((0.2 - 0.05 * i) * s, (0.18 - 0.05 * i) * s, 0.03, b.n(14, 7), true).translate(x, y0 - 0.055 + (0.03 + i * 0.15) * s, z), { s: 'matt', c: '#ffffff', c2 });
        for (let i = 0; i < 5; i++) b.teil(F.kugel(0.065, b.n(2, 1)).scale(1, 0.35, 1).translate((i % 2 ? 0.07 : -0.07), y0 + 0.005 - 0.012 * i * i * 0.6, T + 0.12 + i * 0.105), { s: 'glanz', c: ['#ffe04a', '#ff6aa0', '#6ad8ff'][i % 3]!, c2: '#ffffff' });
        b.funken({ n: 46, c: '#ffffff', c2: '#ffd0f0', art: 'fall', size: 1, r: 1.1 });
      },
    },
    kakaofall: {
      f: ['#b8602a', '#4a1a14', '#ffb03a', '#ff8a4a'], v: 9, bau: (b) => {
        b.neig = 0.08; b.kipp = 0.32; b.tempo = 0.12; const n = b.n(64, 26), gold = { s: 'metall', c: '#ffd070', c2: '#c8702a' } as const;
        b.teil(F.dreh([[0, -1.3], [0.5, -1.3], [0.42, -1.2], [0.3, -1.12], [0.75, -1.02], [1.12, -0.78], [1.17, -0.66], [1.1, -0.66], [1.04, -0.76]], n), gold);
        for (let i = 0; i < 12; i++) { const a = i * 0.5236; b.teil(F.kugel(0.06, 2).translate(Math.cos(a) * 1.15, -0.65, Math.sin(a) * 1.15), { s: 'glanz', c: '#ff3a6a', c2: '#ffb0c0' }); }
        // Becken, dann drei Fälle übereinander
        b.teil(haut(n, b.n(12, 6), (u, w) => { const a = u * 6.2832, r = 1.08 * (1 - w); return v3(Math.cos(a) * r, -0.74 + 0.03 * Math.sin(r * 22), Math.sin(a) * r); }), { s: 'boden' });
        for (const [y, R, h] of [[-0.02, 0.76, 0.72], [0.5, 0.52, 0.5], [0.95, 0.31, 0.43]] as const) {
          b.teil(haut(n, b.n(14, 7), (u, w) => { const a = u * 6.2832, f = 1 + (0.05 * Math.sin(a * 8 + y * 5) + 0.03 * Math.sin(a * 13 + y * 9)) * Math.min(1, w * 5) * (w < 0.6 ? 1.2 - w * 1.5 : 0.3); const k = w < 0.6 ? w / 0.6 : 1, l = w < 0.6 ? 0 : (w - 0.6) / 0.4; const r = l > 0 ? R * f * Math.cos(l * 1.5708) : R * f * (1.2 - 0.2 * k ** 2); return v3(Math.cos(a) * r, l > 0 ? y + 0.13 * Math.sin(l * 1.5708) : y - h * (1 - k) ** 0.75, Math.sin(a) * r); }), { s: 'boden' });
          b.teil(F.reif(R * 0.99, 0.035, n).translate(0, y + 0.03, 0), gold);
        }
        b.teil(haut(b.n(20, 10), b.n(12, 6), (u, w) => { const a = u * 6.2832, r = 0.15 * (1 - w) + 0.09 * Math.sin(w * 6); return v3(Math.cos(a) * Math.max(0, r * (w > 0.98 ? 0 : 1)), 0.98 + 0.5 * w, Math.sin(a) * Math.max(0, r * (w > 0.98 ? 0 : 1))); }), { s: 'boden' });
        for (let i = 0; i < 9; i++) { const a = i * 0.698, r = 1.0 + 0.12 * (i % 2); b.teil(F.kugel(0.045 + 0.02 * (i % 3), 2).scale(1, 1.25, 1).translate(Math.cos(a) * r, -0.5 + 0.1 * (i % 3), Math.sin(a) * r), { s: 'boden', um: { art: 'schweb', t: 2, amp: 0.08, ph: i * 1.9 } }); }
        // Spieße mit Erdbeere, Marshmallow und Traube kreisen durch den Fall
        for (let i = 0; i < 5; i++) { const um = { um: { art: 'dreh', t: 0.35 } } as const, o = (q: G): G => q.rotateZ(-0.95).translate(1.12, 0.28 + 0.12 * (i % 2), 0).rotateY(i * 1.2566); b.teil(o(F.zyl(0.014, 0.014, 0.85, 5).translate(0, -0.3, 0)), { s: 'holz', c: '#ffe8b0', c2: '#c89a5a', ...um }); if (i % 2) b.teil(o(F.zyl(0.12, 0.12, 0.2, b.n(14, 8)).translate(0, -0.32, 0)), { s: 'glanz', c: i % 4 === 1 ? '#fff4fa' : '#ffb8dc', c2: '#ffffff', ...um }); else beere(b, (q) => o(q.rotateX(Math.PI).scale(1.05, 1.05, 1.05).rotateX(Math.PI).translate(0, -0.3, 0)), um); }
        b.funken({ n: 34, c: '#ffd070', c2: '#ff9a4a', art: 'steig', size: 1.1, r: 1.2 });
      },
    },
    ringelreigen: {
      f: ['#ff5a9a', '#fff4e0', '#ff9ad0', '#fff0fa'], v: 10, bau: (b) => {
        b.neig = 0.1; b.kipp = 0.2; b.tempo = 0.1; const n = b.n(64, 24), um = { art: 'dreh', t: 0.3 } as const;
        // Tortenboden mit Glasurnasen
        b.teil(F.dreh([[0, -1.3], [0.9, -1.3], [1.16, -1.24], [1.18, -0.98], [1.1, -0.94]], n), { s: 'matt', c: '#ffc878', c2: '#d8803a' });
        b.teil(haut(b.n(120, 44), b.n(6, 3), (u, w) => { const a = u * 6.2832, l = 0.12 + 0.07 * Math.sin(a * 11) + 0.05 * Math.sin(a * 7 + 1), k = w < 0.6 ? w / 0.6 : 1, r = w < 0.6 ? 1.22 : 1.2 * (1 - (w - 0.6) / 0.4); return v3(Math.cos(a) * r, -0.92 - l * (1 - k) + (w > 0.6 ? 0.03 : 0), Math.sin(a) * r); }), { s: 'boden2' });
        for (let i = 0; i < 16; i++) { const a = i * 0.3927; b.teil(F.kugel(0.07, b.gross ? 3 : 0).translate(Math.cos(a) * 1.13, -0.87, Math.sin(a) * 1.13), i % 2 ? { s: 'licht', c: '#fff2b0', c2: '#ffb84a' } : { s: 'glanz', c: '#ff3a6a', c2: '#ffb0c0' }); }
        b.teil(F.zyl(0.26, 0.26, 1.45, b.n(20, 10)).translate(0, -0.9, 0), { s: 'boden', um }); for (const y of [-0.6, 0.05]) b.teil(F.reif(0.28, 0.035, b.n(20, 10)).translate(0, y, 0), { s: 'metall', c: '#ffe08a', c2: '#ff9a4a' });
        // Dach: gestreiftes Zelt mit Bogenkante und Lämpchen
        b.teil(haut(n, b.n(10, 5), (u, w) => { const a = u * 6.2832, r = 1.2 * (1 - w) ** 0.8 + 0.05 * (1 - w); return v3(Math.cos(a) * r, 0.52 + 0.62 * w ** 0.85 + 0.04 * Math.cos(a * 8) * (1 - w), Math.sin(a) * r); }), { s: 'boden', um });
        b.teil(doppelt(haut(b.n(96, 48), 2, (u, w) => { const a = u * 6.2832, r = 1.26; return v3(Math.cos(a) * r, 0.55 + 0.04 * Math.cos(a * 8) - (1 - w) * (0.1 + 0.13 * Math.abs(Math.sin(a * 4))), Math.sin(a) * r); })), { s: 'boden', um });
        b.teil(F.zyl(1.2, 1.2, 0.02, n).translate(0, 0.5, 0), { s: 'licht', c: '#ffc86a', c2: '#ff7a9a', um });
        for (let i = 0; i < 16; i++) { const a = i * 0.3927; b.teil(F.kugel(0.052, b.gross ? 3 : 0).translate(Math.cos(a) * 1.29, 0.6, Math.sin(a) * 1.29), { s: 'licht', c: i % 2 ? '#fff6c0' : '#8af4ff', c2: i % 2 ? '#ffc04a' : '#3ab0ff', um }); }
        b.teil(F.kugel(0.1, b.n(2, 1)).translate(0, 1.17, 0), { s: 'metall', c: '#ffe08a', c2: '#ff9a4a' }); for (const r of [0, 1.5708]) b.teil(F.stern(5, 0.5, 0.1).scale(0.26, 0.26, 1).rotateY(r).translate(0, 1.42, 0), { s: 'licht', c: '#ffe87a', c2: '#ffb02a', um });
        // Zuckerponys an gedrehten Stangen
        const P = [['#ffffff', '#ff9ad0'], ['#8af0ff', '#fff27a'], ['#ffd06a', '#ff5a8a'], ['#d0a0ff', '#8affd0'], ['#ff9ac0', '#ffffff'], ['#a0ffb8', '#b87aff']] as const, k = b.n(12, 5), kk = b.n(8, 5);
        P.forEach(([c, m], i) => { const y = -0.3 + 0.13 * Math.sin(i * 2.2), o = (q: G): G => q.scale(1.18, 1.18, 1.18).translate(0, y, 0.82).rotateY(i * 1.0472), t = (q: G, a: object): void => { b.teil(o(q), { ...a, um }); }, f = { s: 'glanz', c, c2: '#ffffff' }, mm = { s: 'glanz', c: m, c2: m };
          t(F.kugel(0.15, k > 6 ? 5 : 2).scale(1.45, 0.95, 0.85), f); t(wurst([v3(0.13, 0.03, 0), v3(0.23, 0.17, 0), v3(0.27, 0.27, 0), v3(0.36, 0.25, 0), v3(0.42, 0.19, 0)], (q) => 0.1 - 0.035 * q - (q > 0.95 ? 0.06 : 0), k, kk), f); for (const [x, z, a] of [[0.13, 0.07, 0.7], [0.12, -0.07, 0.35], [-0.14, 0.07, -0.55], [-0.13, -0.07, -0.25]] as const) t(F.zyl(0.03, 0.038, 0.27, b.n(8, 4)).translate(0, -0.25, 0).rotateZ(a).translate(x, -0.06, z), f);
          t(wurst([v3(0.33, 0.35, 0), v3(0.22, 0.32, 0), v3(0.13, 0.2, 0), v3(0.07, 0.11, 0)], (q) => 0.05 * Math.sin(0.3 + q * 2.6), k, 6), mm); t(wurst([v3(-0.19, 0.05, 0), v3(-0.29, 0.06, 0), v3(-0.34, -0.06, 0), v3(-0.32, -0.17, 0)], (q) => 0.055 * Math.sin(0.4 + q * 2.6), k, 6), mm); for (const z of [-1, 1]) { t(F.kegel(0.026, 0.09, 5).translate(0.29, 0.31, z * 0.045), f); t(F.kugel(0.017, 1).translate(0.34, 0.27, z * 0.062), { s: 'glanz', c: '#3a1a4a' }); } t(F.kugel(0.1, b.n(2, 1)).scale(1, 0.4, 1).translate(-0.01, 0.13, 0), mm);
          b.teil(F.zyl(0.026, 0.026, 1.4, 7).translate(0, -0.88, 0.82).rotateY(i * 1.0472), { s: 'boden2', glow: STANGE, c: '#ffd86a', c2: '#ffffff', um }); });
        b.ring({ c: '#ffd0f0', c2: '#ff7ac0', art: 'staub', r0: 1.4, r1: 1.75, neig: 0.12, alpha: 0.8 }); b.funken({ n: 44, c: '#fff0a0', c2: '#ff9ae0', art: 'kreis', size: 1.2, r: 1.45 });
      },
    },
    zimtschnecke: {
      f: ['#ffc070', '#c06a2a', '#fff2e0', '#ffd8b0'], v: 11, bau: (b) => {
        b.neig = 0.05; b.kipp = 0.12; b.tempo = 0.16; const cx = -0.12, cy = 0.3, e = stell(b, -0.75, 0.86, v3(0.02, -0.02, -0.02));
        // Haus: gerollter Teig, dazwischen glühender Zimtzucker
        const rolle = Array.from({ length: 80 }, (_, i) => { const t = i / 79, a = -1.75 + t * 16.2, r = 0.04 + 0.74 * (1 - t) ** 0.92; return v3(cx + Math.cos(-a) * r, cy + Math.sin(-a) * r, 0); });
        e.teil(wurst(rolle, (t) => (0.225 - 0.07 * t) * Math.min(1, t * 12 + 0.4), b.n(170, 60), b.n(18, 7)).scale(1, 1, 1.55), { s: 'boden' });
        e.teil(F.zyl(0.76, 0.76, 0.4, b.n(40, 18)).translate(0, -0.2, 0).rotateX(1.5708).translate(cx, cy, 0), { s: 'licht', c: '#ff9a3a', c2: '#a83a10' });
        // Zuckerguss läuft über das Haus
        e.teil(haut(b.n(100, 34), b.n(20, 9), (u, w) => { const x = -0.98 + 1.94 * u, l = 0.95 + 0.3 * Math.sin(x * 8) + 0.12 * Math.sin(x * 17 + 2), th = (w - 0.5) * 2 * l, R = 1.0 + 0.07 * Math.sqrt(Math.max(0, 1 - ((w - 0.5) * 2) ** 4)) * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 6)), A = x * 0.98; return v3(cx + Math.sin(A) * R * Math.cos(th * 0.62), cy + Math.cos(A) * R * Math.cos(th * 0.62) + 0.01, Math.sin(th * 0.95) * 0.44); }, false), { s: 'boden2' });
        // Körper: durchscheinendes Karamell
        const k = { s: 'boden2', glow: GELEE, c: '#f07a2a', c2: '#ffd070' } as const, platt = (g: G): G => { const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.98) p.setY(i, -0.98); return g; };
        e.teil(platt(wurst([v3(-1.5, -0.94, 0), v3(-1.05, -0.84, 0), v3(-0.4, -0.72, 0), v3(0.3, -0.72, 0), v3(0.8, -0.6, 0), v3(1.05, -0.2, 0), v3(1.14, 0.18, 0), v3(1.17, 0.36, 0)], (t) => 0.03 + 0.31 * Math.min(1, t * 2.6) ** 0.8 * (t > 0.6 ? 1 - 0.28 * Math.min(1, (t - 0.6) * 4) : 1) * (t > 0.97 ? 0.5 : 1), b.n(48, 24), b.n(20, 10))), k);
        const kf = weich([[0, 0, 0, 0.32], [0.16, -0.05, 0, 0.24]], 0.15); e.teil(F.knolle(b.n(14, 6), kf).translate(1.17, 0.34, 0), k);
        for (const z of [-1, 1]) { e.teil(wurst([v3(1.13, 0.56, z * 0.12), v3(1.2, 0.82, z * 0.2), v3(1.32, 1.02, z * 0.27)], (t) => 0.05 - 0.015 * t, b.n(10, 5), b.n(9, 5)), { ...k, um: { art: 'wiege', t: 1.4, amp: 0.09, ph: z, piv: v3(1.13, 0.5, 0), ax: v3(0, 0, 1) } }); e.teil(F.kugel(0.1, b.n(5, 2)).translate(1.33, 1.06, z * 0.28), { s: 'licht', c: '#fffbe0', c2: '#ffc84a', um: { art: 'wiege', t: 1.4, amp: 0.09, ph: z, piv: v3(1.13, 0.5, 0), ax: v3(0, 0, 1) } });
          e.teil(F.kugel(0.095, b.n(4, 2)).scale(0.7, 1.2, 1).translate(1.395, 0.42, z * 0.17), { s: 'glanz', c: '#4a1a20', c2: '#4a1a20' }).teil(F.kugel(0.034, 1).translate(1.455, 0.47, z * 0.19), { s: 'licht', c: '#ffffff', c2: '#ffffff' }).teil(F.kugel(0.075, b.n(2, 1)).scale(0.5, 0.7, 1).translate(1.38, 0.27, z * 0.25), { s: 'licht', c: '#ff8a9a', c2: '#ff5a7a' }); }
        e.teil(F.rohr([v3(1.49, 0.29, -0.07), v3(1.52, 0.255, 0), v3(1.49, 0.29, 0.07)], 0.014, 8, 5), { s: 'matt', c: '#8a2a30' });
        // Zuckerperlen auf dem Guss, leuchtende Schleimspur aus Regenbogenzucker
        const C = ['#ff6ab0', '#6af0ff', '#fff27a', '#b88aff', '#8affa0']; for (let i = 0; i < b.n(54, 16); i++) { const A = b.z.range(-0.85, 0.85), th = b.z.range(-0.7, 0.7), R = 1.08; e.teil(F.kugel(0.03, 1).translate(cx + Math.sin(A) * R * Math.cos(th * 0.62), cy + 0.015 + Math.cos(A) * R * Math.cos(th * 0.62), Math.sin(th * 0.95) * 0.45), { s: i % 3 ? 'glanz' : 'licht', c: C[i % 5]!, c2: '#ffffff' }); }
        // Kerzen auf dem Dach
        for (let i = 0; i < 5; i++) { const A = (i - 2) * 0.36, o = (g: G): G => g.translate(0, 1.04, 0).rotateZ(-A).translate(cx, cy, i % 2 ? 0.13 : -0.1); e.teil(o(F.zyl(0.036, 0.036, 0.24, 8)), { s: 'boden2', glow: STANGE, c: C[i]!, c2: '#ffffff' }).teil(o(F.kugel(0.052, b.n(2, 1)).scale(1, 1.7, 1).translate(0, 0.33, 0)), { s: 'licht', c: '#fff6b0', c2: '#ff9a2a', um: { art: 'puls', t: 3, amp: 0.12, ph: i, piv: v3(cx + Math.sin(A) * 1.35, cy + Math.cos(A) * 1.35, 0) } }); }
        for (let i = 0; i < 5; i++) e.teil(F.rohr(Array.from({ length: 24 }, (_, j) => { const a = 2.6 + j * 0.16, r = 1.22 + 0.075 * i; return v3(Math.cos(a) * r, -0.97 + 0.02 * Math.sin(j), Math.sin(a) * r); }), 0.034, b.n(40, 18), 5), { s: 'licht', c: C[i]!, c2: C[i]! });
        b.mond(F.stern(5, 0.5, 0.35), { s: 'licht', c: '#fff6b0', c2: '#ffb84a' }, { r: 1.6, size: 0.13, t: 0.5, neig: 0.5 }); b.mond(F.stern(5, 0.5, 0.35), { s: 'licht', c: '#ffd0f0', c2: '#ff7ac0' }, { r: 1.55, size: 0.09, t: 0.5, ph: 2.6, neig: 0.5 });
        b.funken({ n: 60, c: '#ffe08a', c2: '#ff9ae0', art: 'glueh', size: 1.7, r: 1.3 });
      },
    },
  },
});
