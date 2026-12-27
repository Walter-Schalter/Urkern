import { doppelt, F, familie, fuege, v3, vnoise, type Anstrich, type Bau, type G, type Stoff, type Um } from './kit';

/* Kleine Helfer, auch für Ozean, Sturm, Wolken und Kristall */
type V = ReturnType<typeof v3>;
export type Teil = [G, Anstrich];
export const an = (s: Stoff, c: string, c2?: string, x: Anstrich = {}): Anstrich => ({ s, c, c2, ...x });
/** alle Teile einbauen, vorher gemeinsam verändern; um = gemeinsame Bewegung */
export const baue = (b: Bau, t: Teil[], f: (g: G) => G = (g) => g, um?: Um): void => { for (const [g, a] of t) b.teil(f(g), um ? { ...a, um } : a); };
/** Schlauch mit wechselnder Dicke, r(0..1) */
export function wurm(p: V[], r: (t: number) => number, n: number, k = 8, flach = 1): G {
  const c = F.rohr(p, 1, n, k).attributes.position!, m = F.rohr(p, 0.0001, n, k).attributes.position!, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const o = i * (k + 1) + j, q = Math.max(0.0005, r(i / n)); pos.push(m.getX(o) + (c.getX(o) - m.getX(o)) * q, m.getY(o) + (c.getY(o) - m.getY(o)) * q * flach, m.getZ(o) + (c.getZ(o) - m.getZ(o)) * q); if (i < n && j < k) idx.push(o, o + k + 1, o + 1, o + k + 1, o + k + 2, o + 1); }
  for (const [i, s] of [[0, 1], [n, -1]] as const) { const o = i * (k + 1), z = pos.length / 3; pos.push(m.getX(o), m.getY(o), m.getZ(o)); for (let j = 0; j < k; j++) if (s > 0) idx.push(z, o + j, o + j + 1); else idx.push(z, o + j + 1, o + j); }
  return F.netz(pos, idx);
}
/** Insel, Scholle, Fels: Ringe [Radius, Höhe] von oben nach unten, wild = wie unregelmäßig */
export function insel(prof: [number, number][], n: number, seed: number, wild = 0.15, kantig = false): G {
  const r = vnoise(seed), pos: number[] = [], idx: number[] = [], m = prof.length;
  prof.forEach(([q, y], j) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), w = 1 + wild * (r(c * 1.6 + 5, y * 1.8, s * 1.6) + 0.6 * r(c * 4, y * 5, s * 4 + 9)); pos.push(c * q * w, y + (j && j < m - 1 ? wild * 0.12 * r(c * 3, j, s * 3) : 0), s * q * w); if (j < m - 1) { const o = j * n + i, u = j * n + ((i + 1) % n); idx.push(o, u, o + n, u, u + n, o + n); } } });
  const g = F.netz(pos, idx); if (kantig) g.computeVertexNormals(); return g;
}
/** Haufen aus Kugeln [x, y, z, r] mit einer einzigen Haut, der Ursprung muss drin liegen */
export const haufen = (k: [number, number, number, number][], d: number): G => F.knolle(d, (v) => { let m = 0.05; for (const [x, y, z, r] of k) { const s = v.x * x + v.y * y + v.z * z, q = r * r - x * x - y * y - z * z + s * s; if (q > 0) m = Math.max(m, s + Math.sqrt(q)); } return m; });
/** stehendes Band über einer Linie, h(t) = Höhe */
export function vorhang(p: V[], h: (t: number) => number, n: number, neige = 0): G { const c = F.rohr(p, 0.0001, n, 3).attributes.position!, pos: number[] = [], idx: number[] = [], m = 4; for (let i = 0; i <= n; i++) { const o = i * 4, x = c.getX(o), y = c.getY(o), z = c.getZ(o), q = h(i / n); for (let j = 0; j <= m; j++) pos.push(x * (1 + (neige * j) / m), y + (q * j) / m, z * (1 + (neige * j) / m)); if (i < n) for (let j = 0; j < m; j++) { const e = i * (m + 1) + j; idx.push(e, e + 1, e + m + 1, e + 1, e + m + 2, e + m + 1); } } return doppelt(F.netz(pos, idx)); }
/** Einbauen mit Maßstab m um den Ursprung, Drehpunkte wandern mit */
export const mass = (b: Bau, m: number) => (g: G, a: Anstrich): void => { b.teil(g.scale(m, m, m), a.um?.piv ? { ...a, um: { ...a.um, piv: a.um.piv.clone().multiplyScalar(m) } } : a); };
export const oval = (x: number, y: number, z: number, d = 3): G => F.kugel(1, d).scale(x, y, z);
/** kleine Tanne aus n Stockwerken, Höhe etwa 1 */
export const tanne = (k = 8, n = 3): G => fuege(...Array.from({ length: n }, (_, i) => F.kegel(0.34 - 0.08 * i, 0.46, k).translate(0, 0.16 + i * 0.24, 0)));

/** Pinguin, Höhe 1, schaut nach +z */
const pingu = (b: Bau, d: number, schal: string): Teil[] => {
  const o: Teil[] = [[F.dreh([[0, 1], [0.1, 0.985], [0.19, 0.92], [0.235, 0.81], [0.25, 0.68], [0.33, 0.52], [0.385, 0.3], [0.34, 0.1], [0.2, 0.02], [0, 0]].reverse() as [number, number][], b.n(d * 5, 9)), an('glanz', '#34469a', '#6a8aff')], [oval(0.3, 0.33, 0.2, b.n(d, 2)).translate(0, 0.32, 0.215), an('matt', '#f6faff', '#a8bcf0')], [F.kegel(0.055, 0.17, 7).scale(1.3, 1, 0.8).rotateX(1.65).translate(0, 0.725, 0.2), an('glanz', '#ffa62a', '#ff6a1a')]];
  for (const x of [-1, 1]) o.push([oval(0.115, 0.125, 0.08, b.n(d, 2)).translate(x * 0.095, 0.785, 0.175), an('matt', '#f6faff', '#b8c8f4')], [oval(0.034, 0.046, 0.02, 2).translate(x * 0.095, 0.8, 0.247), an('glanz', '#0c1030', '#ffffff')], [oval(0.055, 0.25, 0.13, b.n(d, 2)).translate(0, -0.2, 0).rotateZ(x * 0.5).translate(x * 0.3, 0.58, 0), an('glanz', '#2c3a88', '#6a8aff')], [oval(0.12, 0.045, 0.17, 2).translate(x * 0.15, 0.03, 0.2), an('glanz', '#ffa62a', '#ff6a1a')]);
  o.push([F.reif(0.255, 0.06, b.n(d * 6, 9)).translate(0, 0.62, 0.01), an('stoff', schal, '#ffe0e0')], [F.box(0.11, 0.3, 0.05).translate(0, -0.3, 0).rotateZ(0.2).rotateX(-0.25).translate(0.13, 0.62, 0.29), an('stoff', schal, '#ffe0e0')]);
  return o;
};
/** Herz als Radius je Richtung */
const herzR = (v: V): number => { const A = v.x * v.x + 2.1 * v.z * v.z + v.y * v.y, B = (v.x * v.x + 0.11 * v.z * v.z) * v.y ** 3; let l = 0, h = 2; for (let i = 0; i < 22; i++) { const m = (l + h) / 2; if ((m * m * A - 1) ** 3 - m ** 5 * B < 0) l = m; else h = m; } return l; };
const zapf = (z: Bau['z'], h: number, r: number): G => F.kegel(r, h, 6).rotateX(Math.PI).rotateY(z.next() * 6);

/** Eis: rissige Decken, geschichtete Schollen, Schnee auf allem, was nach oben zeigt; boden2 = klares Eis, Glas und Nordlicht */
export default familie({
  hoehe: `if(v<1.5||(v>8.5&&v<9.5)){ vec3 w=vor(p*2.6+v*3.); return .045*smoothstep(.0,.12,w.y)+.03*f3(p*7.); } if(v>10.5) return .05*n3(p*vec3(15.,3.5,15.)); return .02*n3(p*9.)+.012*n3(p*26.);`,
  boden: `if(v>10.5){ float w=n3(p*vec3(15.,3.5,15.)),o=.5+.5*n.y; base=mix(uB,uA,clamp(.15+.75*w+.45*(o-.4),0.,1.)); em=uC*pow(1.-nv,2.6)*.22; gl=.1; }
    else if(v<1.5){ vec3 w=vor(p*2.6+v*3.); float ri=smoothstep(.085,.015,w.y); float s=f3(p*2.1+v*5.); vec3 eis=mix(uB,uA,smoothstep(.3,.62,s+.12*w.z)); vec3 tief=mix(uC*.35,uC,pow(1.-nv,1.5)); base=mix(eis,tief,ri);
    em=uC*ri*(.45+.2*sin(uT*1.4+w.z*20.)); float sn=smoothstep(.5,.62,s+.25*abs(q.y)); base=mix(base,vec3(.95,.98,1.),sn*(1.-ri)); float bl=smoothstep(.64,.7,n3(p*9.)); base=mix(base,uD,bl*.25*(1.-sn)); gl=mix(1.,.15,sn); me=.18*(1.-sn); }
    else if(v>8.5&&v<9.5){ vec3 w=vor(p*2.6+v*3.); float ri=1.-smoothstep(.015,.075,w.y),s=n3(p*4.); base=mix(uB,uA,smoothstep(.1,.95,w.z*.7+.45*s)); base=mix(base,uD*.4,ri); float t=.75+.25*sin(uT*2.+p.y*3.); em=mix(uD,uC,ri*ri*.6)*ri*t*.8+uD*(1.-smoothstep(.02,.3,w.y))*.16*t; float o=smoothstep(.62,.85,n.y+.5*(s-.5)); base=mix(base,vec3(.86,.93,1.),o*(1.-ri)); gl=mix(.8,.2,o); me=0.; }
    else { float s=f3(p*2.3+v*5.),o=smoothstep(.28,.55,n.y+.5*(s-.5)),la=smoothstep(.3,.7,n3(vec3(p.x*1.5,p.y*13.+s*3.,p.z*1.5))),t=clamp(-p.y*.9,0.,1.); vec3 ei=mix(mix(uB,uA,la*.75),uC,t*.75); vec3 sn=mix(uA*.93+.04,uA*.78+uB*.2,smoothstep(.45,.75,n3(p*3.1+2.))); em=uC*(1.-o)*t*.3; gl=mix(.9,.1,o); base=mix(ei,sn,o); em+=vec3(.8,.95,1.)*step(.965,h31(floor(p*46.)))*o*.35;
      if(v<2.5&&p.y>.03&&length(p.xz)<.66){ float y=asin(clamp(p.y/.62,0.,1.))*4.4,i=floor(y),k=floor(17.-i*2.2),a=atan(p.z,p.x)*.15915*k+.5*mod(i,2.); vec2 g=abs(fract(vec2(a,y))-.5); float fu=smoothstep(.4,.49,max(g.x,g.y)); base=mix(mix(vec3(.93,.97,1.),uA*.9,h21(vec2(floor(a),i))*.8),uB*.8,fu*.85); gl=.1; em=vec3(0.); }
    }`,
  boden2: `float f=pow(1.-nv,1.6);
    if(v>10.5){ float x=p.x*2.1+p.y*1.7-p.z*1.3,st=n2(vec2(x*5.+uT*.3,p.y*2.))*.6+n2(vec2(x*14.-uT*.5,1.))*.4; vec3 k=mix(uC,uD,smoothstep(.25,.8,.5+.5*sin(x*1.6+uT*.35))); k=mix(k,vec3(1.,.4,.75),smoothstep(.55,.8,st)*.5); base=k*.6; em=k*(.35+.7*st); al=clamp(.45+.75*st,0.,.95); glow=.7; gl=0.; n=q; }
    else if(v>9.5){ float x=atan(p.z,p.x)*8.+3.*length(p.xz),h=clamp((p.y+.1)/1.35,0.,1.),st=n2(vec2(x*3.+uT*.25,h*.6))*.65+n2(vec2(x*9.-uT*.4,h))*.35; vec3 k=mix(uC,uD,smoothstep(.1,.62,h+.25*(st-.5))); k=mix(k,vec3(1.,.35,.7),smoothstep(.6,1.,h)); al=clamp(smoothstep(.0,.08,h)*(1.-smoothstep(.35,1.,h+.35*(st-.5)))*(.35+1.1*st),0.,1.)*.92; if(al<.03) discard; base=k*.6; em=k*(.5+.55*st); glow=1.; gl=0.; n=q; }
    else if(v>5.5){ base=mix(vec3(.8,.93,1.),uC,f*.5); al=.10+.75*f; gl=1.; }
    else if(v>4.5){ float w=n3(p*6.+vec3(uT*.3,0.,uT*.2)); base=mix(uC*.55,uC,w); em=vec3(.6,.95,1.)*smoothstep(.62,.7,w)*.3; al=.6+.3*f; gl=1.; }
    else { vec3 w=vor(p*1.7+3.); float ri=1.-smoothstep(.0,.035,w.y); base=mix(uB,uA,clamp(f+.35*n3(p*3.),0.,1.)); em=uA*ri*.2; em+=mix(uB,uC,.5+.5*p.y)*(.10+.2*f); al=clamp(.36+.5*f+ri*.3+.25*smoothstep(.55,.8,n3(p*2.6+8.)),0.,.95); gl=1.; }`,
  welten: {
    frostauge: {
      f: ['#d8f4ff', '#5aa8e8', '#2af0ff', '#8a9aff'], v: 1, bau: (b) => {
        b.neig = 0.35; b.luft = ['#8ae4ff', 0.75]; b.koerper((v) => 0.93 + (v.y > 0.8 ? 0.03 : 0), 22);
        // Krone aus Eiskristallen am Pol, rundum kleinere Zacken
        const kr = (h: number, r: number): { g: ReturnType<typeof F.gem>; a: object } => ({ g: F.gem(6, h, r), a: { s: 'kristall', c: '#c8f8ff', c2: '#2a7ae0' } });
        for (let i = 0; i < 9; i++) { const a = i * 0.698, w = i % 2 ? 0.52 : 0.3, k = kr(i % 2 ? 0.42 : 0.62, i % 2 ? 0.09 : 0.12); b.teil(b.auf(k.g, v3(Math.cos(a) * w, 1, Math.sin(a) * w), 1, 0.05, a, 0), k.a); }
        b.teil(b.auf(F.gem(6, 0.85, 0.16), v3(0, 1, 0), 1, 0.05), { s: 'kristall', c: '#ffffff', c2: '#3aa0ff', glow: 0.15 });
        b.streu(16, (z) => [{ g: F.gem(5, 0.24 + 0.2 * z.next(), 0.07), a: { s: 'kristall', c: '#b8f0ff', c2: '#3a6ae8' } }, { g: F.gem(5, 0.16, 0.05).rotateZ(0.5).translate(0.07, 0, 0), a: { s: 'kristall', c: '#e0fbff', c2: '#3a8ae8' } }], { wo: (v) => v.y < 0.55, kipp: 0.3 });
        b.ring({ c: '#e8fbff', c2: '#6ab0ff', art: 'brocken', r0: 1.35, r1: 1.8, neig: 0.4 });
        b.funken({ n: 30, c: '#e8fbff', c2: '#7ae0ff', art: 'fall', size: 0.9, r: 1.3 });
      },
    },
    iglu: {
      f: ['#e4f4ff', '#6aa8f0', '#28c8ff', '#ffb04a'], v: 2, bau: (b) => {
        b.neig = 0.08; b.kipp = 0.3; b.tempo = 0.14; b.luft = ['#7ac8ff', 0.12];
        b.teil(insel([[0, 0], [0.6, 0.01], [1.12, 0], [1.22, -0.08], [1.1, -0.28], [0.85, -0.45], [0.5, -0.62], [0.2, -0.8], [0, -0.85]], b.n(44, 18), 4, 0.16), an('boden', '#fff'));
        for (let i = 0; i < b.n(15, 7); i++) { const a = b.z.next() * 6.28, r = b.z.range(0.35, 1), h = b.z.range(0.25, 0.5) * (1.3 - r * 0.6); b.teil(zapf(b.z, h, 0.06).translate(Math.cos(a) * r, -0.28 - (1 - r) * 0.45, Math.sin(a) * r), an('kristall', '#c8f4ff', '#3a8af0')); }
        // Schneehaus mit Tunnel und warmem Licht
        b.teil(F.kugel(0.62, b.n(14, 6)), an('boden', '#fff'));
        const vorn = (g: G): G => g.rotateY(-0.35);
        b.teil(vorn(F.zyl(0.27, 0.27, 0.4, b.n(20, 10)).rotateX(Math.PI / 2).translate(0, 0.02, 0.4)), an('matt', '#eaf6ff', '#8ab4f0')); b.teil(vorn(F.reif(0.25, 0.06, b.n(24, 12)).rotateX(Math.PI / 2).translate(0, 0.02, 0.8)), an('matt', '#f4faff', '#8ab4f4')); for (let i = 0; i < 7; i++) b.teil(vorn(F.box(0.014, 0.14, 0.03).translate(0, 0.18, 0.853).rotateZ(-1.4 + i * 0.467).translate(0, 0.02, 0)), an('matt', '#5a90e0'));
        b.teil(vorn(F.kugel(0.21, b.n(6, 3)).scale(1, 1, 0.2).translate(0, 0.02, 0.8)), an('licht', '#ffd87a', '#ff8a2a')); for (const a of [1.15, -1.7]) b.teil(vorn(F.kugel(0.095, 2).scale(1, 1, 0.45).rotateX(-0.45).translate(0, 0.27, 0.54).rotateY(a)), an('licht', '#ffe08a', '#ff9a3a'));
        // Angelloch mit Pinguin, Fähnchen
        b.teil(F.zyl(0.17, 0.17, 0.03, b.n(18, 9)).translate(0.72, 0, 0.55), an('wasser', '#3ad0ff', '#0a5ac0')); b.teil(F.reif(0.18, 0.04, b.n(18, 9)).translate(0.72, 0.02, 0.55), an('matt', '#ffffff', '#8ab8f4'));
        baue(b, pingu(b, 2, '#ff4a5a'), (g) => g.scale(0.42, 0.42, 0.42).rotateY(2.4).translate(0.92, 0, 0.18)); b.teil(F.rohr([v3(0.86, 0.14, 0.26), v3(0.84, 0.42, 0.42), v3(0.73, 0.48, 0.55)], 0.012, 8, 4), an('holz', '#d88a4a', '#8a4a2a')); b.teil(F.zyl(0.004, 0.004, 0.46, 4).translate(0.73, 0.02, 0.55), an('matt', '#ffffff'));
        b.teil(F.zyl(0.015, 0.015, 0.4, 5).translate(0, 0.58, 0), an('holz', '#c87a4a', '#7a3a2a')); b.teil(doppelt(F.platte([[0, 0], [0.32, 0.09], [0, 0.18]], 0.02)).translate(0.01, 0.78, 0), an('glanz', '#ff3a5a', '#ff9ab0', { um: { art: 'wiege', t: 2.2, amp: 0.25, piv: v3(0, 0.8, 0) } }));
        for (const [x, z, s] of [[-0.82, 0.35, 0.5], [-0.72, -0.5, 0.62], [0.35, -0.9, 0.5], [-0.98, -0.05, 0.36]] as const) { b.teil(tanne(b.n(9, 6)).scale(s, s, s).translate(x, 0, z), an('laub', '#8af0e0', '#1a6a8a')); b.teil(F.zyl(0.03, 0.025, 0.12, 5).translate(x, 0, z), an('holz', '#a86a4a', '#5a2a2a')); }
        b.funken({ n: 34, c: '#ffffff', c2: '#a8e0ff', art: 'fall', size: 1, r: 1.2 });
      },
    },
    wuerfel: {
      f: ['#d8f8ff', '#3a9af0', '#2ae0ff', '#ff8a3a'], v: 3, bau: (b) => {
        b.neig = 0.42; b.kipp = 0.35; b.tempo = 0.2; b.luft = ['#6ad8ff', 0.35];
        // Goldfisch, erst der Inhalt, dann das klare Eis darüber
        const o = an('glanz', '#ff8a2a', '#ffd84a'), fl = an('glanz', '#ff5a3a', '#ffc04a');
        b.teil(oval(0.46, 0.32, 0.22, b.n(9, 4)), o); b.teil(oval(0.2, 0.17, 0.225, b.n(5, 3)).translate(-0.1, -0.12, 0), an('matt', '#ffe6b0', '#ffb05a')); for (const x of [0.02, 0.16]) b.teil(oval(0.035, 0.27 - x * 0.3, 0.228, b.n(5, 3)).translate(x, 0, 0), an('glanz', '#fff4e0', '#ffd0a0'));
        for (const y of [-1, 1]) b.teil(oval(0.27, 0.11, 0.035, b.n(4, 2)).rotateZ(y * 0.75).translate(0.6, y * 0.15, 0), fl); b.teil(oval(0.2, 0.17, 0.03, b.n(4, 2)).rotateZ(-0.3).translate(0.06, 0.32, 0), fl);
        for (const z of [-1, 1]) { b.teil(oval(0.14, 0.07, 0.03, 2).rotateY(z * 0.5).rotateZ(0.4).translate(0.05, -0.08, z * 0.26), fl); b.teil(oval(0.1, 0.1, 0.05, 3).translate(-0.27, 0.07, z * 0.17), an('glanz', '#ffffff', '#c8e8ff')); b.teil(oval(0.052, 0.06, 0.03, 2).translate(-0.29, 0.07, z * 0.213), an('glanz', '#10143a', '#ffffff')); }
        for (let i = 0; i < b.n(22, 10); i++) { const r = b.z.range(0.02, 0.06); b.teil(F.kugel(r, b.n(2, 1)).translate(b.z.range(-0.65, 0.65), b.z.range(-0.65, 0.7), b.z.range(-0.6, 0.6)), an('glanz', '#d8f8ff', '#ffffff')); }
        const w = (d: number, r: number, n = 7): G => F.knolle(d, (v) => r / (Math.abs(v.x) ** n + Math.abs(v.y) ** n + Math.abs(v.z) ** n) ** (1 / n));
        b.mond(w(b.n(5, 3), 1), an('glanz', '#a8ecff', '#4a9aff'), { r: 1.42, size: 0.13, t: 0.5, neig: 0.5 }); b.mond(w(b.n(5, 3), 1), an('glanz', '#c8f4ff', '#6aaaff'), { r: 1.55, size: 0.08, t: 0.5, ph: 1.1, neig: 0.5 });
        // Schneehaube und Tropfen
        b.teil(haufen([[0, 0, 0, 0.16], [0.36, 0, 0.3, 0.24], [-0.36, 0, 0.32, 0.26], [0.32, 0, -0.36, 0.25], [-0.36, 0, -0.34, 0.23], [0, 0.02, 0, 0.36], [-0.5, 0, 0, 0.2], [0.5, 0, 0.02, 0.2], [0, 0, 0.5, 0.2]], b.n(15, 6)).scale(1.12, 0.62, 1.12).translate(0, 0.86, 0), an('matt', '#dcecff', '#7aa8f0'));
        b.teil(w(b.n(20, 8), 0.86, 9), an('boden2', '#fff'));
        b.funken({ n: 22, c: '#ffffff', c2: '#8ae8ff', art: 'glueh', size: 1.5, r: 1.2 });
      },
    },
    pinguin: {
      f: ['#e8f6ff', '#5a98f0', '#2ad8ff', '#ff4a5a'], v: 4, bau: (b) => {
        b.neig = 0.06; b.kipp = 0.12; b.tempo = 0.16; b.luft = ['#8ac0ff', 0.12]; const auf = (g: G): G => g.scale(1.62, 1.62, 1.62).translate(0, -0.72, 0);
        baue(b, pingu(b, 6, '#ff3a5a'), auf);
        // Bommelmütze
        const m = (g: G): G => auf(g.rotateZ(-0.12).translate(0.01, 0, -0.01)); b.teil(m(F.dreh([[0.215, 0.87], [0.2, 0.95], [0.13, 1.04], [0.02, 1.09]], b.n(24, 10))), an('streifen', '#ff3a5a', '#ffe6e6')); b.teil(m(F.reif(0.213, 0.045, b.n(28, 12)).translate(0, 0.875, 0)), an('stoff', '#fff4f0', '#ffc8c8')); b.teil(m(F.knolle(b.n(4, 2), (v) => 0.075 + 0.01 * Math.sin(v.x * 9) * Math.sin(v.y * 9)).translate(0, 1.13, 0)), an('laub', '#ffffff', '#ffb8c8'));
        b.teil(insel([[0, -0.72], [0.5, -0.71], [0.92, -0.72], [1, -0.8], [0.84, -1.0], [0.5, -1.16], [0, -1.3]], b.n(30, 14), 8, 0.2), an('boden', '#fff')); for (let i = 0; i < b.n(9, 5); i++) { const a = i * 2.4, r = b.z.range(0.4, 0.8); b.teil(zapf(b.z, b.z.range(0.2, 0.4), 0.06).translate(Math.cos(a) * r, -0.95, Math.sin(a) * r), an('kristall', '#c8f4ff', '#3a7af0')); }
        // ein Fisch als Mitbringsel
        const f = (g: G): G => g.rotateZ(0.2).translate(0.72, -0.63, 0.42); b.teil(f(oval(0.17, 0.08, 0.05, 3)), an('metall', '#8af0ff', '#4a8aff')); b.teil(f(F.kegel(0.09, 0.13, 5).scale(1, 1, 0.4).rotateZ(-1.57).rotateY(Math.PI).translate(-0.13, 0, 0)), an('metall', '#8af0ff', '#4a8aff'));
        b.funken({ n: 34, c: '#ffffff', c2: '#a8e0ff', art: 'fall', size: 1.1, r: 1.2 });
      },
    },
    eisberg: {
      f: ['#dcf4ff', '#4a9cf0', '#10c0f0', '#ff5a4a'], v: 5, bau: (b) => {
        b.neig = 0.05; b.kipp = 0.2; b.tempo = 0.15; b.luft = ['#3ab0ff', 0.2];
        const auf = (g: G): G => g.translate(0, 0.35, 0);
        b.teil(auf(insel([[0, 0.98], [0.1, 0.86], [0.2, 0.62], [0.24, 0.45], [0.42, 0.3], [0.5, 0.06], [0.66, -0.1], [0.88, -0.35], [0.92, -0.62], [0.74, -0.92], [0.56, -1.2], [0.3, -1.55], [0, -1.85]], b.n(26, 13), 21, 0.34, true)), an('boden', '#fff'));
        b.teil(auf(insel([[0, 0.55], [0.08, 0.45], [0.15, 0.2], [0.24, -0.05], [0, -0.2]], b.n(12, 7), 5, 0.3, true).translate(0.5, 0, -0.22)), an('boden', '#fff'));
        for (const [x, y, z, s] of [[0.52, 0.02, 0.42, 0.2], [0.4, 0.1, 0.44, 0.17]] as const) baue(b, pingu(b, 1, '#ffb02a'), (g) => auf(g.scale(s, s, s).translate(x, y, z)));
        // leuchtende Luftblasen und kleine Fische in der Tiefe
        for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, r = 1.05 + 0.12 * Math.sin(i * 3), y = -0.35 - 0.1 * (i % 3) - 0.35 * (i % 2), g = fuege(oval(0.085, 0.05, 0.03, 2), F.kegel(0.05, 0.08, 4).scale(1, 1, 0.4).rotateZ(1.57).translate(0.13, 0, 0)).rotateY(-a + Math.PI / 2).translate(Math.cos(a) * r, y + 0.35, Math.sin(a) * r); b.teil(g, an('glanz', i % 2 ? '#ffb04a' : '#ff7a5a', '#fff0a0', { glow: 0.3, um: { art: 'dreh', t: 0.25 + 0.1 * (i % 3) } })); }
        // Dampfer umrundet vorsichtig den Berg
        const sch: Teil[] = [[fuege(F.box(0.26, 0.09, 0.12), F.kegel(0.06, 0.12, 4).rotateY(0.785).scale(1, 1, 1.4).rotateZ(-1.57).translate(0.13, 0.045, 0)), an('glanz', '#ff4a4a', '#8a1a3a')], [F.box(0.15, 0.07, 0.09).translate(-0.02, 0.09, 0), an('matt', '#ffffff', '#b8d0ff')], [F.zyl(0.028, 0.028, 0.12, 8).translate(-0.02, 0.15, 0), an('glanz', '#ffb02a', '#ff6a2a')], [haufen([[0, 0, 0, 0.04], [-0.06, 0.03, 0, 0.05], [-0.13, 0.07, 0, 0.06]], 5).translate(-0.05, 0.32, 0), an('matt', '#ffffff', '#c8d8ff')]];
        baue(b, sch, (g) => auf(g.scale(1.25, 1.25, 1.25).translate(0, 0.02, 1.12)), { art: 'dreh', t: 0.22 });
        b.teil(auf(insel([[0.3, 0.03], [0.9, 0.035], [1.3, 0.03], [1.36, -0.02], [1.2, -0.05]], b.n(56, 24), 9, 0.05)), an('boden2', '#fff'));
        b.funken({ n: 24, c: '#ffffff', c2: '#8ae0ff', art: 'glueh', size: 1.2, r: 1.25 });
      },
    },
    schneekugel: {
      f: ['#eaf6ff', '#7ab0f4', '#5ae0ff', '#ffb04a'], v: 6, bau: (b) => {
        b.neig = 0.14; b.kipp = 0.12; b.tempo = 0.22; b.luft = ['#a8d8ff', 0.5]; const h = (g: G): G => g.translate(0, 0.28, 0), R = 0.98;
        b.teil(F.dreh([[0, -1.18], [0.78, -1.18], [0.84, -1.12], [0.84, -1.02], [0.7, -0.92], [0.64, -0.72], [0.7, -0.6], [0.66, -0.52], [0, -0.52]], b.n(44, 18)), an('holz', '#e07a4a', '#7a2a3a')); for (const [r, y] of [[0.845, -1.07], [0.7, -0.6]] as const) b.teil(F.reif(r, 0.04, b.n(44, 18)).translate(0, y, 0), an('metall', '#ffe08a', '#e08a2a')); for (let i = 0; i < 8; i++) b.teil(F.stelle(F.stern(5, 0.45, 0.3).rotateX(-1.57).scale(0.085, 0.085, 0.085), v3(Math.cos(i * 0.785) * 0.68, -0.82, Math.sin(i * 0.785) * 0.68), v3(Math.cos(i * 0.785), 0.2, Math.sin(i * 0.785))), an('metall', '#fff0b0', '#ffb03a'));
        // Schneehügel mit Häuschen, Tannen und Schneemann
        b.teil(h(insel([[0, -0.14], [0.3, -0.17], [0.6, -0.27], [0.8, -0.45], [0.76, -0.58], [0.55, -0.79], [0, -0.85]], b.n(36, 14), 3, 0.03)), an('boden', '#fff'));
        const haus: Teil[] = [[F.box(0.44, 0.34, 0.36), an('holz', '#ff9a5a', '#c04a3a')], [F.platte([[-0.32, 0.3], [0.32, 0.3], [0, 0.62]], 0.44), an('matt', '#ffffff', '#a8c8ff')], [F.box(0.1, 0.26, 0.1).translate(0.14, 0.4, -0.06), an('matt', '#ff7a5a', '#a03a4a')], [F.box(0.1, 0.2, 0.02).translate(0, 0, 0.18), an('holz', '#8a3a3a', '#5a1a2a')]]; for (const x of [-0.14, 0.14]) haus.push([F.box(0.09, 0.1, 0.02).translate(x, 0.14, 0.18), an('licht', '#fff0a0', '#ffa02a')], [F.box(0.02, 0.1, 0.1).translate(x * 1.6, 0.14, 0), an('licht', '#fff0a0', '#ffa02a')]); haus.push([F.kugel(0.05, 2).translate(0, 0.43, 0.21), an('licht', '#fff0a0', '#ffa02a')]);
        baue(b, haus, (g) => h(g.rotateY(-0.35).scale(1.25, 1.25, 1.25).translate(0.08, -0.22, -0.04)));
        for (const [x, z, s] of [[-0.46, -0.05, 0.75], [-0.3, -0.44, 0.9], [0.55, -0.32, 0.72], [0.2, 0.6, 0.26], [0.58, 0.2, 0.4]] as const) { b.teil(h(tanne(b.n(10, 6)).scale(s, s, s).translate(x, -0.24, z)), an('laub', '#6af0b0', '#0f6a6a')); b.teil(h(F.kugel(0.035, 1).translate(x, -0.24 + s * 1.08, z)), an('licht', '#fff6b0', '#ffb03a')); }
        const sm = (g: G): G => h(g.translate(-0.42, -0.24, 0.42)); b.teil(sm(fuege(F.kugel(0.11, b.n(5, 2)).translate(0, 0.07, 0), F.kugel(0.08, b.n(5, 2)).translate(0, 0.21, 0), F.kugel(0.06, b.n(5, 2)).translate(0, 0.32, 0))), an('matt', '#ffffff', '#b8d0ff')); b.teil(sm(F.kegel(0.018, 0.08, 5).rotateX(1.57).translate(0, 0.32, 0.05)), an('matt', '#ff8a2a')); b.teil(sm(fuege(F.zyl(0.065, 0.065, 0.015, 9), F.zyl(0.042, 0.042, 0.07, 9)).translate(0, 0.37, 0)), an('glanz', '#3a3a7a', '#1a1a4a'));
        for (let i = 0; i < b.n(70, 26); i++) { const p = v3(b.z.range(-1, 1), b.z.range(-0.35, 1), b.z.range(-1, 1)); if (p.length() < 0.95) b.teil(h(F.kugel(b.gross ? 0.014 : 0.022, 1).translate(p.x * 0.92, p.y * 0.92, p.z * 0.92)), an('licht', '#ffffff', '#d8f0ff', { um: { art: 'schweb', t: 0.7, amp: 0.05, ph: i } })); }
        b.teil(h(F.kugel(R, b.n(18, 8))), an('boden2', '#fff')); b.funken({ n: 18, c: '#ffffff', c2: '#ffe0a0', art: 'glueh', size: 1.6, r: 1.3 });
      },
    },
    flocke: {
      f: ['#ffffff', '#6ac0ff', '#3af0ff', '#c89aff'], v: 7, bau: (b) => {
        b.kipp = 1.12; b.neig = 0.2; b.tempo = 0.22; b.luft = ['#6ac8ff', 0.5]; const k = an('kristall', '#d8fbff', '#3a90ff'), k2 = an('kristall', '#f0e0ff', '#7a6aff');
        const stab = (g: G, x: number, z: number, w: number, a: number): G => g.scale(1, 1, 1).rotateZ(-Math.PI / 2).rotateY(w).translate(x, 0, z).rotateY(a);
        for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; b.teil(stab(F.gem(6, 1.18, 0.105), 0.2, 0, 0, a), k); for (const s of [-1, 1]) { [[0.52, 0.42, 0.07], [0.86, 0.36, 0.062], [1.14, 0.22, 0.05]].forEach(([x, l, r], j) => b.teil(stab(F.gem(6, l!, r!), x!, 0, s * 0.94, a), j === 1 ? k2 : k)); }
          b.teil(F.kugel(0.1, b.n(4, 2)).scale(1, 0.8, 1).translate(1.02, 0, 0).rotateY(a), an('licht', '#ffffff', '#5af0ff')); b.teil(stab(F.gem(6, 0.5, 0.09), 0.1, 0, 0, a + Math.PI / 6), k2); b.teil(F.kugel(0.055, 2).translate(0.78, 0, 0).rotateY(a + Math.PI / 6), an('licht', '#ffe0ff', '#c07aff', { um: { art: 'puls', t: 1.6, amp: 0.3, ph: i, piv: v3(Math.cos(a + Math.PI / 6) * 0.78, 0, -Math.sin(a + Math.PI / 6) * 0.78) } })); }
        for (const y of [1, -1]) { b.teil(F.zyl(0.42, 0.3, 0.13, 6).rotateX(y > 0 ? 0 : Math.PI), k); b.teil(F.zyl(0.24, 0.12, 0.2, 6).rotateX(y > 0 ? 0 : Math.PI), an('kristall', '#ffffff', '#5ab0ff', { glow: 0.3 })); } b.teil(F.reif(0.46, 0.035, 6).rotateY(Math.PI / 6), an('metall', '#e8fbff', '#8ac0ff'));
        const mini = fuege(...[0, 1, 2].map((i) => F.box(2, 0.22, 0.24).translate(0, -0.11, 0).rotateY((i * Math.PI) / 3)), ...[0, 1, 2, 3, 4, 5].map((i) => F.box(0.5, 0.2, 0.2).translate(0, -0.1, 0).rotateY(1.57).translate(0.62, 0, 0).rotateY((i * Math.PI) / 3))); for (const [r, s, ph] of [[1.62, 0.13, 0], [1.72, 0.09, 2.2], [1.58, 0.1, 4.2]] as const) b.mond(mini, an('glanz', '#e8fbff', '#7ac8ff', { glow: 0.3 }), { r, size: s, t: 0.35, ph, neig: 0 });
        b.funken({ n: 44, c: '#ffffff', c2: '#8ae8ff', art: 'glueh', size: 1.5, r: 1.35 });
      },
    },
    fuchs: {
      f: ['#e6f0ff', '#6a8af0', '#3af0e0', '#ff9ac8'], v: 8, bau: (b) => {
        b.neig = 0.05; b.kipp = 0.2; b.tempo = 0.1; b.luft = ['#7ae8ff', 0.15]; const fell = an('matt', '#f2f6ff', '#8aa4f4'), R = 0.6;
        const P = (a: number, r: number, y: number): V => v3(Math.sin(a) * r, y, Math.cos(a) * r);
        // eingerollter Körper, buschiger Schweif legt sich vorn herum, die Spitze leuchtet
        b.teil(wurm([1.5, 2, 2.6, 3.2, 3.9, 4.6, 5.2, 5.7].map((a, i) => P(a, R, 0.02 + 0.03 * i)), (t) => 0.12 + 0.37 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.12)) ** 0.7, b.n(40, 16), b.n(20, 9)), fell);
        const sw = [2.3, 1.8, 1.25, 0.7, 0.15, -0.4, -0.95, -1.4].map((a, i) => P(a, R * (1.42 + 0.1 * Math.sin(i * 0.5)), -0.2 + 0.015 * i)); b.teil(wurm(sw, (t) => 0.08 + 0.2 * Math.sin(Math.PI * t ** 0.85) ** 0.8, b.n(40, 16), b.n(16, 8)), fell); b.teil(wurm(sw.slice(4).map((p) => p.clone().multiplyScalar(1.01)), (t) => 0.02 + 0.26 * Math.sin(Math.PI * (0.35 + 0.65 * t)) ** 0.7, b.n(18, 8), b.n(16, 8)), an('licht', '#a8fff0', '#2ad0ff'));
        // Kopf ruht auf dem Schweif, schaut den Betrachter schlafend an
        const kf = (g: G): G => g.scale(1.22, 1.22, 1.22).rotateZ(0.1).rotateX(0.02).rotateY(-0.42).translate(-0.3, 0.44, 0.6), h2 = an('matt', '#ffffff', '#a8c0ff'); b.teil(kf(oval(0.37, 0.3, 0.3, b.n(10, 5))), fell); b.teil(kf(oval(0.15, 0.12, 0.24, b.n(7, 3)).translate(0, -0.09, 0.24)), h2); b.teil(kf(oval(0.05, 0.04, 0.04, 3).translate(0, -0.045, 0.47)), an('glanz', '#2a2a5a', '#8aa0ff')); b.teil(kf(F.rohr([v3(-0.06, -0.14, 0.42), v3(0, -0.115, 0.455), v3(0.06, -0.14, 0.42)], 0.01, 6, 4)), an('matt', '#4a4a8a'));
        for (const x of [-1, 1]) { b.teil(kf(F.kegel(0.16, 0.42, b.n(12, 6)).scale(1, 1, 0.5).rotateZ(-x * 0.3).translate(x * 0.2, 0.16, -0.03)), fell); b.teil(kf(F.kegel(0.1, 0.29, 8).scale(1, 1, 0.4).rotateZ(-x * 0.3).translate(x * 0.205, 0.18, 0.045)), an('matt', '#ff9ac8', '#c86ab8')); b.teil(kf(oval(0.19, 0.14, 0.14, b.n(6, 3)).translate(x * 0.2, -0.1, 0.13)), h2); b.teil(kf(F.rohr([v3(x * 0.1, 0.045, 0.297), v3(x * 0.165, 0.0, 0.3), v3(x * 0.24, 0.035, 0.265)], 0.017, 8, 5)), an('matt', '#2a2f6a')); b.teil(kf(oval(0.05, 0.03, 0.02, 2).translate(x * 0.27, -0.06, 0.235)), an('licht', '#ffb0d0', '#ff8ab8')); }
        b.teil(kf(F.stern(4, 0.35, 0.3).scale(0.055, 0.09, 0.05).rotateX(-0.6).translate(0, 0.2, 0.235)), an('licht', '#c8fff8', '#3af0ff'));
        // Schneekissen auf Eis, Kristalle ringsum
        b.teil(insel([[0, -0.2], [0.8, -0.22], [1.12, -0.26], [1.2, -0.36], [1.02, -0.6], [0.7, -0.85], [0.3, -1.08], [0, -1.15]], b.n(40, 16), 3, 0.12), an('boden', '#fff')); for (let i = 0; i < 11; i++) { const a = 1.7 + i * 0.32, h = 0.26 + 0.5 * b.z.next(); b.teil(F.stelle(F.gem(6, h, 0.075), P(a, 1.02, -0.3), P(a, 0.35, 1)), an('kristall', i % 3 ? '#b8f8ff' : '#f0d0ff', i % 3 ? '#3a8af0' : '#8a5af0')); }
        for (let i = 0; i < 3; i++) b.teil(F.stern(4, 0.3, 0.3).scale(0.06, 0.06, 0.06).translate(0.42 + 0.14 * i, 0.62 + 0.2 * i, 0.45), an('licht', '#ffffff', '#8af0ff', { um: { art: 'schweb', t: 1, amp: 0.06, ph: i } }));
        b.funken({ n: 40, c: '#c8fff8', c2: '#ffffff', art: 'fall', size: 1.2, r: 1.2 });
      },
    },
    herz: {
      f: ['#9adcff', '#1f62d8', '#ffc86a', '#ff1f5a'], v: 9, bau: (b) => {
        b.neig = 0.12; b.tempo = 0.2; b.luft = ['#ff4a7a', 0.4]; const S = 0.98, puls = { art: 'puls' as const, t: 2.2, amp: 0.025 }; b.rad = (v) => herzR(v) * S; b.teil(F.knolle(b.n(24, 10), (v) => herzR(v) * S), an('boden', '#fff', undefined, { um: puls }));
        // Eiskristalle wachsen aus dem Herz, unten Zapfen, oben Schnee
        const st: [number, number, number, number, number][] = [[0.5, 0.95, -0.2, 0.62, 0.11], [0.75, 0.75, -0.15, 0.46, 0.085], [0.28, 1, -0.3, 0.42, 0.08], [-0.98, 0.35, 0.1, 0.5, 0.09], [-1, 0.05, 0.2, 0.34, 0.07], [-0.9, 0.62, -0.1, 0.36, 0.07], [0.8, -0.45, 0.1, 0.4, 0.08], [0.95, -0.2, -0.15, 0.28, 0.06], [-0.55, -0.75, 0, 0.32, 0.07], [0.3, 0.5, -1, 0.4, 0.08], [-0.4, 0.2, -1, 0.44, 0.09], [0.1, -0.3, -1, 0.3, 0.07]];
        for (const [x, y, z, h, r] of st) { b.teil(b.auf(F.gem(6, h, r), v3(x, y, z), 1, 0.06), an('kristall', '#d8fbff', '#3a8af4', { um: puls })); b.teil(b.auf(F.gem(5, h * 0.55, r * 0.6).rotateZ(0.5).translate(r, 0, 0), v3(x, y, z), 1, 0.05), an('kristall', '#ffe0f0', '#a86aff', { um: puls })); }
        // Splitter, die es schon gesprengt hat
        for (let i = 0; i < b.n(26, 14); i++) { const a = i * 2.4, r = 1.25 + 0.28 * b.z.next(), s = b.z.range(0.05, 0.11); b.teil(F.knolle(0, () => s, true).scale(1, 1.5, 0.7).rotateZ(i).translate(Math.cos(a) * r, b.z.range(-0.16, 0.16), Math.sin(a) * r).rotateZ(-0.35), an('kristall', i % 4 ? '#c8f4ff' : '#ffb0d0', i % 4 ? '#4a8af0' : '#ff3a7a', { um: { art: 'dreh', t: 0.3, ax: v3(0.35, 0.94, 0) } })); }
        b.funken({ n: 46, c: '#ffb0c8', c2: '#c8f4ff', art: 'steig', size: 1.3, r: 1.25 });
      },
    },
    nordschein: {
      f: ['#c8dcff', '#3a5ac8', '#2affb0', '#9a4aff'], v: 10, bau: (b) => {
        b.neig = 0.06; b.kipp = 0.28; b.tempo = 0.12; b.luft = ['#3affc0', 0.55]; const u = (g: G): G => g.translate(0, -0.42, 0);
        b.teil(u(insel([[0, 0.02], [0.35, 0.02], [0.7, 0.06], [1.1, 0.0], [1.28, -0.06], [1.2, -0.22], [0.9, -0.45], [0.62, -0.62], [0.3, -0.86], [0, -0.95]], b.n(50, 20), 12, 0.12)), an('boden', '#fff')); b.teil(u(F.zyl(0.42, 0.42, 0.03, b.n(30, 14)).scale(1.15, 1, 0.8).translate(0.05, 0.03, 0.3)), an('wasser', '#3affd0', '#123a9a', { glow: 0.2 }));
        for (let i = 0; i < b.n(24, 12); i++) { const a = i * 2.4 + 0.4, r = 0.62 + 0.5 * b.z.next(), s = b.z.range(0.26, 0.5), x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > 0.1 && x > -0.95 && x < 0.65) continue; b.teil(u(tanne(b.n(8, 5)).scale(s, s * 1.2, s).translate(x, 0, z)), an('laub', '#4ae0d0', '#0e2a6a')); b.teil(u(F.zyl(0.025, 0.02, 0.1, 5).translate(x, 0, z)), an('holz', '#6a4a7a', '#2a1a4a')); }
        const hs = (g: G): G => u(g.scale(0.8, 0.8, 0.8).rotateY(0.1).translate(-0.66, 0.02, 0.5)); b.teil(hs(F.box(0.42, 0.28, 0.34)), an('holz', '#c86a5a', '#5a2a4a')); b.teil(hs(F.platte([[-0.3, 0.26], [0.3, 0.26], [0, 0.52]], 0.42)), an('matt', '#e8f0ff', '#7a9af0')); for (const x of [-0.1, 0.1]) b.teil(hs(F.box(0.1, 0.1, 0.02).translate(x, 0.1, 0.17)), an('licht', '#ffe08a', '#ff8a2a')); 
        for (let i = 0; i < 7; i++) { const a = i * 2.1; b.teil(u(zapf(b.z, 0.3 + 0.2 * b.z.next(), 0.07).translate(Math.cos(a) * 0.85, -0.38, Math.sin(a) * 0.85)), an('kristall', '#8afff0', '#2a5af0')); }
        // Vorhänge aus Licht, von innen nach außen
        const lin = (r0: number, r1: number, a0: number, a1: number, w: number): V[] => Array.from({ length: 13 }, (_, i) => { const t = i / 12, a = a0 + (a1 - a0) * t, r = r0 + (r1 - r0) * t + 0.09 * Math.sin(t * w); return v3(Math.cos(a) * r, -0.02 + 0.1 * Math.sin(t * w * 0.7), Math.sin(a) * r); });
        for (const [p, h] of [[lin(0.28, 0.5, 0.5, 5.4, 15), 1.45], [lin(0.62, 0.9, 2.2, 7.2, 19), 1.3], [lin(1.05, 1.12, 3.4, 6.4, 17), 1.05]] as const) b.teil(vorhang(p, (t) => h * (0.03 + 0.97 * Math.sin(Math.PI * t) ** 0.55), b.n(80, 34), 0.12), an('boden2', '#fff', undefined, { um: { art: 'wiege', t: 0.5, amp: 0.05, ph: h * 9 } }));
        b.funken({ n: 60, c: '#a8ffe0', c2: '#d0a8ff', art: 'glueh', size: 1.4, r: 1.35 });
      },
    },
    yeti: {
      f: ['#f2f8ff', '#7a9af4', '#3affc0', '#a86aff'], v: 11, bau: (b) => {
        b.neig = 0.04; b.kipp = 0.12; b.tempo = 0.1; b.luft = ['#4affd0', 0.16]; const m0 = mass(b, 0.93), D = -0.25, tl = (g: G, a: Anstrich): void => { const d = (q: V): V => q.clone().applyAxisAngle(v3(0, 1, 0), D); m0(g.rotateY(D), a.um ? { ...a, um: { ...a.um, ...(a.um.piv ? { piv: d(a.um.piv) } : {}), ...(a.um.ax ? { ax: d(a.um.ax) } : {}) } } : a); }, fe = an('boden', '#fff'), ha = an('matt', '#8ab4ff', '#5566dc'), du = an('glanz', '#1a1850', '#6a6aff');
        // der Gipfel, auf dem er sitzt
        tl(insel([[0, -0.56], [0.55, -0.6], [1.0, -0.7], [1.26, -0.84], [1.2, -0.94]], b.n(44, 18), 5, 0.1), an('matt', '#f8fcff', '#a8c0f8')); tl(insel([[1.22, -0.9], [1.0, -1.1], [0.62, -1.42], [0.2, -1.62], [0, -1.66]], b.n(34, 15), 5, 0.14, true), an('fels', '#7a9ae8', '#2a3280')); for (let i = 0; i < 9; i++) { const a = i * 0.7; tl(zapf(b.z, 0.25 + 0.2 * b.z.next(), 0.06).translate(Math.cos(a) * 1.05, -0.95, Math.sin(a) * 1.05), an('kristall', '#b8f4ff', '#3a7af0')); }
        for (const [x, z, q] of [[-0.98, 0.42, 0.34], [-1.08, 0.02, 0.27], [0.98, 0.5, 0.26], [0.95, -0.45, 0.36], [-0.75, -0.65, 0.34], [1.1, 0.12, 0.3]] as const) { tl(tanne(b.gross ? 8 : 5, b.gross ? 3 : 2).scale(q, q * (b.gross ? 1.2 : 1.55), q).translate(x, -0.74, z), an('laub', '#3ab8b0', '#12406a')); if (b.gross) tl(F.kegel(0.13 * q, 0.26 * q, 6).translate(x, -0.74 + 1.02 * q, z), an('matt', '#ffffff', '#c8d8ff')); }
        // Leib voller Zotteln
        const R = (v: V): number => 1 / Math.sqrt((v.x / 0.66) ** 2 + (v.y / (v.y > 0 ? 0.98 : 0.64)) ** 2 + (v.z / 0.56) ** 2); tl(F.knolle(b.gross ? 18 : 8, R), fe); const zo = (o: V, d: V, r: number, l: number, um?: Um): void => { tl(F.stelle(F.kegel(r, l, b.gross ? 5 : 3).scale(1, 1, 0.55), o, d), um ? { ...fe, um } : fe); }, nz = b.gross ? 190 : 30;
        for (let i = 0; i < nz; i++) { const y = 1 - (2 * (i + 0.5)) / nz, q = Math.sqrt(1 - y * y), a = i * 2.39996, d = v3(Math.cos(a) * q, y, Math.sin(a) * q); if (d.z > 0.35 && y > 0.12 && y < 0.78 && Math.abs(d.x) < 0.62) continue; const o = d.clone().multiplyScalar(R(d) - 0.03); zo(o, v3(d.x * 0.8, y > 0.86 ? 0.6 : -0.75, d.z * 0.8), 0.085, 0.24 + 0.05 * (i % 3)); } for (let i = 0; i < 5; i++) zo(v3((i - 2) * 0.05, 0.92, 0.05), v3((i - 2) * 0.35, 1, 0.1), 0.05, 0.2 + 0.05 * (i % 2));
        // Gesicht
        tl(oval(0.35, 0.27, 0.15, b.gross ? 9 : 3).translate(0, 0.46, 0.42), ha); for (let i = 0; i < 11; i++) { const a = 0.15 + (i / 10) * 2.84; zo(v3(Math.cos(a) * 0.34, 0.47 + Math.sin(a) * 0.27, 0.47), v3(Math.cos(a) * 0.5, 0.35 - 0.5 * Math.abs(Math.cos(a)), 0.45), 0.075, 0.18); } for (const x of [-1, 1]) { tl(oval(0.092, 0.1, 0.05, b.n(5, 3)).rotateY(x * 0.25).translate(x * 0.135, 0.52, 0.55), an('glanz', '#ffffff', '#d0e0ff')); tl(oval(0.056, 0.066, 0.03, b.n(4, 2)).translate(x * 0.125, 0.52, 0.595), du); tl(F.kugel(0.02, 1).translate(x * 0.125 - 0.02, 0.55, 0.622), an('licht', '#ffffff')); tl(oval(0.055, 0.032, 0.02, 1).rotateY(x * 0.5).translate(x * 0.24, 0.41, 0.53), an('matt', '#ff9ac8')); tl(F.kegel(0.024, 0.06, 5).translate(x * 0.075, 0.325, 0.565), an('glanz', '#ffffff', '#e0ecff')); } tl(oval(0.06, 0.042, 0.04, b.n(3, 2)).translate(0, 0.435, 0.575), an('glanz', '#4a50c8', '#a8c0ff')); tl(F.rohr([v3(-0.13, 0.36, 0.55), v3(0, 0.315, 0.575), v3(0.13, 0.36, 0.55)], 0.015, 8, 5), du);
        // Füße mit Zehen
        for (const x of [-1, 1]) { tl(oval(0.24, 0.23, 0.32, b.gross ? 6 : 2).translate(x * 0.38, -0.42, 0.42), fe); tl(oval(0.19, 0.22, 0.07, b.gross ? 5 : 2).rotateX(-0.15).translate(x * 0.4, -0.38, 0.72), ha); for (let i = 0; i < 3; i++) tl(oval(0.065, 0.075, 0.06, b.n(3, 1)).translate(x * 0.4 + (i - 1) * 0.12, -0.17 + (i === 1 ? 0.02 : 0), 0.7), ha); for (let i = 0; i < 8; i += b.gross ? 1 : 2) { const a = i * 0.785; zo(v3(x * 0.38 + Math.cos(a) * 0.2, -0.42 + Math.sin(a) * 0.19, 0.52), v3(Math.cos(a), Math.sin(a) - 0.4, 0.25), 0.07, 0.15); } }
        // ein Arm hält den gepflückten Polarstern hoch, im anderen sitzt ein kleiner Freund
        const arm = (pu: V[], um: Um): V => { tl(wurm(pu, (t) => 0.2 - 0.06 * t, b.gross ? 12 : 5, b.gross ? 10 : 6), { ...fe, um }); const n = b.gross ? 20 : 4; for (let i = 0; i < n; i++) { const t = (i % (n / 2 | 0)) / (n / 2 | 0), j = Math.min(pu.length - 2, Math.floor(t * (pu.length - 1))), o = pu[j]!.clone().lerp(pu[j + 1]!, t * (pu.length - 1) - j), a = i * 2.4, d = v3(Math.cos(a), -0.6, Math.sin(a)); zo(o.addScaledVector(d, 0.13), v3(d.x * 0.7, -1, d.z * 0.7), 0.075, 0.2, um); } return pu[pu.length - 1]!; };
        const ua: Um = { art: 'wiege', t: 0.9, amp: 0.06, piv: v3(0.5, 0.2, 0.1), ax: v3(0, 0, 1) }, h = arm([v3(0.46, 0.18, 0.08), v3(0.82, 0.12, 0.22), v3(1.0, 0.4, 0.32), v3(0.98, 0.66, 0.34)], ua); tl(oval(0.15, 0.13, 0.13, b.n(5, 2)).translate(h.x, h.y + 0.08, h.z), { ...ha, um: ua }); for (let i = 0; i < 3; i++) tl(oval(0.045, 0.1, 0.045, b.n(3, 1)).rotateZ((1 - i) * 0.4).translate(h.x + (i - 1) * 0.1, h.y + 0.2, h.z + 0.06), { ...ha, um: ua });
        const S = v3(h.x, h.y + 0.5, h.z), li = an('licht', '#fff08a', '#ffb42a', { um: ua }); tl(fuege(F.stern(5, 0.48, 0.4), F.stern(5, 0.44, 0.5).scale(0.8, 0.8, 1)).scale(0.25, 0.25, 0.25).translate(S.x, S.y, S.z), li); for (let i = 0; i < 10; i++) tl(F.kegel(0.014, i % 2 ? 0.12 : 0.2, 4).translate(0, 0.3, 0).rotateZ(i * 0.6283).translate(S.x, S.y, S.z), li);
        const ub: Um = { art: 'wiege', t: 0.9, amp: 0.03, ph: 2, piv: v3(-0.5, 0.2, 0.1), ax: v3(1, 0, 0) }, g2 = arm([v3(-0.46, 0.14, 0.08), v3(-0.8, -0.04, 0.26), v3(-0.66, -0.16, 0.56)], ub); tl(oval(0.16, 0.09, 0.15, b.n(5, 2)).translate(g2.x + 0.03, g2.y - 0.01, g2.z + 0.06), { ...ha, um: ub }); for (const [g, a] of pingu(b, b.gross ? 3 : 1, '#ff5a6a').slice(0, b.gross ? 99 : 6)) tl(g.scale(0.3, 0.3, 0.3).rotateY(0.25).translate(g2.x + 0.04, g2.y + 0.05, g2.z + 0.08), { ...a, um: ub });
        // sein Schal: ein Stück Nordlicht
        const L: V[] = Array.from({ length: 12 }, (_, i) => { const a = (i / 11) * 6.6 + 0.9; return v3(Math.cos(a) * 0.72, 0.02 + 0.03 * Math.sin(a * 2), Math.sin(a) * 0.63); }); tl(vorhang(L, () => 0.17, b.n(46, 14), 0.02), an('boden2', '#fff')); tl(vorhang([v3(0.4, 0.05, 0.52), v3(-0.1, 0.0, 0.7), v3(-0.75, 0.28, 0.45), v3(-1.2, 0.62, 0.05), v3(-1.0, 1.12, -0.4), v3(-0.35, 1.32, -0.62), v3(0.3, 1.18, -0.7), v3(0.95, 1.28, -0.6), v3(1.45, 1.02, -0.35)], (t) => 0.17 + 0.5 * t * Math.sqrt(Math.max(0, 1 - t ** 5)), b.n(70, 22)), an('boden2', '#fff', undefined, { um: { art: 'schweb', t: 0.7, amp: 0.03 } }));
        b.funken({ n: 80, c: '#ffffff', c2: '#b8ffe8', art: 'fall', size: 1.5, r: 1.35 });
      },
    },
  },
});
