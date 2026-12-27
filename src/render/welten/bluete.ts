import { type Anstrich, type Bau, F, familie, fuege, type G, v3, vnoise } from './kit';
import { ast, flaeche, glatt, hin, krone, rund } from './wald';

type V = ReturnType<typeof v3>;
const PI2 = Math.PI * 2, GRUEN = { s: 'matt', c: '#7ae06a', c2: '#1a8a5a' } as const;
/** Blütenblatt nach außen (+x): lang, breit, hebt sich um hub und biegt sich am Ende um bieg; spitz 0..1. Beidseitig sichtbar, w = Weg nach außen */
const blatt = (nu: number, nw: number, r0: number, lang: number, breit: number, hub: number, bieg: number, spitz = 0.3, mulde = 0.12): G => flaeche(nu, nw, (u, w) => { const x = 2 * u - 1, B = breit * Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * w) ** (1.15 - spitz * 0.45)) ** (0.55 + spitz * 0.35); return v3(r0 + lang * w, hub * Math.sin(w * 1.571) + bieg * w * w + mulde * x * x * (1 - w * 0.4), x * B); }, true);
/** kleine Blume auf y = h: Blätter, Mitte, dazu ein Stiel */
const blume = (b: Bau, r: number, h: number, c: string, c2: string, o: { n?: number; mitte?: string; stiel?: boolean; hub?: number } = {}): { g: G; a: Anstrich }[] => {
  const n = o.n ?? 5, g = fuege(...Array.from({ length: n }, (_, i) => blatt(2, b.gross ? 4 : 2, r * 0.12, r * 0.9, r * 1.75 / n + r * 0.08, r * (o.hub ?? 0.42), -r * 0.12, 0.2, r * 0.12).rotateY((i / n) * PI2).translate(0, h, 0)));
  return [{ g, a: { s: 'matt', c, c2, glow: 0.22 } }, { g: F.kugel(r * 0.27, b.gross ? 1 : 0).scale(1, 0.75, 1).translate(0, h + r * 0.12, 0), a: { s: 'licht', c: o.mitte ?? '#ffe05a', c2: '#ff9a3a' } }, ...(o.stiel === false ? [] : [{ g: F.zyl(r * 0.09, r * 0.07, h + 0.02, b.gross ? 6 : 3), a: GRUEN }])];
};
/** kleiner Falter um den Ursprung */
const falter = (b: Bau): G => fuege(F.stab(0.05, 0.4).rotateX(Math.PI / 2), ...[-1, 1].flatMap((x) => [hin(F.blatt(0.45, 0.1, b.n(3, 1)), x * 0.03, 0.02, 0.05, 1.15, 0, 0).rotateY(x * 1.25).translate(0, 0.1, 0), hin(F.blatt(0.42, 0.1, b.n(3, 1)).scale(0.75, 0.75, 0.75), 0, 0.02, -0.05, 1.2, 0, 0).rotateY(x * 2.2).translate(0, 0.08, 0)]));

/** Blüten: Blütenstaub, Lack, Wasser, Pelz. boden2 = Blütenblatt, innen in der zweiten, außen in der ersten Farbe des Teils */
export default familie({
  hoehe: `if(v<1.5) return .05*n3(p*16.); if(v<2.5) return .012*n3(vec3(atan(p.z,p.x)*14.,p.y*1.5,1.)); if(v<3.5) return .04*f3(p*5.); if(v<4.5) return .05*n3(p*20.); if(v<5.5) return .004*f3(p*9.); if(v<6.5) return .02*sin(length(p.xz)*22.-uT*1.4+n3(p*3.)*4.);
    if(v<7.5) return .035*n3(p*vec3(26.,26.,13.)); if(v<8.5) return .02*f3(p*6.); if(v<9.5) return .05*f3(p*6.); if(v<10.5) return .03*n3(p*12.); return .03*(1.-smoothstep(0.,.08,abs(n3(p*5.)-.5)));`,
  boden: `if(v<1.5){ float w=n3(p*16.); base=mix(uB,uA,smoothstep(.2,.75,w)); base=mix(base,uC,1.-smoothstep(.0,.3,length(p.xz))); em=uA*.12; gl=.2; }
    else if(v<2.5){ float a=atan(p.z,p.x),w=n2(vec2(a*14.,p.y*2.)); base=mix(uB,uA,smoothstep(-.75,.65,p.y+.35*(w-.5))); base=mix(base,uC,smoothstep(.62,.98,p.y+.3*w)); base=mix(base,uD,(1.-smoothstep(-.85,-.5,p.y+.2*w))); em=uA*pow(1.-nv,2.5)*.3+base*.16; gl=.55; }
    else if(v<3.5){ float h=f3(p*3.); base=mix(uB,uA,smoothstep(.3,.65,h)); base=mix(base,uD,smoothstep(.5,.62,n3(p*5.+4.))*.45); base=mix(base,uC,(1.-smoothstep(.1,.16,vor(p*7.).x))*.9); gl=.1; }
    else if(v<4.5){ base=mix(uB,uA,n3(p*20.)); em=uC*.2; gl=.1; }
    else if(v<5.5){ float a=atan(p.z,p.x)*2.546,y=p.y*6.; base=mix(uB,uA,smoothstep(-.8,.6,p.y)); vec2 g=vec2(a*2.5+.5*mod(floor(y*.9),2.),y*.9); vec2 k=fract(g)-.5; float t=1.-smoothstep(.17,.22,length(k*vec2(.62,1.))); base=mix(base,uC,t); float ba=smoothstep(.0,.02,abs(p.y+.02)-.13); base=mix(uD,base,ba); base=mix(uC,base,smoothstep(.0,.02,abs(abs(p.y+.02)-.14)-.012)); gl=1.; }
    else if(v<6.5){ float d=length(p.xz),w=n3(vec3(p.xz*5.,uT*.25)),r=.5+.5*sin(d*22.-uT*1.4+n3(p*3.)*4.); base=mix(uB,uA,clamp(w*.6+r*.3,0.,1.)); em=uC*(smoothstep(.75,1.,r)*.25+(1.-smoothstep(.0,.9,d))*.35); gl=1.; me=.2; }
    else if(v<7.5){ float w=n3(p*vec3(26.,26.,13.)),z=p.z+.05*(n3(p*9.)-.5); float s=smoothstep(-.03,.03,sin(z*7.2+.9)); base=mix(uB,uA,s); base=mix(base,uC,1.-smoothstep(-.78,-.6,z)); base*=.72+.45*w; em=base*pow(1.-nv,2.)*.35; gl=.05; }
    else if(v<8.5){ base=mix(uB,uA,f3(p*4.)); gl=.4; }
    else if(v<9.5){ float h=f3(p*4.); base=mix(uB,uA,smoothstep(.3,.7,h)); float s=smoothstep(.8,.88,n3(p*17.)); em=uC*s*.8+uD*(1.-smoothstep(.02,.07,abs(n3(p*3.)-.5)))*.35; gl=.15; }
    else if(v<10.5){ float d=length(p.xz),w=n3(vec3(d*13.,atan(p.z,p.x)*3.+d*9.,uT*.15)); vec3 c=mix(uB,uC,smoothstep(.12,.55,d)); c=mix(c,vec3(.55,.25,1.),smoothstep(.6,1.05,d)); c=mix(c,vec3(.12,.5,1.),smoothstep(1.05,1.5,d)); base=mix(c*.55,c,w); base=mix(uA,base,smoothstep(.05,.24,d)); em=c*(.2+.3*w)+vec3(1.,.95,.9)*smoothstep(.8,.9,n3(p*24.))*.7; gl=.5; }
    else { float w=n3(p*5.),a=1.-smoothstep(.0,.06,abs(w-.5)); base=mix(uB,uA,smoothstep(.3,.7,f3(p*3.))); base=mix(base,uD,smoothstep(.72,.8,n3(p*12.))*.8); em=uC*a*(.3+.2*sin(uT*2.+p.y*5.)); gl=.85; }`,
  boden2: `float a=atan(p.z,p.x),w=n2(vec2(a*21.,r*2.6)),t=smoothstep(.12,1.15,r+.16*(w-.5)); base=mix(vD,vC,t); base*=.9+.18*w; em=vC*pow(1.-nv,2.5)*.28+base*.14; gl=.3;`,
  welten: {
    gaensestern: {
      f: ['#ffd83a', '#f08a1a', '#fff2a0', '#ffffff'], v: 1, bau: (b) => {
        b.neig = 0.2; b.kipp = 0.78; b.tempo = 0.22;
        // drei Kränze aus Blättern mit rosa Spitzen
        for (const [n, l, br, y, hub, bieg, c, c2] of [[21, 1.12, 0.135, -0.06, 0.1, -0.2, '#ffffff', '#ffd8ec'], [17, 0.98, 0.125, 0.02, 0.17, -0.12, '#fffafc', '#ffc8e4'], [13, 0.76, 0.11, 0.08, 0.27, -0.05, '#ffffff', '#fff0c0']] as const) for (let i = 0; i < n; i++) { const a = (i / n) * PI2 + n, s = 1 + 0.06 * Math.sin(i * 5.3); b.teil(blatt(b.n(6, 2), b.n(9, 3), 0.3, l * s, br, hub, bieg + 0.05 * Math.sin(i * 3.7), 0.05, 0.05).rotateY(a).translate(0, y, 0), { s: 'boden2', c: i % 3 === 1 ? '#ff9ad0' : c, c2 }); }
        // Körbchen in Sonnenblumenfolge
        b.teil(F.dreh(glatt([[0.46, -0.02], [0.45, 0.14], [0.32, 0.29], [0, 0.34]], b.n(10, 5)), b.n(30, 12)), { s: 'boden' }); const N = b.n(120, 45); for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, a = i * 2.39996, q = 0.45 * Math.sqrt(t), y = 0.33 - 0.22 * t * t - 0.08 * t; b.teil(F.kugel(0.038 + 0.012 * t, b.n(1, 0)).translate(Math.cos(a) * q, y, Math.sin(a) * q), { s: 'matt', c: t < 0.25 ? '#e8ff7a' : i % 2 ? '#ffe04a' : '#ffb82a', c2: '#e87a1a', glow: 0.15 }); }
        // Stiel, Kelch, Blätter
        b.teil(F.dreh(glatt([[0.06, -0.45], [0.2, -0.3], [0.42, -0.1], [0.4, 0]], b.n(8, 4)), b.n(20, 8)), GRUEN); b.teil(ast([v3(0, -0.38, 0), v3(0.04, -0.75, 0.03), v3(-0.04, -1.1, 0.1), v3(0.05, -1.4, 0.05)], 0.075, b.n(12, 5), b.n(9, 5)), GRUEN);
        for (const [a, l] of [[0.6, 0.8], [3.4, 0.72]] as const) b.teil(blatt(4, b.n(9, 4), 0.02, l, 0.16, 0.3, -0.12, 0.7, 0.06).rotateY(a).translate(0, -1.12, 0.06), { s: 'laub', c: '#a8f05a', c2: '#2a9a4a' });
        for (const [a, r] of [[0.5, 1.12], [1.9, 0.9], [3.3, 1.18], [4.6, 0.98], [5.6, 1.2]] as const) b.teil(F.kugel(0.05, b.gross ? 2 : 0).translate(Math.cos(a) * r, 0.05, Math.sin(a) * r), { s: 'wasser', c: '#e0fbff', c2: '#4ac0f0' });
        b.mond(falter(b), { s: 'glanz', c: '#6ac8ff', c2: '#c8a0ff' }, { r: 1.25, size: 0.3, t: 0.7, neig: 0.45 }); b.mond(falter(b), { s: 'glanz', c: '#ff8ac0', c2: '#ffd06a' }, { r: 1.1, size: 0.24, t: -0.55, neig: -0.5, ph: 2 });
        b.funken({ n: 24, c: '#fff0a0', c2: '#ffd0f0', art: 'steig', size: 1.1, r: 1.25 });
      },
    },
    tulpenkelch: {
      f: ['#ff7a3a', '#f0285a', '#fff07a', '#c8f07a'], v: 2, bau: (b) => {
        b.neig = 0.14; b.kipp = 0.3; b.tempo = 0.28; const nu = b.n(14, 6), nw = b.n(20, 8);
        // sechs Blätter in zwei Kreisen, oben leicht geöffnet
        for (let i = 0; i < 6; i++) { const in_ = i % 2, a0 = (i / 6) * PI2, bl = (aus: number): G => flaeche(nu, nw, (u, w) => { const x = (2 * u - 1) * aus, s = Math.sin(Math.PI * Math.min(1, 0.2 + 0.8 * w) ** 1.25) ** 0.62, a = x * 0.82 * s, R = (0.2 + 0.62 * Math.sin(Math.min(1, w * 1.25) * 1.75) * (1 - 0.12 * w) + 0.16 * w ** 5) * (in_ ? 0.93 : 1.03) - 0.05 * x * x - (aus < 0 ? 0.035 : 0); return rund(a, R, -0.86 + 1.86 * w ** 0.95 - 0.1 * x * x * w); }); for (const s of [1, -1]) b.teil(bl(s).rotateY(-a0), s > 0 ? { s: 'boden' } : { s: 'matt', c: '#ffc86a', c2: '#ff6a5a' }); }
        // Licht im Kelch
        b.teil(F.dreh(glatt([[0.07, -0.7], [0.1, -0.2], [0.09, 0.2], [0.17, 0.3], [0.1, 0.4], [0, 0.42]], b.n(12, 6)), b.n(14, 7)), { s: 'licht', c: '#e8ff9a', c2: '#8ad84a' }); for (let i = 0; i < 6; i++) { const a = i * 1.047; b.teil(ast([rund(a, 0.08, -0.6), rund(a, 0.24, -0.1), rund(a, 0.3, 0.42)], 0.017, b.n(6, 3), 4), { s: 'matt', c: '#fff0b0', c2: '#ffc06a' }); b.teil(F.stab(0.045, 0.12).translate(Math.cos(a) * 0.31, 0.47, Math.sin(a) * 0.31), { s: 'licht', c: '#ffe04a', c2: '#ff9a2a' }); }
        // Stiel und Schwertblätter
        b.teil(ast([v3(0, -0.84, 0), v3(0.03, -1.2, 0), v3(-0.03, -1.6, 0.02)], (t) => 0.1 + 0.02 * t, b.n(8, 4), b.n(10, 6)), { ...GRUEN, c: '#a8f06a' });
        for (const [a, h] of [[0.3, 1.15], [2.5, 0.95], [4.4, 1.05]] as const) b.teil(flaeche(b.n(6, 3), b.n(14, 6), (u, w) => { const x = 2 * u - 1, B = 0.17 * Math.sin(Math.PI * Math.min(1, 0.15 + 0.85 * w) ** 0.8) ** 0.8; return v3(0.08 + 0.95 * w ** 1.5, -1.55 + h * Math.sin(w * 1.9), x * B).add(v3(-0.1 * x * x * (1 - w), 0.08 * x * x, 0)); }, true).rotateY(a), { s: 'laub', c: '#8af06a', c2: '#1a8a6a' });
        b.mond(falter(b), { s: 'glanz', c: '#8ae8ff', c2: '#ffffff' }, { r: 1.15, size: 0.28, t: 0.6, neig: 0.3 }); b.funken({ n: 30, c: '#ffe88a', c2: '#ff9a7a', art: 'steig', size: 1.2, r: 1.2 });
      },
    },
    wiesenball: {
      f: ['#b8f08a', '#3ab888', '#ffffff', '#ffe08a'], v: 3, bau: (b) => {
        b.neig = 0.25; b.tempo = 0.28; b.luft = ['#ffd8f0', 0.4]; const n = vnoise(17); b.koerper((v) => 0.84 + 0.03 * n(v.x * 2.5, v.y * 2.5, v.z * 2.5), 13);
        const C: [string, string, string, number][] = [['#ff7ab8', '#ffd0ea', '#ffe05a', 5], ['#ffffff', '#ffd8e8', '#ffc83a', 8], ['#8a8aff', '#d8d0ff', '#fff08a', 5], ['#ffd03a', '#fff2a0', '#ff8a3a', 6], ['#ff6a5a', '#ffc0a0', '#fff08a', 5], ['#6ad8ff', '#e0f8ff', '#ffe05a', 5]];
        b.orte(b.n(44, 30), () => true, 0.25).forEach((d, i) => { const q = C[(i * 5 + (i >> 2)) % 6]!, r = 0.18 + 0.12 * ((i * 7) % 5) / 4, h = 0.1 + 0.1 * ((i * 3) % 4) / 3, o = b.punkt(d), dr = b.z.next() * 6, ax = v3(d.z + 0.1, 0.2, -d.x).normalize(); for (const t of blume(b, r, h, q[0], q[1], { n: q[3], mitte: q[2] })) b.teil(b.auf(t.g, d, 1, 0.02, dr, 0.15 * Math.sin(i * 2)), { ...t.a, um: { art: 'wiege', t: 1.1, amp: 0.07, ph: i * 1.3, piv: o, ax } }); });
        b.streu(b.n(60, 26), () => [{ g: F.kegel(0.022, 0.13, 4), a: { s: 'matt', c: '#d8ff8a', c2: '#3ab86a' } }], { kipp: 0.4 });
        b.mond(falter(b), { s: 'glanz', c: '#ffb04a', c2: '#ff5a8a' }, { r: 1.42, size: 0.3, t: 0.5, neig: 0.5 }); b.mond(falter(b), { s: 'glanz', c: '#ffffff', c2: '#a8d8ff' }, { r: 1.35, size: 0.22, t: -0.6, neig: -0.3, ph: 3 });
        b.funken({ n: 26, c: '#fff6c0', c2: '#ffc0e8', art: 'glueh', size: 1.1, r: 1.25 });
      },
    },
    pusteball: {
      f: ['#ffd8a0', '#c87a5a', '#ffb08a', '#ffffff'], v: 4, bau: (b) => {
        b.neig = 0.16; b.tempo = 0.3; const samen = (l: number, s: number): G => fuege(F.zyl(0.007, 0.007, l, 3), ...Array.from({ length: b.gross ? 9 : 5 }, (_, i) => F.kegel(0.0095, 0.24 * s, 3).rotateZ(-1.02).rotateY((i / (b.gross ? 9 : 5)) * PI2).translate(0, l, 0)));
        const O = v3(0, 0.32, 0); b.teil(F.kugel(0.17, b.n(5, 2)).translate(0, 0.32, 0), { s: 'boden' });
        b.orte(b.n(150, 62), (v) => !(v.y < -0.93) && !(v.x > 0.62 && v.y > 0.25), 0.25).forEach((d, i) => { const o = d.clone().multiplyScalar(0.15).add(O), t = d.y * 0.5 + 0.5, um = { art: 'puls', t: 0.9, amp: 0.02, piv: O } as const; b.teil(F.stelle(samen(0.72, 1), o, d), { s: 'licht', c: ['#ff5a9a', '#ff8a5a', '#ffb84a', '#ffe08a'][Math.min(3, Math.floor(t * 4))]!, c2: '#ff8a9a', glow: 0.5, um }); b.teil(F.stelle(F.stab(0.018, 0.07).translate(0, 0.06, 0), o, d), { s: 'matt', c: '#b86a4a', c2: '#7a3a3a', um }); if (i % 6 === 0) b.teil(F.stelle(F.kugel(0.03, b.n(1, 0)).translate(0, 0.76, 0), o, d), { s: 'licht', c: '#ffffff', c2: '#ffd08a', um }); });
        // Stiel, Rosette und Samen, die schon unterwegs sind
        b.teil(ast([v3(0, 0.26, 0), v3(0.05, -0.4, 0.02), v3(-0.05, -1.0, 0), v3(0, -1.4, 0)], (t) => 0.045 + 0.02 * t, b.n(18, 7), b.n(8, 5)), { ...GRUEN, c: '#b8f07a' });
        for (let i = 0; i < 9; i++) { const a = i * 0.698, l = 0.62 + 0.14 * Math.sin(i * 2.4); b.teil(flaeche(4, b.n(16, 7), (u, w) => { const x = 2 * u - 1, B = 0.13 * Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * w) ** 0.9) * (0.6 + 0.4 * Math.abs(Math.sin(w * 13))); return v3(0.03 + l * w, -1.4 + 0.3 * Math.sin(w * 2.2) - 0.12 * w * w, x * B + 0.02 * x * x); }, true).rotateY(a), { s: 'laub', c: '#8af07a', c2: '#1a8a6a' }); }
        for (const [x, y, z, s] of [[0.95, 0.95, 0.2, 1.25], [1.25, 0.55, -0.15, 1.1], [0.72, 1.32, -0.2, 1.0], [1.35, 1.1, 0.1, 0.8]] as const) b.teil(F.stelle(samen(0.3, s).translate(0, -0.15, 0), v3(x, y, z), v3(0.5, 1, 0.1)), { s: 'licht', c: '#ffc85a', c2: '#ff7a9a', glow: 0.6, um: { art: 'schweb', t: 0.8, amp: 0.1, ph: x * 5, ax: v3(0.6, 1, 0) } });
        b.funken({ n: 34, c: '#fff0d0', c2: '#ffc0d0', art: 'steig', size: 1.1, r: 1.35 });
      },
    },
    kannengarten: {
      f: ['#5ae0d8', '#1a8ab8', '#ffffff', '#ff8a7a'], v: 5, bau: (b) => {
        b.neig = 0.14; b.kipp = 0.22; b.tempo = 0.26; const k = b.n(40, 16), ME = { s: 'glanz', c: '#fff0c8', c2: '#ffb06a' } as const;
        b.teil(F.dreh(glatt([[0, -0.86], [0.66, -0.84], [0.74, -0.72], [0.7, -0.3], [0.66, 0.2], [0.6, 0.44]], b.n(18, 8)), k), { s: 'boden' }); for (const [r, y, d] of [[0.62, 0.45, 0.05], [0.75, -0.76, 0.045]] as const) b.teil(F.reif(r, d, k).translate(0, y, 0), ME); b.teil(F.zyl(0.6, 0.6, 0.02, k).translate(0, 0.36, 0), { s: 'fels', c: '#8a5a48', c2: '#4a2a38' });
        // Tülle mit Brause, zwei Henkel
        b.teil(ast([v3(0.58, -0.5, 0), v3(0.95, -0.3, 0), v3(1.16, 0.15, 0), v3(1.4, 0.44, 0)], (t) => 0.17 - 0.08 * t, b.n(14, 6), b.n(12, 6)), { s: 'glanz', c: '#5ae0d8', c2: '#c8fff8' }); b.teil(F.stelle(F.dreh(glatt([[0.09, -0.05], [0.12, 0.05], [0.24, 0.16], [0.25, 0.2], [0, 0.24]], b.n(10, 5)), b.n(18, 8)), v3(1.4, 0.43, 0), v3(1, 0.95, 0)), ME);
        b.teil(ast([v3(-0.6, 0.3, 0), v3(-1.0, 0.42, 0), v3(-1.2, 0.05, 0), v3(-1.0, -0.42, 0), v3(-0.66, -0.52, 0)], 0.065, b.n(22, 9), b.n(9, 5)), ME); b.teil(ast([v3(0, 0.42, -0.58), v3(0, 0.95, -0.62), v3(0, 1.3, -0.25), v3(0, 1.3, 0.25), v3(0, 0.95, 0.62), v3(0, 0.42, 0.58)], 0.052, b.n(28, 11), b.n(9, 5)), ME);
        // Blumen quellen heraus
        const C: [string, string, number][] = [['#ff6aa8', '#ffc8e4', 5], ['#ffd84a', '#fff0a0', 7], ['#b08aff', '#e8d8ff', 5], ['#ffffff', '#ffd8e8', 8], ['#ff8a5a', '#ffd0a0', 6]];
        for (let i = 0; i < 17; i++) { const a = i * 2.39996, q = 0.56 * Math.sqrt((i + 0.3) / 17), c = C[i % 5]!, h = 0.34 + 0.3 * (1 - q) + 0.1 * Math.sin(i * 3), d = v3(Math.cos(a) * q * 1.5, 1, Math.sin(a) * q * 1.5), o = v3(Math.cos(a) * q, 0.32, Math.sin(a) * q); for (const t of blume(b, 0.2 + 0.05 * Math.sin(i * 2.2), h, c[0], c[1], { n: c[2] })) b.teil(F.stelle(t.g, o, d), { ...t.a, um: { art: 'wiege', t: 1.2, amp: 0.05, ph: i * 1.1, piv: o, ax: v3(Math.sin(a), 0, Math.cos(a)) } }); }
        for (let i = 0; i < 14; i++) { const a = i * 0.449 + 0.1; b.teil(blatt(3, b.n(6, 3), 0, 0.42, 0.13, 0.2, -0.28, 0.6, 0.04).rotateY(-a).translate(Math.cos(a) * 0.46, 0.44, Math.sin(a) * 0.46), { s: 'laub', c: '#a8f06a', c2: '#1a9a5a' }); }
        // Regen aus der Brause
        for (let i = 0; i < 12; i++) { const t = (i % 4) / 3, s = Math.floor(i / 4) - 1, x = 1.6 + 0.14 * t - 0.02, y = 0.66 - 0.8 * t * t + 0.1 * t; b.teil(F.kugel(0.042, b.gross ? 2 : 0).scale(1, 1.35, 1).translate(x, y - 0.05 * Math.abs(s), s * (0.08 + 0.07 * t)), { s: 'wasser', c: '#c8f8ff', c2: '#2aa8f0', um: { art: 'schweb', t: 2.2, amp: 0.06, ph: i * 1.6 } }); }
        b.teil(krone(b.n(7, 3), 8).scale(0.86, 0.14, 0.86).translate(0, -0.92, 0), { s: 'laub', c: '#8af07a', c2: '#1a8a6a' }); b.funken({ n: 20, c: '#c8f8ff', c2: '#ffd0e8', art: 'glueh', size: 1.2, r: 1.25 });
      },
    },
    teichkrone: {
      f: ['#3ac8d8', '#0a4a8a', '#8affe8', '#ffffff'], v: 6, bau: (b) => {
        b.neig = 0.1; b.kipp = 0.52; b.tempo = 0.2;
        b.teil(flaeche(b.n(52, 20), b.n(18, 8), (u, w) => { const a = u * PI2; return w < 0.6 ? rund(a, 1.32 * Math.sin((w / 0.6) * 1.571) ** 0.7, -0.68 + 0.36 * (w / 0.6) ** 2) : rund(a, 1.32 * (1 - (w - 0.6) / 0.4), -0.32 + 0.05 * Math.sin(((w - 0.6) / 0.4) * 1.571)); }), { s: 'boden' });
        // Seerosenblätter mit Kerbe
        for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3 + 0.12 * Math.sin(i * 4), r = 0.34 + 0.09 * Math.sin(i * 2.6), o = rund(a, 1.04 + 0.1 * Math.sin(i * 3.1), -0.235); b.teil(flaeche(b.n(26, 11), b.n(5, 2), (u, w) => { const g = 0.28 + u * (PI2 - 0.56) + a * -1; return v3(Math.cos(g) * r * w, 0.05 * w ** 4, Math.sin(g) * r * w); }, true).translate(o.x, o.y, o.z), { s: 'laub', c: '#8af07a', c2: '#128a6a', um: { art: 'schweb', t: 1.1, amp: 0.018, ph: i } }); if (i % 2) for (const t of blume(b, 0.14, 0.02, '#fff0a0', '#ffd0a0', { stiel: false, n: 7, hub: 0.6 })) b.teil(t.g.translate(o.x, o.y + 0.02, o.z), t.a); }
        // Lotus: vier Kränze spitzer Blätter
        for (const [n, l, br, hub, bieg, y, c, c2] of [[11, 0.86, 0.2, 0.36, 0.02, -0.24, '#ff4aa0', '#ffc8e4'], [9, 0.72, 0.19, 0.62, 0.1, -0.22, '#ff6ab8', '#ffd0e8'], [8, 0.5, 0.17, 0.68, 0.1, -0.2, '#ff8acc', '#ffd8ec'], [6, 0.3, 0.13, 0.46, 0.05, -0.2, '#ffb0dc', '#fff0b8']] as const) for (let i = 0; i < n; i++) b.teil(blatt(b.n(6, 3), b.n(10, 4), 0.06, l, br, hub, bieg, 0.95, 0.09).rotateY((i / n) * PI2 + n * 0.7).translate(0, y, 0), { s: 'boden2', c, c2, um: { art: 'puls', t: 0.9, amp: 0.025, piv: v3(0, -0.24, 0) } });
        b.teil(F.dreh(glatt([[0.06, -0.2], [0.14, 0.1], [0.17, 0.24], [0, 0.27]], b.n(8, 4)), b.n(14, 7)), { s: 'licht', c: '#ffe04a', c2: '#ff9a2a' }); for (let i = 0; i < 14; i++) { const a = i * 0.449; b.teil(ast([rund(a, 0.1, 0.0), rund(a, 0.22, 0.25), rund(a, 0.25, 0.42)], 0.014, 4, 4), { s: 'licht', c: '#ffd84a', c2: '#ff9a3a' }); }
        // zwei Kois ziehen ihre Kreise
        for (const [ph, r, c, c2, t] of [[0, 0.78, '#ff6a2a', '#fff0d8', 0.32], [2.9, 1.2, '#ffffff', '#ff6a4a', -0.24]] as const) { const um = { art: 'dreh', t, ph } as const, s = Math.sign(t), k = (g: G): G => g.scale(1, 1, -s).translate(r, -0.22, 0); b.teil(k(fuege(ast([v3(0.03, 0, -0.2), v3(0, 0, 0), v3(0.02, 0, 0.17)], (x) => 0.075 * Math.sin(Math.PI * (0.06 + 0.86 * x)) ** 0.7, b.n(10, 5), 7), ...[-0.35, 0.35].map((q) => hin(F.blatt(0.35, 0, 2).scale(0.16, 0.16, 0.16), 0.03, 0.01, -0.18, -1.57, q)))), { s: 'glanz', c, c2, um }); }
        b.funken({ n: 34, c: '#ffd0f0', c2: '#8affe8', art: 'steig', size: 1.2, r: 1.2 });
      },
    },
    brummpelz: {
      f: ['#ffd83a', '#4a2a6a', '#ffffff', '#ff9ac8'], v: 7, bau: (b) => {
        b.neig = 0.1; b.kipp = 0.2; b.tempo = 0.28; const R = (v: V): number => 0.84 / Math.sqrt(v.x * v.x * 1.15 + v.y * v.y * 1.25 + v.z * v.z * 0.68); b.rad = R; const n = vnoise(27);
        b.teil(F.knolle(b.n(18, 7), (v) => R(v) * (1 + 0.02 * n(v.x * 9, v.y * 9, v.z * 9))), { s: 'boden' });
        // Gesicht
        b.teil(F.kugel(0.5, b.n(8, 3)).scale(1, 0.94, 0.8).translate(0, -0.06, 0.92), { s: 'laub', c: '#6a4a9a', c2: '#3a1f5a' }); for (const x of [-1, 1]) {
          b.teil(F.kugel(0.17, b.n(5, 2)).scale(0.8, 1.1, 0.6).translate(x * 0.24, 0.02, 1.23), { s: 'glanz', c: '#fffdf8', c2: '#d8c8ff' }); b.teil(F.kugel(0.1, b.n(4, 2)).scale(0.8, 1.1, 0.6).translate(x * 0.22, 0.02, 1.302), { s: 'glanz', c: '#241438', c2: '#6a4ac0' }); b.teil(F.kugel(0.03, 1).translate(x * 0.2 - 0.02, 0.07, 1.36), { s: 'licht', c: '#ffffff' }); b.teil(F.kugel(0.075, b.n(3, 1)).scale(1, 0.6, 0.4).translate(x * 0.33, -0.2, 1.2), { s: 'matt', c: '#ff8ac0', c2: '#ff7ab0', glow: 0.2 });
          b.teil(ast([v3(x * 0.14, 0.34, 1.05), v3(x * 0.24, 0.62, 1.2), v3(x * 0.4, 0.68, 1.36)], 0.028, b.n(8, 4), 6), { s: 'matt', c: '#4a2a6a', c2: '#2a1438' }); b.teil(F.kugel(0.075, b.n(3, 1)).translate(x * 0.42, 0.67, 1.38), { s: 'licht', c: '#ffe04a', c2: '#ff9a2a' });
          // Flügel schwirren gemütlich
          const um = (p: V, ph: number): Anstrich['um'] => ({ art: 'wiege', t: 3.4, amp: 0.22 * x, ph, piv: p, ax: v3(0.25, 0, 1) }); for (const [l, br, ry, z, ph] of [[1.12, 0.36, 0.25, 0.25, 0], [0.8, 0.28, 0.75, -0.12, 0.7]] as const) { const p = v3(x * 0.3, 0.62, z), fl = blatt(b.n(8, 3), b.n(12, 5), 0, l, br, 0.52, 0.1, 0.0, 0.03).rotateY(x > 0 ? ry : Math.PI - ry).translate(p.x, p.y, p.z); b.teil(fl, { s: 'kristall', c: '#c8f0ff', c2: '#7ab0ff', um: um(p, ph) }); }
          // Beine mit Pollenhöschen
          for (const [z, d] of [[0.45, 0], [0.05, 1], [-0.35, 2]] as const) { b.teil(ast([v3(x * 0.4, -0.55, z), v3(x * 0.56, -0.8, z + 0.05), v3(x * 0.46, -1.0, z + 0.1)], 0.05, b.n(7, 3), 6), { s: 'matt', c: '#4a2a6a', c2: '#2a1438' }); if (d === 2) b.teil(krone(b.n(4, 2), 9 + x).scale(0.16, 0.18, 0.16).translate(x * 0.56, -0.82, z + 0.05), { s: 'laub', c: '#ffc83a', c2: '#f07a2a', glow: 0.2 }); }
        }
        b.teil(ast([v3(-0.09, -0.24, 1.31), v3(0, -0.29, 1.31), v3(0.09, -0.24, 1.31)], 0.018, 6, 5), { s: 'matt', c: '#ff9ac0', c2: '#ff9ac0' }); b.teil(F.kegel(0.07, 0.2, b.n(8, 5)).rotateX(-1.7).translate(0, -0.02, -0.98), { s: 'glanz', c: '#6a4a9a', c2: '#c8a8ff' });
        // Garten im Pelz
        const C: [string, string][] = [['#ff7ab8', '#ffd8ec'], ['#ffffff', '#ffe0f0'], ['#8ad8ff', '#e8fbff'], ['#ff8a5a', '#ffe0b0'], ['#b89aff', '#f0e8ff']]; b.orte(b.n(64, 50), (v) => v.y > 0.3 && v.z < 0.55 && v.z > -0.85 && Math.abs(v.x) > 0.02, 0.35).forEach((d, i) => { const c = C[i % 5]!; for (const t of blume(b, 0.13 + 0.05 * Math.sin(i * 2.3), 0.12, c[0], c[1], {})) b.teil(b.auf(t.g, d, 1, 0.03, i), t.a); b.teil(b.auf(F.blatt(0.35, 0.4, 2).scale(0.16, 0.16, 0.16), d, 1, 0.01, i * 2.1, 0.9), { s: 'laub', c: '#a8f06a', c2: '#2a9a5a' }); });
        b.funken({ n: 34, c: '#ffe05a', c2: '#ffb0d8', art: 'fall', size: 1.2, r: 1.2 });
      },
    },
    dornrose: {
      f: ['#8af07a', '#1a7a5a', '#ff5a8a', '#ffffff'], v: 8, bau: (b) => {
        b.neig = 0.16; b.kipp = 0.4; b.tempo = 0.24; const N = 21;
        // Blätter in Spirale: innen eine hohe Knospe, außen weit und umgeschlagen, jeder Rand heller
        for (let i = 0; i < N; i++) {
          const t = i / (N - 1), a0 = i * 2.39996, R = 0.09 + 0.78 * t ** 0.95, H = 0.78 - 0.72 * t ** 1.5, sp = 1.5 - 0.65 * t, roll = 0.34 * t ** 1.1, u0 = -0.6 + 0.08 * t;
          const f = (u: number, w: number): V => { const x = 2 * u - 1, z = Math.max(0, w - 0.55) / 0.45, br = Math.sin(Math.min(1, w * 1.5 + 0.25) * 1.571), rr = R * Math.sin(Math.min(1, w * 1.7) * 1.571) ** 0.7 * (1 - 0.3 * (1 - t) * w * w) + roll * z * z + 0.045 * x; return rund(a0 + x * sp * br * (1 - 0.12 * z), rr, u0 + (H - u0) * w ** 0.85 - roll * 1.1 * z ** 3 - (0.1 + 0.12 * t) * x * x * w); };
          const um = { art: 'puls', t: 0.8, amp: 0.018, piv: v3(0, -0.5, 0) } as const; b.teil(flaeche(b.n(10, 4), b.n(11, 5), f, true), { s: 'boden2', c: ['#ff4a7a', '#ff6a9a', '#ff3a70'][i % 3]!, c2: '#e01a5a', um }); b.teil(ast(Array.from({ length: 9 }, (_, j) => f(j / 8, 1)), (q) => 0.006 + 0.02 * Math.sin(Math.PI * q), b.n(14, 6), b.gross ? 5 : 3), { s: 'matt', c: '#ffc0d4', c2: '#ff8ab0', um });
        }
        b.teil(F.kugel(0.075, b.n(3, 1)).translate(0, 0.8, 0), { s: 'licht', c: '#ffc04a', c2: '#ff6a4a', um: { art: 'puls', t: 1.6, amp: 0.25, piv: v3(0, 0.8, 0) } });
        for (let i = 0; i < 7; i++) b.teil(blatt(4, b.n(9, 4), 0.05, 0.98, 0.17, 0.12, -0.42, 0.9, 0.05).rotateY(i * 0.898).translate(0, -0.52, 0), { s: 'laub', c: '#8af07a', c2: '#127a5a' });
        // Dornenranke als Ring
        const q = (a: number): V => rund(a, 1.42 + 0.07 * Math.sin(a * 5), 0.24 * Math.sin(a * 2) - 0.12 + 0.05 * Math.cos(a * 7)), um = { art: 'dreh', t: -0.18 } as const; b.teil(ast(Array.from({ length: 28 }, (_, i) => q((i / 28) * PI2)), (t) => 0.05 + 0.012 * Math.sin(t * 44), b.n(100, 36), b.n(8, 5), true), { s: 'boden', um });
        for (let i = 0; i < 22; i++) { const a = i * 0.2856, o = q(a), d = v3(Math.cos(a) * (i % 2 ? 1 : -0.4), Math.sin(i * 2.2), Math.sin(a) * (i % 2 ? 1 : -0.4)); b.teil(F.stelle(F.kegel(0.036, 0.15, 5), o, d), { s: 'glanz', c: '#ffb0a0', c2: '#c84a6a', um }); if (i % 2 === 0) b.teil(F.stelle(F.blatt(0.42, 0.25, b.n(4, 2)).scale(0.27, 0.27, 0.27), q(a + 0.1), v3(Math.cos(a) * 0.6 + 0.4 * Math.sin(a), 0.5 * Math.cos(i * 1.7), Math.sin(a) * 0.6 - 0.4 * Math.cos(a))), { s: 'laub', c: '#a8ff7a', c2: '#1a8a5a', um }); }
        for (let i = 0; i < 5; i++) { const o = q(i * 1.257 + 0.5); for (const t of [F.dreh(glatt([[0, -0.1], [0.09, -0.05], [0.1, 0.04], [0.04, 0.13], [0, 0.14]], b.n(8, 4)), b.n(12, 6))]) b.teil(t.translate(o.x, o.y + 0.11, o.z), { s: 'glanz', c: '#ff4a8a', c2: '#ffc0d8', um }); }
        b.funken({ n: 34, c: '#ffb0c8', c2: '#ffe08a', art: 'fall', size: 1.3, r: 1.3 });
      },
    },
    laeutwerk: {
      f: ['#4ae0a0', '#145a88', '#ffe88a', '#8af0ff'], v: 9, bau: (b) => {
        b.neig = 0.08; b.kipp = -0.06; b.tempo = 0.26; const n = vnoise(37), C: [string, string][] = [['#5a7aff', '#d8e8ff'], ['#a86aff', '#f0d8ff'], ['#3ac0f8', '#d8fcff']];
        b.teil(F.knolle(b.n(12, 5), (v) => 0.56 * (1 + 0.08 * n(v.x * 3, v.y * 3, v.z * 3))).scale(1.1, 0.72, 1.1).translate(0, -1.22, 0), { s: 'boden' });
        // fünf Bögen, an jedem hängen Glocken, nach außen kleiner
        for (let k = 0; k < 5; k++) {
          const a = k * 1.257 + 0.2, h = 1.42 + 0.14 * Math.sin(k * 2.6), P = [v3(0.08, -0.95, 0), v3(0.12, -0.1, 0), v3(0.3, h * 0.6, 0), v3(0.72, h * 0.78, 0), v3(1.18, h * 0.5, 0), v3(1.42, h * 0.12, 0)].map((p) => p.applyAxisAngle(v3(0, 1, 0), a)); b.teil(ast(P, (t) => 0.052 - 0.034 * t, b.n(26, 10), b.n(7, 4)), { ...GRUEN, c: '#8affb0', c2: '#1a9a8a' });
          for (let i = 0; i < 5; i++) { const t = 0.42 + i * 0.138, x = 0.24 + (1.42 - 0.24) * (i / 4) ** 0.95, y = [0.8, 0.8, 0.66, 0.44, 0.12][i]! * h, o = v3(x, y - 0.02, 0).applyAxisAngle(v3(0, 1, 0), a), s = 0.3 - 0.038 * i, c = C[(k + i) % 3]!, um = { art: 'wiege', t: 1.3, amp: 0.16, ph: i * 0.8 + k * 1.3, piv: o, ax: v3(Math.sin(a), 0, Math.cos(a)) } as const; void t;
            b.teil(F.zyl(0.011, 0.011, 0.14, 4).translate(o.x, o.y - 0.12, o.z), { ...GRUEN, um });
            const gl = (d: number, au: boolean): G => flaeche(b.n(20, 9), b.n(7, 3), (u, w) => { const q = au ? w : 1 - w, r = s * (0.06 + 0.62 * Math.sin(Math.min(1, (1 - q) * 1.5) * 1.571) ** 0.8 + 0.36 * (1 - q) ** 7 * (1 + 0.3 * Math.cos(u * PI2 * 6))) - d; return rund(u * PI2, r, -s * 1.35 * (1 - q)); });
            b.teil(gl(0, true).translate(o.x, o.y - 0.1, o.z), { s: 'glanz', c: c[0], c2: c[1], glow: 0.12, um }); b.teil(gl(0.012, false).translate(o.x, o.y - 0.1, o.z), { s: 'licht', c: '#ffd86a', c2: '#ff9a4a', glow: 0.5, um }); b.teil(F.kugel(s * 0.2, b.n(2, 0)).translate(o.x, o.y - 0.1 - s * 1.42, o.z), { s: 'licht', c: '#fff6b0', c2: '#ffb03a', glow: 0.9, um }); }
        }
        for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.1, h = 0.8 + 0.3 * Math.sin(i * 2.7); b.teil(flaeche(4, b.n(12, 5), (u, w) => { const x = 2 * u - 1, B = 0.15 * Math.sin(Math.PI * Math.min(1, 0.14 + 0.86 * w) ** 0.85) ** 0.8; return v3(0.12 + 0.55 * w ** 1.7, -1.0 + h * Math.sin(w * 1.75), x * B).add(v3(-0.09 * x * x, 0, 0)); }, true).rotateY(a), { s: 'laub', c: '#4af0a8', c2: '#0f6a78' }); }
        for (let i = 0; i < 6; i++) { const a = i * 1.05; b.teil(ast([rund(a, 0.36, -1.45), rund(a + 0.2, 0.34, -1.62), rund(a, 0.2, -1.8)], (t) => 0.055 * (1 - t) + 0.008, 5, 4), { s: 'matt', c: '#6ac8b0', c2: '#1a4a78' }); }
        b.funken({ n: 52, c: '#ffe88a', c2: '#a8d8ff', art: 'glueh', size: 1.4, r: 1.2 });
      },
    },
    bluetenwirbel: {
      f: ['#ffe88a', '#ff9a4a', '#ff7ac8', '#ffffff'], v: 10, bau: (b) => {
        b.neig = 0.24; b.kipp = 0.62; b.tempo = 0.34;
        // vier Arme aus Blütenblättern, von Gold über Rosa zu Nachtblau
        const C: [string, string][] = [['#fff08a', '#ffb03a'], ['#ffc88a', '#ff7a6a'], ['#ff9ac0', '#ff4a9a'], ['#ff6ad8', '#c83ae0'], ['#b06aff', '#6a3ae8'], ['#6a8aff', '#3a4ad8'], ['#5ad0ff', '#2a7ae0']], N = b.n(460, 170), arm = 4;
        for (let i = 0; i < N; i++) { const t = (Math.floor(i / arm) + 0.5) / (N / arm), st = b.z.range(-1, 1) * (0.1 + 0.22 * t), a = (i % arm) * (PI2 / arm) + t * 4.4 + st * 1.1, r = 0.3 + 1.28 * t ** 0.9 + st * 0.25, y = 0.3 * (1 - t) ** 2 + 0.16 * Math.sin(t * 6 + (i % arm) * 1.57) + b.z.range(-0.06, 0.06), c = C[Math.min(6, Math.floor(t * 6.4 + b.z.range(0, 0.9)))]!, l = (0.3 - 0.1 * t) * b.z.range(0.8, 1.25); b.teil(hin(F.blatt(0.42, 0.45, b.gross ? 2 : 1).scale(l, l, l), Math.cos(a) * r, y, Math.sin(a) * r, 1.0 + b.z.range(-0.5, 0.5), -a - 0.9 + b.z.range(-0.5, 0.5)), { s: 'glanz', c: c[0], c2: c[1], glow: 0.18 }); }
        // Herz: strahlende Blüte, darin ein Stern
        for (const [n, l, br, hub, y, c, c2] of [[13, 0.5, 0.12, 0.1, 0.14, '#ff6ab0', '#fff0a0'], [10, 0.4, 0.12, 0.26, 0.17, '#ffa06a', '#fff6b0'], [7, 0.27, 0.1, 0.36, 0.2, '#ffd86a', '#ffffff']] as const) for (let i = 0; i < n; i++) b.teil(blatt(4, b.n(7, 3), 0.05, l, br, hub, 0, 0.7, 0.05).rotateY((i / n) * PI2 + n).translate(0, y, 0), { s: 'boden2', c, c2, glow: 0.3 });
        b.teil(F.kugel(0.17, b.n(6, 3)).translate(0, 0.42, 0), { s: 'boden', um: { art: 'puls', t: 1.6, amp: 0.12, piv: v3(0, 0.42, 0) } });
        // seidene Bänder tragen die Arme, dazu eine leuchtende Scheibe in der Mitte
        for (let k = 0; k < arm; k++) b.teil(flaeche(b.n(6, 3), b.n(60, 22), (u, w) => { const t = w * 1.04, x = 2 * u - 1, a = k * (PI2 / arm) + t * 4.4, r = 0.12 + 1.46 * t ** 0.9, B = 0.27 * Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * w)) ** 0.7 + 0.004; return rund(a + (x * B * 0.35) / (r + 0.2), r + x * B, 0.3 * (1 - t) ** 2 + 0.16 * Math.sin(t * 6 + k * 1.57) - 0.09 + 0.05 * x * x); }, true), { s: 'boden' });
        // Knospensterne in den Armen
        for (let i = 0; i < 16; i++) { const t = 0.25 + (i / 16) * 0.75, a = (i % arm) * (PI2 / arm) + t * 4.4, r = 0.3 + 1.28 * t ** 0.9, c = C[(i * 2) % 7]!; for (const q of blume(b, 0.12, 0, '#ffffff', c[0], { stiel: false, hub: 0.5 })) b.teil(q.g.translate(Math.cos(a) * r, 0.16 * Math.sin(t * 6 + (i % arm) * 1.57) + 0.12 + 0.3 * (1 - t) ** 2, Math.sin(a) * r), { ...q.a, glow: 0.35 }); }
        b.funken({ n: 90, c: '#ffd0f0', c2: '#a8c8ff', art: 'kreis', size: 1.2, r: 1.15 });
      },
    },
    schnapper: {
      f: ['#ff6a9a', '#c81a5a', '#ffb05a', '#8a0a4a'], v: 11, bau: (b) => {
        b.neig = 0.08; b.kipp = 0.06; b.tempo = 0.2;
        const maul = (O: V, S: number, dreh: number, ph: number, fein: number): void => {
          const stell = (g: G): G => g.scale(S, S, S).rotateY(dreh).translate(O.x, O.y, O.z), ax = v3(Math.cos(dreh), 0, -Math.sin(dreh));
          for (const o of [1, -1]) {
            const kipp = o > 0 ? 0.72 : 1.72, form = (x: number, y: number, d: number): V => v3(x, y, -o * (0.4 * Math.sin(Math.min(1, y * 0.98) * 2.75) * (1 - 0.45 * x * x) + d)), um = { art: 'wiege', t: 1.5, amp: 0.13 * o, ph, piv: O, ax } as const;
            const lap = (d: number, innen: boolean): G => flaeche(b.n(28 * fein, 10), b.n(12 * fein, 5), (u, w) => { const a = Math.PI * ((innen ? u : 1 - u) * o + (o < 0 ? 1 : 0)); return form(Math.cos(a) * w * 0.98, Math.abs(Math.sin(a)) * w * 1.08, d * Math.sqrt(Math.max(0, 1 - w * w))); });
            b.teil(stell(lap(0, true).rotateX(kipp)), { s: 'boden', um }); b.teil(stell(lap(0.09, false).rotateX(kipp)), { s: 'laub', c: '#8af06a', c2: '#128a5a', um });
            // Zähne am Rand, greifen nach innen
            const Z = Math.round(13 * (fein < 1 ? 0.7 : 1)); for (let i = 0; i < Z; i++) { const a = Math.PI * (0.06 + (0.88 * i) / (Z - 1)), p = form(Math.cos(a) * 0.98, Math.sin(a) * 1.08, 0), q = p.clone().add(v3(Math.cos(a) * 0.17, Math.sin(a) * 0.2, o * 0.09)), e = q.clone().add(v3(Math.cos(a) * 0.02, Math.sin(a) * 0.05, o * 0.24)); b.teil(stell(ast([p, q, e], (t) => 0.052 * (1 - t) + 0.004, b.n(6, 3), b.gross ? 6 : 3).rotateX(kipp)), { s: 'glanz', c: '#f4ffc0', c2: '#8ae06a', um }); }
            const rand = Array.from({ length: 15 }, (_, i) => { const a = (Math.PI * i) / 14; return form(Math.cos(a) * 0.98, Math.sin(a) * 1.08, 0.02); }); b.teil(stell(ast(rand, 0.045, b.n(36 * fein, 12), b.gross ? 7 : 4).rotateX(kipp)), { s: 'matt', c: '#c0ff7a', c2: '#4ac86a', um });
          }
        };
        const O = v3(0, 0.12, -0.42); maul(O, 1, 0, 0, 1); b.teil(ast(Array.from({ length: 7 }, (_, i) => v3(-0.96 + i * 0.32, 0.12, -0.47 - 0.12 * Math.sin((i * Math.PI) / 6))), (t) => 0.04 + 0.09 * Math.sin(Math.PI * t) ** 0.6, b.n(16, 7), b.n(10, 6)), { s: 'laub', c: '#8af06a', c2: '#128a5a' });
        // der kleine Planet, der sich verlaufen hat
        const M = v3(0, 0.3, 0.42), um = { art: 'schweb', t: 1.9, amp: 0.05 } as const; b.teil(F.kugel(0.21, b.n(7, 3)).translate(M.x, M.y, M.z), { s: 'wasser', c: '#8ae8ff', c2: '#3a6af0', um }); b.teil(F.reif(0.33, 0.028, b.n(34, 14)).scale(1, 0.4, 1).rotateZ(0.35).rotateX(0.3).translate(M.x, M.y, M.z), { s: 'licht', c: '#ffd86a', c2: '#ff9a4a', um }); for (const x of [-1, 1]) { b.teil(F.kugel(0.05, b.n(3, 1)).translate(M.x + x * 0.075, M.y + 0.05, M.z + 0.185), { s: 'glanz', c: '#ffffff', c2: '#ffffff', um }); b.teil(F.kugel(0.024, 1).translate(M.x + x * 0.075, M.y + 0.05, M.z + 0.228), { s: 'glanz', c: '#241438', c2: '#241438', um }); } b.teil(F.kugel(0.032, b.n(2, 1)).scale(1, 1.3, 0.5).translate(M.x, M.y - 0.06, M.z + 0.205), { s: 'matt', c: '#2a1a5a', c2: '#2a1a5a', um });
        // Speichel, Hals, kleine Geschwister, Blattrosette
        for (const [x, y, z, r] of [[-0.3, -0.3, 0.62, 0.05], [0.42, -0.26, 0.52, 0.04], [-0.32, -0.45, 0.63, 0.032]] as const) b.teil(F.kugel(r, b.n(2, 0)).scale(1, 1.6, 1).translate(x, y, z), { s: 'wasser', c: '#e8ffd0', c2: '#5ae0a0', um: { art: 'schweb', t: 1.2, amp: 0.05, ph: x * 9 } });
        const hals = { ...GRUEN, c: '#9af07a', c2: '#1a8a5a' }; b.teil(ast([v3(0, 0.05, -0.5), v3(0, -0.25, -0.72), v3(0, -0.75, -0.45), v3(0, -1.2, -0.05), v3(0, -1.45, 0)], (t) => 0.15 - 0.03 * Math.sin(t * 3), b.n(22, 9), b.n(12, 6)), hals);
        for (const [a, r, h, s] of [[2.3, 0.95, -0.55, 0.38], [0.35, 1.0, -0.7, 0.34], [3.9, 0.85, -0.8, 0.28]] as const) { const o = rund(a, r, h); b.teil(ast([v3(0, -1.35, 0), rund(a, r * 0.6, -1.15), rund(a, r * 1.05, h - 0.3), rund(a, r * 0.98, h)], 0.045, b.n(14, 6), b.n(7, 4)), hals); maul(o, s, 1.571 - a, a * 2, 0.55); }
        for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2, l = 0.95 + 0.12 * Math.sin(i * 2.5); b.teil(blatt(4, b.n(11, 5), 0.05, l, 0.2, 0.34, -0.36, 0.45, 0.08).rotateY(a).translate(0, -1.42, 0), { s: 'laub', c: i % 2 ? '#a8f07a' : '#6ae07a', c2: '#127a5a' }); }
        b.teil(krone(b.n(6, 3), 19).scale(0.45, 0.2, 0.45).translate(0, -1.45, 0), { s: 'laub', c: '#6ae07a', c2: '#127a5a' });
        b.funken({ n: 30, c: '#ffe08a', c2: '#ff9ac0', art: 'glueh', size: 1.3, r: 1.2 });
      },
    },
  },
});
