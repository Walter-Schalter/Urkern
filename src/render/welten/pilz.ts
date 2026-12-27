import { type Anstrich, type Bau, F, familie, fuege, type G, v3, vnoise } from './kit';
import { ast, flaeche, glatt, hin, krone, rund } from './wald';

type V = ReturnType<typeof v3>;
const PI2 = Math.PI * 2;
/** Lamellen: gerippte Unterseite von innen (ri, yi) nach außen (ra, ya) */
const lamellen = (b: Bau, ri: number, yi: number, ra: number, ya: number, zahl: number, tief = 0.03): G => { const z = b.n(zahl, 9); return flaeche(z * (b.gross ? 6 : 4), b.gross ? 4 : 2, (u, w) => rund(u * PI2, ri + (ra - ri) * w, yi + (ya - yi) * w ** 1.6 + Math.sin(u * PI2 * z) * tief * Math.min(1, w * 3) * (w > 0.99 ? 0 : 1))); };
/** kleiner Pilz auf y = 0: Stiel, Lamellen, getupfter Hut */
const pilzchen = (b: Bau, h: number, r: number, c: string, c2: string, o: { fein?: number; spitz?: number; stiel?: string } = {}): { g: G; a: Anstrich }[] => {
  const f = o.fein ?? 1, k = b.n(18 * f, 6), s = o.spitz ?? 0.75;
  return [{ g: F.dreh([[r * 0.42, 0], [r * 0.3, h * 0.25], [r * 0.24, h * 0.7], [r * 0.26, h * 1.02]], b.n(10 * f, 5)), a: { s: 'matt', c: o.stiel ?? '#fff4e0', c2: '#e8b8a0' } }, { g: F.dreh([[r * 0.24, h * 1.0], [r * 0.7, h * 0.93], [r * 0.98, h * 0.94]], k).scale(1, 1, 1), a: { s: 'matt', c: '#ffdcc0', c2: '#d88a80' } }, { g: F.dreh(glatt([[r * 0.96, h * 0.93], [r, h * 0.97], [r * 0.86, h + r * s * 0.45], [r * 0.5, h + r * s * 0.86], [0, h + r * s]], b.n(9 * f, 4)), k), a: { s: 'boden2', c, c2 } }];
};
/** Fenster mit Rahmen, sitzt bei (0, y, z) und schaut nach +z */
const fenster = (b: Bau, y: number, z: number, r: number, a: number): { g: G; a: Anstrich }[] => [{ g: F.kugel(1, b.gross ? 2 : 0).scale(r, r, r * 0.35).translate(0, y, z).rotateY(a), a: { s: 'licht', c: '#fff4a0', c2: '#ffb03a' } }, { g: F.reif(r * 1.08, r * 0.2, b.n(14, 7)).rotateX(Math.PI / 2).translate(0, y, z + r * 0.05).rotateY(a), a: { s: 'holz', c: '#ffe0b0', c2: '#a86048' } }];
const tuer = (b: Bau, y: number, z: number, r: number, a: number, c = '#4ac0c8'): { g: G; a: Anstrich }[] => [{ g: F.kugel(1, b.n(3, 1)).scale(r, r * 1.6, r * 0.35).translate(0, y, z).rotateY(a), a: { s: 'holz', c, c2: '#2a4a78' } }, { g: F.reif(r * 1.1, r * 0.17, b.n(16, 8)).rotateX(Math.PI / 2).scale(1, 1.55, 1).translate(0, y, z + r * 0.05).rotateY(a), a: { s: 'holz', c: '#ffe0b0', c2: '#a86048' } }, { g: F.kugel(r * 0.16, b.n(1, 0)).translate(r * 0.5, y, z + r * 0.42).rotateY(a), a: { s: 'licht', c: '#fff0a0' } }];

/** Pilze: Hüte, Waben, Farbbänder und leuchtendes Geflecht. boden2 = getupfte Haut in den Farben des Teils */
export default familie({
  hoehe: `if(v<1.5) return .008*f3(p*7.); if(v<2.5) return .03*n3(p*vec3(13.))+.02*n3(p*5.); if(v<3.5) return .035*n3(p*12.)+.03*f3(p*4.); if(v<4.5) return .02*n3(p*14.); if(v<5.5) return .015*f3(p*8.);
    if(v<6.5) return .012*sin(length(p.xz)*58.+n3(p*5.)*2.); if(v<7.5) return .05*f3(p*5.); if(v<8.5) return .02*n3(p*9.); if(v<9.5) return .06*(1.-smoothstep(0.,.09,abs(n3(p*3.6)-.5))); return .012*n3(p*8.);`,
  boden: `if(v<1.5){ float h=clamp(p.y,0.,1.); base=mix(uB,uA,smoothstep(.0,.75,h)); base*=.9+.2*n3(p*vec3(9.,3.,9.)); em=uC*pow(1.-nv,3.)*.25; gl=.95; }
    else if(v<2.5){ float w=n3(p*13.),k=smoothstep(.45,.75,n3(p*5.)); base=mix(uB,uA,smoothstep(.2,.8,w*.5+.5*k)); float t=smoothstep(.55,.95,p.y); base=mix(base,uC,t*.85); em=uD*smoothstep(.86,1.02,p.y)*(.5+.3*sin(uT*2.)); gl=.15; }
    else if(v<3.5){ float d=length(p.xz),a=atan(p.z,p.x),w=n3(p*12.); base=mix(uB,uA,smoothstep(.25,.7,f3(p*4.))); base=mix(base,uD,smoothstep(.8,.86,n3(p*17.))*.7*step(.6,d)); float pf=1.-smoothstep(.05,.12,abs(d-.52+.03*sin(a*6.))); base=mix(base,uA*1.15,pf*.5);
      float st=1.-smoothstep(.0,.05,abs(sin(a*5.5+d*3.))*d); float kr=(1.-smoothstep(.018,.05,abs(d-.5)))+(1.-smoothstep(.015,.04,abs(d-.36)))+st*smoothstep(.36,.38,d)*(1.-smoothstep(.48,.5,d)); em=uC*clamp(kr,0.,1.)*step(-.06,p.y)*(.55+.35*sin(uT*1.4+a*2.)); gl=.08; }
    else if(v<4.5){ float y=(p.y-.42)/.95,e=(dot(p.xz,p.xz)/.6+y*y),t=smoothstep(.68,.92,e); base=mix(uC*.6,mix(uB,uA,smoothstep(-.4,1.1,p.y)),t); base*=.85+.3*n3(p*14.); em=uD*(1.-smoothstep(.6,.86,e))*(.32+.12*sin(uT*1.6+p.y*7.)); gl=.35; }
    else if(v<5.5){ float d=length(p.xz); base=mix(uB,uA,smoothstep(.2,1.15,d+.15*n3(p*5.))); base=mix(base,uD,smoothstep(.95,1.2,d)*.6); em=uC*(1.-smoothstep(.35,.75,d))*.25; gl=.55; }
    else if(v<6.5){ float d=length(p.xz)*5.2+n3(p*4.)*.4-uT*.05,f=fract(d*.5); base=mix(uA,uB,smoothstep(.0,.08,f)); base=mix(base,uC,smoothstep(.25,.32,f)); base=mix(base,uD,smoothstep(.5,.57,f)); base=mix(base,uA,smoothstep(.9,.99,f)); base*=.84+.3*n3(p*vec3(18.,18.,18.)); em=uB*(1.-smoothstep(.0,.12,abs(f-.16)))*.18; gl=.5; }
    else if(v<7.5){ float h=f3(p*3.); base=mix(uB,uA,smoothstep(.3,.66,h)); float w=1.-smoothstep(.02,.06,abs(n3(p*2.4+2.)-.5)); base=mix(base,uC,w*.85); base=mix(base,uD,smoothstep(.78,.84,n3(p*17.))*(1.-w)); gl=.08; }
    else if(v<8.5){ float w=n3(p*vec3(12.,7.,12.)); base=mix(uB,uA,smoothstep(.25,.65,w)); em=uD*(1.-smoothstep(.1,.3,w))*.4; gl=.4; }
    else if(v<9.5){ float w=n3(p*3.6),a=1.-smoothstep(.0,.07,abs(w-.5)),z=n3(p*7.+3.); a=max(a,(1.-smoothstep(.0,.05,abs(z-.5)))*.6); base=mix(uB,uC,f3(p*3.)*.8); float pu=pow(.5+.5*sin(length(p-vec3(.2,.5,.3))*7.-uT*2.2),3.); em=mix(uA,uD,w)*a*(.35+.75*pu); base=mix(base,uA,a*.5); gl=.7; }
    else { float h=f3(p*2.3+4.),d=length(p.xz); base=mix(uB,uA,smoothstep(.35,.7,h)); vec3 w=vor(p*6.5); float s=(1.-smoothstep(.05,.13+.12*w.z,w.x))*step(.35,w.z); em=mix(vec3(1.,.95,.75),uC,fract(w.z*7.))*s*(.7+.3*sin(uT*2.+w.z*40.)); em+=uC*smoothstep(.55,.75,h)*.22+uD*pow(1.-nv,2.5)*.5; gl=.9; }`,
  boden2: `vec3 w=vor(p*5.2); float r=.2+.16*w.z,t=(1.-smoothstep(r,r+.05,w.x))*step(.25,w.z); base=mix(vC,vD,t); base*=.9+.16*n3(p*9.); gl=mix(.85,.15,t); em=vC*pow(1.-nv,3.)*.2;`,
  welten: {
    fliegenhut: {
      f: ['#ff4a3a', '#c8143a', '#ff9a6a', '#ffffff'], v: 1, bau: (b) => {
        b.neig = 0.2; b.kipp = -0.1; b.tempo = 0.24; const k = b.n(44, 16), dom = (w: number): [number, number] => [1.22 * Math.sin(w), 0.12 + 0.86 * Math.cos(w)];
        b.teil(F.dreh(glatt([[1.06, 0.06], [1.2, 0.03], [1.24, 0.14], [1.13, 0.42], [0.86, 0.74], [0.46, 0.94], [0, 1.0]], b.n(24, 9)), k), { s: 'boden' });
        b.teil(lamellen(b, 0.2, -0.02, 1.13, 0.06, 38, 0.035), { s: 'matt', c: '#fff0d8', c2: '#e88a8a' });
        // weiße Tupfen in Sonnenblumenfolge, zum Rand kleiner
        const n = vnoise(6); for (let i = 0; i < 34; i++) { const w = Math.acos(1 - (i + 0.4) / 36), a = i * 2.39996 + 0.3, [r, y] = dom(w), s = (0.155 - 0.0022 * i) * (0.75 + 0.4 * Math.abs(Math.sin(i * 4.3))); b.teil(F.stelle(F.knolle(b.n(3, 1), (v) => 0.9 + 0.25 * n(v.x * 2 + i, v.y * 2, v.z * 2)).scale(s, s * 0.5, s), v3(Math.cos(a) * r, y - 0.005, Math.sin(a) * r), v3(Math.cos(a) * r / 1.4, (y - 0.12) * 1.5 + 0.1, Math.sin(a) * r / 1.4)), { s: 'matt', c: '#fffaf0', c2: '#ffd0c8' }); }
        b.teil(F.dreh(glatt([[0, -1.2], [0.3, -1.18], [0.46, -1.0], [0.4, -0.78], [0.29, -0.5], [0.25, -0.1], [0.29, 0.05]], b.n(18, 8)), b.n(22, 9)), { s: 'matt', c: '#fff6e4', c2: '#f0bfa8' });
        for (let i = 0; i < 3; i++) b.teil(F.reif(0.435 - i * 0.045, 0.035, b.n(24, 10)).translate(0, -0.97 + i * 0.12, 0), { s: 'matt', c: '#fffaf0', c2: '#f0b8a0' });
        // Manschette
        b.teil(flaeche(b.n(48, 18), b.n(6, 3), (u, w) => rund(u * PI2, 0.27 + 0.27 * (1 - w) ** 1.3 + 0.03 * (1 - w) * Math.sin(u * PI2 * 9), -0.24 + 0.2 * w), true), { s: 'matt', c: '#ffffff', c2: '#ffc8b8' });
        // Kinder und Gras am Fuß
        for (const [a, h, r, l] of [[0.95, 0.42, 0.25, 0.52], [3.7, 0.3, 0.19, 0.5], [2.3, 0.2, 0.13, 0.52]] as const) for (const t of pilzchen(b, h, r, '#ff5a3a', '#fffaf0')) b.teil(F.stelle(t.g, rund(a, l, -1.15), v3(Math.cos(a) * 0.45, 1, Math.sin(a) * 0.45)), t.a);
        b.teil(krone(b.n(7, 3), 5).scale(0.72, 0.2, 0.72).translate(0, -1.18, 0), { s: 'laub', c: '#9af05a', c2: '#1a8a5a' }); for (let i = 0; i < b.n(34, 14); i++) { const a = b.z.next() * PI2, r = b.z.range(0.45, 0.68), h = b.z.range(0.14, 0.3); b.teil(F.stelle(F.kegel(0.028, h, 4), rund(a, r, -1.1), v3(Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5)), { s: 'matt', c: '#c0ff6a', c2: '#3ab85a' }); }
        b.funken({ n: 22, c: '#fff0c0', c2: '#ffb0a0', art: 'fall', size: 1.1, r: 1.2 });
      },
    },
    erdstern: {
      f: ['#d8a8ff', '#7a4ad8', '#fff0b0', '#ffe06a'], v: 2, bau: (b) => {
        b.neig = 0.14; b.kipp = 0.42; b.tempo = 0.2;
        // aufgeplatzte Hülle: acht dicke Strahlen, die sich nach unten einrollen
        for (let i = 0; i < 8; i++) { const a = (i / 8) * PI2, l = 1 + 0.08 * Math.sin(i * 2.7), st = (seite: number): G => flaeche(b.n(8, 4), b.n(14, 6), (u, w) => { const x = (1 - 2 * u) * seite, B = 0.42 * (1 - w) ** 0.7 * (0.75 + 0.6 * w), bo = w * 2.1, r = 0.3 + 0.95 * l * Math.sin(bo * 0.78), y = -0.28 + 0.2 * Math.sin(bo) - 0.62 * w * w, d = 0.09 * (1 - w * 0.8) * (1 - x * x); return v3(r, y + (seite > 0 ? d - 0.12 * x * x * (1 - w) + 0.06 * (1 - w) * x * x * 2 : -d), x * B); }); b.teil(st(1).rotateY(-a), { s: 'fels', c: i % 2 ? '#ffc07a' : '#ffa868', c2: '#e0604a' }); b.teil(st(-1).rotateY(-a), { s: 'fels', c: '#c85a5a', c2: '#6a2a58' }); }
        b.teil(F.dreh(glatt([[0, -0.5], [0.4, -0.44], [0.62, -0.26], [0.5, -0.1]], b.n(8, 4)), b.n(24, 10)), { s: 'fels', c: '#c85a5a', c2: '#6a2a58' });
        // Kugel mit Mündung
        const n = vnoise(8); b.teil(flaeche(b.n(48, 18), b.n(30, 11), (u, w) => { const a = -Math.PI / 2 + w * 2.86, m = w > 0.9 ? (w - 0.9) * 1.6 : 0, r = 0.63 * (1 + 0.035 * n(Math.cos(u * PI2) * 3, w * 5, Math.sin(u * PI2) * 3)); return rund(u * PI2, Math.max(0.07, Math.cos(a) * r * (1 + m * 0.4)), 0.3 + Math.sin(a) * r * 0.95 + m * (1 + 0.25 * Math.sin(u * PI2 * 6))); }), { s: 'boden' });
        b.teil(F.kugel(0.1, b.n(3, 1)).scale(1, 0.4, 1).translate(0, 0.93, 0), { s: 'licht', c: '#fff6b0', c2: '#ffb03a' });
        // Sporenwölkchen steigen auf
        for (let i = 0; i < 4; i++) { const r = 0.09 + 0.035 * i, x = 0.08 * Math.sin(i * 2.4), y = 1.1 + i * 0.17; b.teil(krone(b.n(4, 2), 11 + i).scale(r, r * 0.85, r).translate(x, y, 0.06 * Math.cos(i * 2.2)), { s: 'matt', c: ['#fff0a8', '#ffe0c0', '#ffd0e0', '#f0c8ff'][i]!, c2: '#ff9ac0', glow: 0.25, um: { art: 'schweb', t: 1.2, amp: 0.05, ph: i * 1.1 } }); }
        for (const [a, h] of [[0.4, 0.24], [2.0, 0.3], [3.6, 0.2], [5.1, 0.26]] as const) for (const t of pilzchen(b, h, h * 0.55, '#6ae0d8', '#fff8d0')) b.teil(t.g.translate(Math.cos(a) * 0.86, -0.12, Math.sin(a) * 0.86), t.a);
        b.funken({ n: 44, c: '#ffe88a', c2: '#e0a8ff', art: 'steig', size: 1.3, r: 1.35 });
      },
    },
    hexenring: {
      f: ['#7ae87a', '#1a7a68', '#c8ff8a', '#ffb0e8'], v: 3, bau: (b) => {
        b.neig = 0.12; b.kipp = 0.55; b.tempo = 0.2; const n = vnoise(21);
        b.teil(flaeche(b.n(56, 22), b.n(26, 10), (u, w) => { const a = u * PI2, c = Math.cos(a) * 1.6, s = Math.sin(a) * 1.6, q = w < 0.62 ? w / 0.62 : 1; const rand = 1.18 + 0.06 * n(c, 0, s); return w < 0.62 ? rund(a, rand * Math.sin(q * 1.571) ** 0.8, -0.75 + 0.62 * q ** 1.4 - 0.12 * n(c * 2, q * 3, s * 2) * q * (1 - q) * 4) : rund(a, rand * (1 - (w - 0.62) / 0.38), -0.12 + 0.12 * Math.sin(((w - 0.62) / 0.38) * 1.571) ** 0.6); }), { s: 'boden' });
        for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 0.5 + 0.25 * Math.sin(i * 2); b.teil(ast([rund(a, r, -0.5), rund(a + 0.1, r * 0.95, -0.8), rund(a - 0.15, r * 0.7, -1.08)], (t) => 0.07 * (1 - t) + 0.01, b.n(7, 3), 5), { s: 'holz', c: '#c88a6a', c2: '#5a2a50' }); }
        // der Ring
        const C: [string, string][] = [['#ff5a5a', '#fff8ec'], ['#ffb84a', '#fff8d0'], ['#ff7ac8', '#fff0f8'], ['#8a7aff', '#d8f0ff']];
        for (let i = 0; i < 12; i++) { const a = (i / 12) * PI2, h = 0.32 + 0.16 * Math.abs(Math.sin(i * 1.9)), o = rund(a, 0.89, -0.06); for (const t of pilzchen(b, h, 0.17 + 0.05 * Math.abs(Math.sin(i * 2.7 + 1)), C[i % 4]![0], C[i % 4]![1], { spitz: 0.7 + 0.4 * (i % 3 === 0 ? 1 : 0) })) b.teil(F.stelle(t.g, o, v3(-Math.cos(a) * 0.14, 1, -Math.sin(a) * 0.14)), { ...t.a, um: { art: 'wiege', t: 1.6, amp: 0.09, ph: i * 1.047, piv: o, ax: v3(-Math.sin(a), 0, Math.cos(a)) } }); }
        // Tanzlichter in der Mitte
        for (let i = 0; i < 6; i++) { b.teil(F.kugel(0.055, b.gross ? 2 : 0).translate(0.43, 0.2 + 0.07 * (i % 2), 0), { s: 'licht', c: i % 2 ? '#fff6a0' : '#c8ffe0', c2: '#8aff9a', um: { art: 'dreh', t: 0.7, ph: i * 1.047 } }); }
        b.teil(F.gem(6, 0.42, 0.12).translate(0, 0, 0), { s: 'kristall', c: '#d8ff9a', c2: '#2ab87a', glow: 0.3 });
        for (let i = 0; i < b.n(46, 18); i++) { const a = b.z.next() * PI2, r = b.z.range(0.98, 1.14); b.teil(F.kegel(0.026, b.z.range(0.1, 0.2), 4).translate(Math.cos(a) * r, -0.09, Math.sin(a) * r), { s: 'matt', c: '#a8ff7a', c2: '#2a9a6a' }); }
        b.funken({ n: 30, c: '#c8ffa0', c2: '#ffc0f0', art: 'steig', size: 1.1, r: 1.2 });
      },
    },
    morchelturm: {
      f: ['#ffc06a', '#c8683a', '#7a2a48', '#ffb83a'], v: 4, bau: (b) => {
        b.neig = 0.16; b.tempo = 0.26; const N = 42, P: V[] = []; for (let i = 0; i < N; i++) { const y = 1 - (2 * (i + 0.5)) / N, a = i * 2.39996; P.push(v3(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y))); }
        const ell = (v: V): V => v3(v.x * 0.775, v.y * 0.95 + 0.42, v.z * 0.775), grat = (v: V): number => { let d1 = 9, d2 = 9; for (const q of P) { const d = q.distanceToSquared(v); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } const k = Math.sqrt(d2) - Math.sqrt(d1); return 1 - 0.19 * Math.min(1, Math.max(0, (k - 0.05) / 0.17)) ** 0.9; };
        const c = F.knolle(b.n(23, 10), grat); b.teil(c.scale(0.775, 0.95, 0.775).translate(0, 0.42, 0), { s: 'boden' });
        P.forEach((q, i) => { if (q.y < -0.75) return; const o = ell(q.clone().multiplyScalar(0.83)); b.teil(F.kugel(0.055 + 0.018 * (i % 3), b.gross ? 2 : 0).translate(o.x, o.y, o.z), { s: 'licht', c: i % 4 ? '#fff0a0' : '#ffd0a0', c2: '#ff9a3a', um: { art: 'puls', t: 1.3, amp: 0.2, ph: i * 1.3, piv: o } }); });
        // Stiel mit Falten, Tür und Treppe
        b.teil(flaeche(b.n(44, 16), b.n(16, 6), (u, w) => { const y = -1.35 + w * 1.15, r = (w < 0.06 ? w / 0.06 : 1) * (0.42 - 0.1 * Math.sin(w * 2.6) + 0.12 * (1 - w) ** 3 + 0.02 * Math.sin(u * PI2 * 9 + w * 3)); return rund(u * PI2, r, y); }), { s: 'matt', c: '#fff0d8', c2: '#e0a090' });
        for (const t of tuer(b, -0.93, 0.375, 0.13, 0)) b.teil(t.g, t.a); for (const a of [2.0, 4.2]) for (const t of fenster(b, -0.72, 0.335, 0.085, a)) b.teil(t.g, t.a);
        for (const [a, h] of [[0.9, 0.34], [2.9, 0.26], [5.0, 0.3]] as const) { const o = rund(a, 0.55, -1.28), g = F.knolle(b.n(7, 3), (v) => 0.9 + 0.1 * Math.sin(v.y * 9) * Math.sin(Math.atan2(v.z, v.x) * 5)).scale(h * 0.38, h * 0.62, h * 0.38).translate(0, h * 0.95, 0); b.teil(F.stelle(g, o, v3(Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3)), { s: 'fels', c: '#ffc06a', c2: '#a8484a' }); b.teil(F.stelle(F.zyl(h * 0.2, h * 0.14, h * 0.6, b.n(8, 5)), o, v3(Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3)), { s: 'matt', c: '#fff0d8', c2: '#e0a090' }); }
        b.teil(krone(b.n(7, 3), 15).scale(0.8, 0.16, 0.8).translate(0, -1.33, 0), { s: 'laub', c: '#8ae06a', c2: '#1a7a68' });
        b.mond(F.kugel(1, 2), { s: 'licht', c: '#fff6b0', c2: '#ffb03a' }, { r: 1.15, size: 0.06, t: 0.8, neig: 0.4 }); b.mond(F.kugel(1, 2), { s: 'licht', c: '#c8fff0', c2: '#4ae0c8' }, { r: 1.25, size: 0.05, t: -0.6, neig: -0.3, ph: 2 });
        b.funken({ n: 24, c: '#ffe08a', c2: '#ffa86a', art: 'glueh', size: 1.2, r: 1.2 });
      },
    },
    goldtrichter: {
      f: ['#ffd04a', '#f08a2a', '#6af0ff', '#fff0a0'], v: 5, bau: (b) => {
        b.neig = 0.14; b.kipp = 0.38; b.tempo = 0.24;
        const rand = (u: number, w: number): number => 1 + (0.09 * Math.sin(u * PI2 * 5) + 0.05 * Math.sin(u * PI2 * 9 + 1)) * w ** 4, prof = (w: number): [number, number] => [0.24 + 0.1 * (1 - w) ** 6 + 0.98 * w ** 3.4, -1.25 + 1.95 * w ** 0.86 - 0.12 * w ** 9], wel = (u: number, w: number): number => 0.09 * Math.sin(u * PI2 * 5 + 0.8) * w ** 5;
        const L = b.n(34, 13); b.teil(flaeche(L * (b.gross ? 5 : 4), b.n(26, 9), (u, w) => { const [r, y] = prof(w), f = Math.abs(Math.sin(u * Math.PI * L)) ** 0.7; return rund(u * PI2, r * rand(u, w) - 0.055 * (1 - f) * Math.min(1, w * 5) * (w < 0.96 ? 1 : (1 - w) * 25), y + wel(u, w)); }), { s: 'matt', c: '#ffb83a', c2: '#d85a3a' });
        b.teil(flaeche(b.n(70, 26), b.n(18, 7), (u, w) => { const q = 1 - w * 0.62, [r, y] = prof(q); return rund(u * PI2, r * rand(u, q) - 0.004, y + wel(u, q) + 0.03 * Math.sin(Math.min(1, w * 6) * 1.57)); }), { s: 'boden' });
        // Teich im Kelch, ein Goldfisch springt
        const T = 0.2; b.teil(F.kugel(0.485, b.n(9, 4)).scale(1, 0.06, 1).translate(0, T, 0), { s: 'wasser', c: '#8af6ff', c2: '#1a9ae0' }); b.teil(F.reif(0.33, 0.012, b.n(30, 14)).translate(0, T + 0.035, 0), { s: 'licht', c: '#ffffff', c2: '#a8f8ff', um: { art: 'puls', t: 2, amp: 0.25, piv: v3(0, T, 0) } });
        const um = { art: 'dreh', t: 1.1, ph: -3.1, piv: v3(0, T + 0.14, 0), ax: v3(1, 0, 0) } as const, fi = (g: G): G => g.rotateX(-0.2).translate(0, T + 0.14 + 0.36, 0); b.teil(fi(F.kugel(0.17, b.n(5, 2)).scale(0.6, 0.85, 1.35)), { s: 'glanz', c: '#ff6a3a', c2: '#ffe08a', um }); b.teil(fi(fuege(hin(F.blatt(0.5, 0.1, 3).scale(0.26, 0.26, 0.26), 0, 0.02, -0.18, -1.2, 0), hin(F.blatt(0.5, 0.1, 3).scale(0.26, 0.26, 0.26), 0, -0.02, -0.18, -1.95, 0), hin(F.blatt(0.5, 0.1, 3).scale(0.2, 0.2, 0.2), 0, 0.1, 0, -0.6, 1.57))), { s: 'matt', c: '#fff0b0', c2: '#ff8a4a', um }); for (const x of [-1, 1]) b.teil(fi(F.kugel(0.028, 1).translate(x * 0.085, 0.05, 0.14)), { s: 'glanz', c: '#2a1c38', c2: '#6a4a8a', um });
        for (const [a, h] of [[0.6, 0.42], [2.5, 0.34], [4.4, 0.38]] as const) b.teil(F.stelle(flaeche(b.n(20, 9), b.n(8, 4), (u, w) => rund(u * PI2, h * (0.12 + 0.42 * w ** 3) * (1 + 0.1 * Math.sin(u * PI2 * 5) * w), h * w), true), rund(a, 0.22, -1.15), v3(Math.cos(a) * 0.9, 1, Math.sin(a) * 0.9)), { s: 'matt', c: '#ffc84a', c2: '#e8703a' });
        b.teil(krone(b.n(7, 3), 25).scale(0.58, 0.2, 0.58).translate(0, -1.25, 0), { s: 'laub', c: '#7ae89a', c2: '#127a78' });
        for (let i = 0; i < 9; i++) { const a = i * 0.698, u = a / PI2, [r, y] = prof(0.98); b.teil(F.kugel(0.045, b.gross ? 2 : 0).translate(Math.cos(a) * r * rand(u, 1) * 0.99, y + wel(u, 1) + 0.045, Math.sin(a) * r * rand(u, 1) * 0.99), { s: 'wasser', c: '#d8ffff', c2: '#3ac0f0' }); }
        b.funken({ n: 26, c: '#fff0a0', c2: '#8af0ff', art: 'steig', size: 1.2, r: 1.2 });
      },
    },
    stufenschwamm: {
      f: ['#4a3ab8', '#4ae8e0', '#ff7ab0', '#ffd06a'], v: 6, bau: (b) => {
        b.neig = 0.2; b.kipp = 0.32; b.tempo = 0.3;
        b.teil(ast([v3(0.04, -1.42, 0), v3(-0.03, -0.7, 0.03), v3(0.03, 0.1, -0.02), v3(-0.02, 0.9, 0.02), v3(0.05, 1.4, 0)], (t) => 0.27 - 0.13 * t + 0.03 * Math.sin(t * 20) * (1 - t), b.n(26, 10), b.n(14, 7)), { s: 'holz', c: '#e0a07a', c2: '#5a2a58' });
        // Schwämme als Wendeltreppe
        const N = 11; for (let i = 0; i < N; i++) {
          const t = i / (N - 1), a0 = i * 1.18, y = -1.12 + 2.25 * t, R = 1.2 - 0.6 * t, sp = 1.0, rad = (u: number): number => R * (0.6 + 0.4 * Math.cos((2 * u - 1) * 1.5)) * (1 + 0.05 * Math.sin(u * 19 + i)), we = (u: number): number => 0.05 * R * Math.sin(u * 14 + i * 2), nu = b.n(22, 9);
          b.teil(flaeche(nu, b.n(7, 3), (u, w) => { const a = a0 + (2 * u - 1) * sp; return rund(a, 0.1 + (rad(u) - 0.1) * Math.sin((1 - w) * 1.571), y + we(u) * (1 - w) + 0.13 * R * Math.sin(w * 1.571) - 0.02); }), { s: 'boden' });
          b.teil(flaeche(nu, 3, (u, w) => { const a = a0 + (2 * u - 1) * sp; return rund(a, 0.1 + (rad(u) * 1.0 - 0.1) * w, y + we(u) * w - 0.02 - 0.16 * R * (1 - w) ** 1.2); }), { s: 'matt', c: '#fff0d0', c2: '#e89ab0' });
          b.teil(ast(Array.from({ length: 12 }, (_, j) => { const u = j / 11; return rund(a0 + (2 * u - 1) * sp, rad(u), y + we(u) - 0.02); }), 0.028, b.n(26, 10), 5), { s: 'matt', c: '#fff8e0', c2: '#ffd0b8' });
          if (i % 2 === 0) { const o = rund(a0, rad(0.5) * 0.93, y + 0.13); b.teil(F.kugel(0.055, b.gross ? 2 : 0).translate(o.x, o.y, o.z), { s: 'licht', c: '#fff6a8', c2: '#ffb03a', um: { art: 'schweb', t: 1.5, amp: 0.025, ph: i } }); }
        }
        for (const t of pilzchen(b, 0.26, 0.2, '#ff6a9a', '#fff4f0', { spitz: 1.1 })) b.teil(t.g.translate(0.05, 1.33, 0), t.a);
        b.funken({ n: 26, c: '#8af8f0', c2: '#ffb0d8', art: 'steig', size: 1.2, r: 1.2 });
      },
    },
    kappendorf: {
      f: ['#a8f06a', '#2a9a68', '#ffe8b0', '#ffc0e8'], v: 7, bau: (b) => {
        b.neig = 0.22; b.tempo = 0.26; b.luft = ['#d8ffb0', 0.45]; const n = vnoise(31); b.koerper((v) => 0.8 + 0.035 * n(v.x * 2, v.y * 2, v.z * 2), 14);
        const haus = (d: V, h: number, r: number, c: string, c2: string, dreh: number): void => { const st = r * 0.36; const teile = [...pilzchen(b, h, r, c, c2, { fein: 1.4, spitz: 0.95 }), ...tuer(b, h * 0.3, st * 0.86, r * 0.17, 0), ...fenster(b, h * 0.64, st * 0.74, r * 0.12, 1.9), ...fenster(b, h * 0.64, st * 0.74, r * 0.12, 4.3), ...fenster(b, h + r * 0.38, r * 0.83, r * 0.13, 0.5), ...fenster(b, h + r * 0.38, r * 0.83, r * 0.13, 3.4), { g: F.zyl(r * 0.11, r * 0.15, r * 0.4, b.n(8, 5)).translate(r * 0.45, h + r * 0.62, 0), a: { s: 'fels' as const, c: '#e8a088', c2: '#8a4a68' } }]; for (const t of teile) b.teil(b.auf(t.g, d, 1, 0.05, dreh), t.a); };
        haus(v3(0.06, 1, 0.12), 0.5, 0.5, '#ff4a4a', '#fff8ec', 0.2); haus(v3(0.95, 0.1, 0.62), 0.36, 0.38, '#4ac8e8', '#f0ffff', 1.2); haus(v3(-0.8, 0.12, 0.75), 0.38, 0.38, '#ffb03a', '#fff8d0', 2); haus(v3(0.12, -0.72, 0.8), 0.32, 0.34, '#b07aff', '#f8e8ff', 0.6); haus(v3(-0.75, -0.2, -0.75), 0.38, 0.38, '#ff7ab8', '#fff0f8', 4); haus(v3(0.7, -0.15, -0.8), 0.38, 0.37, '#6ad87a', '#f8ffd8', 5); haus(v3(-0.1, -1, -0.25), 0.34, 0.36, '#ff8a4a', '#fff4e0', 3);
        b.streu(b.n(40, 24), (z, i) => i % 3 ? [{ g: F.kegel(0.03, 0.12, 4), a: { s: 'matt', c: '#c8ff7a', c2: '#3ab86a' } }] : pilzchen(b, 0.1 + 0.06 * z.next(), 0.065, i % 2 ? '#ff8a5a' : '#8ae0ff', '#ffffff', { fein: 0.45 }), { tief: 0.02 });
        b.funken({ n: 22, c: '#fff0a0', c2: '#c8ffb0', art: 'glueh', size: 1.2, r: 1.25 });
      },
    },
    schleierdame: {
      f: ['#fff4f0', '#e8a8d8', '#ff7ac8', '#ffa0e0'], v: 8, bau: (b) => {
        b.neig = 0.12; b.kipp = -0.05; b.tempo = 0.3;
        b.teil(ast([v3(0, -1.3, 0), v3(0.03, -0.6, 0), v3(-0.02, 0.2, 0.01), v3(0, 0.85, 0)], (t) => 0.27 - 0.09 * t, b.n(22, 9), b.n(20, 9)), { s: 'boden' });
        // Hut: Glocke mit Krönchen
        b.teil(F.dreh(glatt([[0.36, 0.55], [0.46, 0.52], [0.47, 0.66], [0.38, 0.95], [0.24, 1.2], [0.14, 1.27], [0.1, 1.24]], b.n(18, 8)), b.n(32, 12)), { s: 'boden2', c: '#1fb8a8', c2: '#c8ffd8' }); b.teil(lamellen(b, 0.17, 0.62, 0.42, 0.53, 20, 0.02), { s: 'matt', c: '#8af0d8', c2: '#1a7a88' }); b.teil(F.reif(0.13, 0.04, b.n(20, 8)).translate(0, 1.27, 0), { s: 'glanz', c: '#fff0b0', c2: '#ffb04a' }); b.teil(F.kugel(0.095, b.n(3, 1)).translate(0, 1.4, 0), { s: 'licht', c: '#fff6b0', c2: '#ffa04a', um: { art: 'schweb', t: 1.5, amp: 0.03 } });
        // Schleier: Netz aus zwei Scharen gegenläufiger Fäden
        const sch = (w: number, a: number): V => { const r = 0.4 + 0.86 * Math.sin(w * 1.45) ** 1.15 * (1 + 0.05 * Math.sin(a * 6) * w), y = 0.56 - 1.32 * w ** 1.25 + 0.05 * Math.cos(a * 6) * w; return rund(a, r, y); }, M = b.n(26, 12);
        for (let i = 0; i < M; i++) for (const s of [1, -1]) b.teil(ast(Array.from({ length: 8 }, (_, j) => sch(j / 7, (i / M) * PI2 + s * (j / 7) * 1.0)), (t) => 0.013 + 0.011 * t, b.n(13, 6), b.gross ? 4 : 3), { s: 'licht', c: '#ffb84a', c2: '#ff4a9a', glow: 0.6 });
        for (const w of [0.03, 1]) b.teil(ast(Array.from({ length: 36 }, (_, i) => sch(w, (i / 36) * PI2)), w > 0.5 ? 0.034 : 0.03, b.n(80, 30), 5, true), { s: 'licht', c: '#ffc85a', c2: '#ff5aa0', glow: 0.7 });
        for (let i = 0; i < 12; i++) { const o = sch(1, (i / 12) * PI2 + 0.26); b.teil(F.kugel(0.055, b.gross ? 2 : 0).translate(o.x, o.y - 0.09, o.z), { s: 'licht', c: '#ffffff', c2: '#ff9ae0', um: { art: 'puls', t: 1.8, amp: 0.25, ph: i, piv: v3(o.x, o.y - 0.09, o.z) } }); }
        // Knolle, aus der sie geschlüpft ist
        b.teil(flaeche(b.n(40, 16), b.n(12, 5), (u, w) => rund(u * PI2, 0.5 * Math.sin(0.02 + w * 2.0) ** 0.7 * (1 - 0.18 * w), -1.55 + 0.52 * w + 0.07 * Math.sin(u * PI2 * 7) * w ** 3), true), { s: 'matt', c: '#c88aff', c2: '#6a3ab8' });
        for (const [a, h] of [[0.7, 0.24], [2.6, 0.3], [4.8, 0.2]] as const) for (const t of pilzchen(b, h, h * 0.55, '#ff7ac8', '#fff0f8', { spitz: 1.2 })) b.teil(F.stelle(t.g, rund(a, 0.46, -1.4), v3(Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5)), t.a);
        b.funken({ n: 44, c: '#ffe8a0', c2: '#ff9ae0', art: 'glueh', size: 1.4, r: 1.15 });
      },
    },
    myzelherz: {
      f: ['#5affd8', '#2a1470', '#7a2ad0', '#d8ff6a'], v: 9, bau: (b) => {
        b.neig = 0.25; b.tempo = 0.22; b.luft = ['#5affd0', 0.5]; const um = { art: 'puls', t: 1.7, amp: 0.05 } as const, n = vnoise(41); b.rad = () => 1.08;
        b.teil(F.knolle(b.n(16, 7), (v) => 0.52 * (1 + 0.16 * n(v.x * 2.2, v.y * 2.2, v.z * 2.2))), { s: 'boden', um });
        // Knoten und Fäden: jeder Knoten hält seine drei nächsten Nachbarn
        const P = b.orte(38, () => true, 0.5).map((d) => d.multiplyScalar(1.08)), da = new Set<string>();
        P.forEach((p, i) => { P.map((q, j) => [q.distanceTo(p), j] as const).sort((x, y) => x[0] - y[0]).slice(1, 4).forEach(([, j]) => { const k = [i, j].sort((x, y) => x - y).join(); if (da.has(k)) return; da.add(k); const q = P[j]!, m = p.clone().add(q).normalize().multiplyScalar(1.0 + 0.05 * Math.sin(i * 3 + j)); b.teil(ast([p, p.clone().lerp(m, 0.55).multiplyScalar(0.97), m, q.clone().lerp(m, 0.55).multiplyScalar(0.98), q], (t) => 0.032 + 0.05 * Math.abs(2 * t - 1) ** 3, b.n(12, 5), b.gross ? 6 : 3), { s: 'glanz', c: '#a8ffe0', c2: '#3a9ae8', glow: 0.35 }); }); if (i % 3 === 0) b.teil(ast([p, p.clone().multiplyScalar(0.72).add(v3(0.08 * Math.sin(i), 0.08 * Math.cos(i * 2), 0.05)), p.clone().multiplyScalar(0.46)], (t) => 0.04 - 0.02 * t, b.n(9, 4), b.gross ? 5 : 3), { s: 'licht', c: '#d8ff9a', c2: '#3ae0b0', glow: 0.5 }); });
        // an jedem Knoten sitzt ein Leuchtpilz
        const C: [string, string][] = [['#ff6ad8', '#ffe8ff'], ['#ffc84a', '#fff8d8'], ['#6a8aff', '#e0f0ff'], ['#ff7a6a', '#fff0e0']]; P.forEach((p, i) => { const g = i % 4 === 0 ? 1.55 : 0.75 + 0.3 * ((i * 7) % 5) / 4; for (const t of pilzchen(b, 0.17, 0.14, C[i % 4]![0], C[i % 4]![1], { fein: g > 1.2 ? 0.9 : 0.6, stiel: '#e0fff4' })) b.teil(b.auf(t.g, p, g, 0.02), { ...t.a, glow: t.a.s === 'boden2' ? 0.3 : 0.15 }); });
        for (let i = 0; i < 5; i++) b.teil(F.kugel(0.045, b.gross ? 2 : 0).translate(0.78, 0, 0), { s: 'licht', c: '#f0ffb0', c2: '#8aff6a', um: { art: 'dreh', t: 0.9 - 0.1 * i, ph: i * 1.3, ax: v3(Math.sin(i * 2), 1, Math.cos(i * 3)) } });
        b.funken({ n: 50, c: '#c8ff8a', c2: '#6affe8', art: 'steig', size: 1.2, r: 1.3 });
      },
    },
    nachtpagode: {
      f: ['#5a3ad8', '#141048', '#6ae8ff', '#ff6ae0'], v: 10, bau: (b) => {
        b.neig = 0.12; b.kipp = -0.14; b.tempo = 0.24; const E: [number, number, number][] = [[-0.42, 1.22, 0.5], [0.3, 0.86, 0.42], [0.88, 0.52, 0.42]];
        E.forEach(([y, R, h], i) => {
          const k = b.n(48 - i * 8, 16), z = 8 - i, wel = (u: number, w: number): number => 0.045 * R * Math.cos(u * PI2 * z) * (1 - w) ** 3;
          b.teil(flaeche(k, b.n(16, 6), (u, w) => { const a = w * 1.57; return rund(u * PI2, R * (Math.cos(a) ** (i === 2 ? 1.25 : 1.0)) + 0.0, y + h * Math.sin(a) ** 0.95 + (i === 2 ? 0.12 * w ** 6 : 0) - 0.1 * R * (1 - w) ** 4 + wel(u, w)); }), { s: 'boden' });
          // leuchtende Lamellen und Rand
          b.teil(lamellen(b, 0.14, y + 0.12, R * 0.985, y - 0.08 * R, 30 - i * 6, 0.03), { s: 'licht', c: i % 2 ? '#ff9af0' : '#8af4ff', c2: i % 2 ? '#8a2ad8' : '#3a4ae8', glow: 0.55 }); b.teil(ast(Array.from({ length: 40 }, (_, j) => rund((j / 40) * PI2, R, y - 0.1 * R + 0.045 * R * Math.cos((j / 40) * PI2 * z))), 0.022, b.n(90, 32), 5, true), { s: 'licht', c: i % 2 ? '#ffd0ff' : '#c8fbff', c2: '#6ab0ff', glow: 0.9 });
          // Lichterketten am Rand
          for (let j = 0; j < z; j++) { const a = ((j + 0.5) / z) * PI2, l = 0.2 + 0.13 * Math.abs(Math.sin(j * 2.1 + i)), o = rund(a, R * 0.985, y - 0.14 * R), um = { art: 'wiege', t: 1.3, amp: 0.13, ph: j * 0.9 + i, piv: o, ax: v3(Math.cos(a), 0, Math.sin(a)) } as const; b.teil(F.zyl(0.008, 0.008, l, 4).translate(o.x, o.y - l, o.z), { s: 'licht', c: '#c8c0ff', um }); b.teil(F.dreh([[0, -0.07], [0.055, -0.03], [0.05, 0.03], [0, 0.07]], b.n(10, 5)).translate(o.x, o.y - l, o.z), { s: 'licht', c: j % 2 ? '#fff0a0' : '#ffc0f0', c2: j % 2 ? '#ffa83a' : '#ff5ac8', glow: 0.9, um }); }
        });
        // gerippter Stiel mit Fenstern
        b.teil(flaeche(b.n(56, 20), b.n(20, 8), (u, w) => { const y = -1.3 + 2.25 * w; return rund(u * PI2, (0.3 - 0.13 * w + 0.22 * (1 - w) ** 7) * (1 + 0.06 * Math.sin(u * PI2 * 9)), y); }), { s: 'glanz', c: '#d8c8ff', c2: '#6a5ae8' });
        for (const [y, r] of [[-0.82, 0.3], [0.08, 0.235], [0.76, 0.19]] as const) for (let i = 0; i < 5; i++) for (const t of fenster(b, y, r - 0.02, 0.062, i * 1.257 + y)) b.teil(t.g, t.a);
        for (let i = 0; i < 7; i++) { const a = i * 0.9; b.teil(ast([rund(a, 0.3, -1.12), rund(a + 0.12, 0.58, -1.28), rund(a - 0.05, 0.72, -1.52), rund(a + 0.2, 0.56, -1.72)], (t) => 0.1 * (1 - t) + 0.012, b.n(10, 4), b.n(7, 4)), { s: 'glanz', c: '#b8a8ff', c2: '#4a3ac8' }); }
        // Mondsichel auf der Spitze, kleine Hüte kreisen
        b.teil(ast(Array.from({ length: 9 }, (_, i) => { const a = 0.9 + i * 0.56; return v3(Math.cos(a) * 0.17, 1.58 + Math.sin(a) * 0.17, 0); }), (t) => 0.065 * Math.sin(Math.PI * t) + 0.002, b.n(20, 9), b.n(8, 5)), { s: 'licht', c: '#fff6b8', c2: '#ffc04a', glow: 1, um: { art: 'dreh', t: 0.7 } });
        for (let i = 0; i < 6; i++) for (const t of pilzchen(b, 0.16, 0.12, ['#ff6ad0', '#6af0ff', '#ffd05a'][i % 3]!, '#ffffff', { fein: 0.7 })) b.teil(t.g.translate(1.42, -0.95 + 0.42 * (i % 3), 0), { ...t.a, glow: 0.25, um: { art: 'dreh', t: 0.35, ph: i * 1.047 } });
        b.ring({ c: '#8af4ff', c2: '#b04aff', art: 'bogen', r0: 1.45, r1: 1.8, neig: 0.34 }); b.funken({ n: 70, c: '#c8f8ff', c2: '#ffa8f0', art: 'steig', size: 1.3, r: 1.4 });
      },
    },
    funkhut: {
      f: ['#ff5a4a', '#c81a50', '#b8ff7a', '#ffffff'], v: 1, bau: (b) => {
        b.neig = 0.16; b.kipp = -0.1; b.tempo = 0.16; const Y = 0.42, sch = { art: 'schweb', t: 1.1, amp: 0.045 } as const, k = b.n(52, 18);
        // Untertasse: flacher Fliegenpilzhut
        b.teil(F.dreh(glatt([[1.0, -0.13], [1.38, -0.08], [1.46, 0.0], [1.34, 0.1], [0.95, 0.26], [0.5, 0.38]], b.n(20, 8)), k).translate(0, Y, 0), { s: 'boden', um: sch }); b.teil(lamellen(b, 0.34, Y - 0.22, 1.36, Y - 0.07, 40, 0.028), { s: 'licht', c: '#e0ffa0', c2: '#3ad880', glow: 0.5, um: sch });
        for (const [m, r, y, s] of [[14, 1.06, 0.215, 0.1], [9, 0.72, 0.325, 0.085]] as const) for (let i = 0; i < m; i++) { const a = ((i + (m === 9 ? 0.5 : 0)) / m) * PI2; b.teil(F.stelle(F.kugel(s, b.gross ? 2 : 0).scale(1, 0.5, 1), rund(a, r, Y + y), v3(Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35)), { s: 'matt', c: '#fffaf0', c2: '#ffd0c8', um: sch }); }
        // Lauflicht am Rand
        const L = 18; for (let i = 0; i < L; i++) { const o = rund((i / L) * PI2, 1.46, Y); b.teil(F.kugel(0.055, b.gross ? 2 : 0).translate(o.x, o.y, o.z), { s: 'licht', c: ['#fff48a', '#8affc0', '#8ad8ff'][i % 3]!, c2: ['#ffb03a', '#2ad88a', '#3a8aff'][i % 3]!, glow: 1, um: { art: 'puls', t: 3, amp: 0.4, ph: i * 1.047, piv: o } }); }
        // Pilotin unter der Glashaube
        for (const t of [{ g: F.kugel(0.24, b.n(6, 3)).scale(1, 1.05, 1).translate(0, 0.55, 0), a: { s: 'glanz', c: '#a8ff8a', c2: '#3ac86a' } }, ...[-1, 1].flatMap((x) => [{ g: F.kugel(0.092, b.n(4, 2)).translate(x * 0.105, 0.6, 0.18), a: { s: 'glanz', c: '#ffffff', c2: '#e0f0ff' } }, { g: F.kugel(0.048, b.n(3, 1)).translate(x * 0.105, 0.6, 0.252), a: { s: 'glanz', c: '#2a1c48', c2: '#6a4ac0' } }, { g: ast([v3(x * 0.08, 0.76, 0), v3(x * 0.14, 0.95, 0), v3(x * 0.24, 1.04, 0)], 0.018, b.n(6, 3), 5), a: { s: 'matt', c: '#7ae06a', c2: '#3ab85a' } }, { g: F.kugel(0.052, b.gross ? 2 : 0).translate(x * 0.25, 1.06, 0), a: { s: 'licht', c: '#fff48a', c2: '#ff9a4a', glow: 1 } }]), { g: ast([v3(-0.07, 0.475, 0.225), v3(0, 0.445, 0.24), v3(0.07, 0.475, 0.225)], 0.014, 5, 4), a: { s: 'matt', c: '#1a6a4a', c2: '#1a6a4a' } }] as { g: G; a: Anstrich }[]) b.teil(t.g.translate(0, Y - 0.08, 0), { ...t.a, um: sch });
        for (let i = 0; i < 4; i++) b.teil(ast(Array.from({ length: 9 }, (_, j) => { const a = (j / 8) * Math.PI; return v3(Math.cos(a) * 0.46, Math.sin(a) * 0.78, 0); }), 0.017, b.n(24, 10), 5).rotateY(i * 0.785 + 0.39).translate(0, Y + 0.3, 0), { s: 'glanz', c: '#d8fbff', c2: '#6ac8ff', um: sch }); b.teil(F.reif(0.48, 0.045, b.n(36, 14)).translate(0, Y + 0.34, 0), { s: 'metall', c: '#fff0c0', c2: '#ffa86a', um: sch });
        // Lichtstrahl aus Ringen, darin schwebt ein Gartenzwerg
        for (let i = 0; i < 6; i++) b.teil(F.reif(0.34 + 0.075 * i, 0.02 + 0.003 * i, b.n(40, 16)).translate(0, Y - 0.34 - i * 0.24, 0), { s: 'licht', c: '#7ae84a', c2: '#1ab86a', glow: 0.7, um: { art: 'schweb', t: 1.8, amp: 0.05, ph: -i * 0.8 } });
        const zw = { art: 'wiege', t: 1.4, amp: 0.22, piv: v3(0, -0.5, 0), ax: v3(0.3, 0, 1) } as const, z = (g: G): G => g.scale(1.15, 1.15, 1.15).translate(0, -0.62, 0);
        for (const [g, a] of [[F.dreh(glatt([[0, -0.3], [0.16, -0.28], [0.2, -0.12], [0.12, 0.05], [0, 0.08]], b.n(10, 5)), b.n(16, 7)), { s: 'matt', c: '#4a9aff', c2: '#2a4ac8' }], [F.kugel(0.115, b.n(4, 2)).translate(0, 0.13, 0), { s: 'matt', c: '#ffd0a8', c2: '#f09a88' }], [F.kegel(0.15, 0.4, b.n(14, 7)).rotateX(-0.12).translate(0, 0.18, -0.01), { s: 'matt', c: '#ff4a3a', c2: '#c81a4a' }], [F.knolle(b.n(5, 2), (v) => 0.13 * (1 - 0.35 * Math.max(0, -v.y))).scale(0.95, 1.25, 0.6).translate(0, 0.0, 0.085), { s: 'laub', c: '#ffffff', c2: '#d8c8f0' }], [F.kugel(0.035, 1).translate(0, 0.13, 0.125), { s: 'matt', c: '#ff9a8a', c2: '#ff8a7a' }], [fuege(...[-1, 1].map((x) => F.kugel(0.017, 1).translate(x * 0.045, 0.165, 0.105))), { s: 'glanz', c: '#2a1c38', c2: '#2a1c38' }], [fuege(...[-1, 1].map((x) => F.stab(0.045, 0.16).rotateZ(x * -2.3).translate(x * 0.2, 0.06, 0.02))), { s: 'matt', c: '#4a9aff', c2: '#2a4ac8' }], [fuege(...[-1, 1].map((x) => F.kugel(0.075, b.n(3, 1)).scale(0.85, 0.7, 1.3).translate(x * 0.09, -0.32, 0.04))), { s: 'glanz', c: '#6a3a4a', c2: '#c08a7a' }]] as [G, Anstrich][]) b.teil(z(g), { ...a, um: zw });
        b.teil(krone(b.n(7, 3), 45).scale(0.62, 0.13, 0.62).translate(0, -1.36, 0), { s: 'laub', c: '#a8ff7a', c2: '#1a8a6a' }); for (let i = 0; i < 4; i++) for (const t of pilzchen(b, 0.14, 0.09, '#ff6a5a', '#ffffff', { fein: 0.7 })) b.teil(t.g.translate(Math.cos(i * 1.6 + 0.5) * 0.47, -1.3, Math.sin(i * 1.6 + 0.5) * 0.47), t.a);
        b.funken({ n: 40, c: '#e0ff9a', c2: '#7affc0', art: 'steig', size: 1.2, r: 1.2 });
      },
    },
  },
});
