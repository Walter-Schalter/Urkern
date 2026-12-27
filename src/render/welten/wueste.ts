import * as THREE from 'three';
import { doppelt, F, familie, fuege, v3, vnoise, type Anstrich, type Bau, type G } from './kit';
import { ei, flach, glied, quader, schlauch, tuch } from './lava';

type P = THREE.Vector3; type Teil = { g: G; a: Anstrich };
const pol = (a: number, r: number, y = 0): P => v3(Math.cos(a) * r, y, Math.sin(a) * r);
const GOLD: Anstrich = { s: 'metall', c: '#ffd86a', c2: '#e07a2a' };
/** Palme mit gebogenem Stamm, Wedeln und Nüssen */
const palme = (b: Bau, h: number, bieg: number, dr = 0): Teil[] => {
  const k = v3(bieg * h, h, 0), n = b.n(8, 6), t = (g: G): G => g.rotateY(dr);
  return [{ g: t(schlauch([v3(0, -0.04, 0), v3(bieg * h * 0.25, h * 0.4, 0), v3(bieg * h * 0.62, h * 0.75, 0), k], (q) => h * (0.075 - 0.035 * q) * (1 + 0.12 * Math.sin(q * 60)), b.n(12, 5), b.n(7, 4))), a: { s: 'holz', c: '#e09a6a', c2: '#7a3a5a' } },
    { g: t(fuege(...Array.from({ length: n }, (_, i) => F.blatt(0.17, -0.75, b.gross ? 3 : 2).scale(h * 0.72, h * 0.72, h * 0.72).rotateX(1.05 + 0.25 * (i % 2)).rotateY((i / n) * 6.283).translate(k.x, k.y - 0.01, k.z)))), a: { s: 'laub', c: '#8af06a', c2: '#0f8a6a' } },
    { g: t(fuege(...[0, 2.1, 4.2].map((a) => F.kugel(h * 0.055, 1).translate(k.x + Math.cos(a) * h * 0.06, k.y - h * 0.05, Math.sin(a) * h * 0.06)))), a: { s: 'glanz', c: '#ffa04a', c2: '#a03a3a' } }];
};
/** Kamel, blickt nach +x, steht auf y = 0, etwa 1 hoch */
const kamel = (b: Bau, decke: string): Teil[] => {
  const d = b.n(4, 1), f: Anstrich = { s: 'fels', c: '#fff0c8', c2: '#e09a6a' };
  return [{ g: fuege(ei(v3(0, 0.52, 0), 0.36, 0.19, 0.17, d), ei(v3(0.02, 0.72, 0), 0.17, 0.2, 0.12, d), schlauch([v3(0.26, 0.52, 0), v3(0.46, 0.5, 0), v3(0.52, 0.72, 0), v3(0.55, 0.9, 0)], (t) => 0.1 - 0.04 * t, b.n(8, 4), b.n(7, 4)), ei(v3(0.63, 0.93, 0), 0.14, 0.075, 0.07, d), ...[-0.22, 0.22].flatMap((x) => [-0.09, 0.09].map((z) => glied(v3(x + (z > 0 ? 0.08 : -0.06), 0, z), v3(x, 0.5, z), 0.04, 0.06, 5))), schlauch([v3(-0.34, 0.55, 0), v3(-0.44, 0.45, 0), v3(-0.44, 0.3, 0)], () => 0.02, 4, 4)), a: f },
    { g: fuege(ei(v3(0.01, 0.6, 0), 0.2, 0.17, 0.185, d)), a: { s: 'stoff', c: decke, c2: '#ffe08a' } }, { g: ei(v3(-0.02, 0.88, 0), 0.1, 0.07, 0.1, 1), a: { s: 'stoff', c: '#ffffff', c2: decke } }];
};
const stern = (b: Bau, o: P, g: number, c = '#fff2b0'): void => { b.teil(F.stern(4, 0.28, 0.02).scale(g, g, 1).translate(o.x, o.y, o.z), { s: 'licht', c, c2: '#ffd06a', um: { art: 'puls', t: 1.4, amp: 0.25, ph: o.x * 9 + o.y * 5, piv: o } }); };

/** Wüste: Sand mit Rippeln, Schichtfels, Salz, Gips. Zweiter Stoff: Panzer, Glas und Sonne */
export default familie({
  hoehe: `if(v<1.5) return .03*n3(p*16.); if(v>2.5&&v<3.5) return .05*smoothstep(.0,.25,abs(fract(p.y*6.+n3(p*2.2)*1.1)-.5))+.03*f3(p*9.); if(v>3.5&&v<4.5) return .03*(1.-smoothstep(.0,.09,vor(vec3(p.x*4.4,.5,p.z*4.4)).y)); if(v>6.5&&v<7.5) return .03*sin(length(p)*46.+n3(p*5.)*3.); if(v>9.5&&v<10.5) return .012*n3(p*20.);
    return .022*sin((p.x+p.y*1.4)*24.+n3(p*2.6)*9.+p.z*8.)+.012*n3(p*22.);`,
  boden: `if(v<1.5){ float a=.5+.5*cos(atan(p.z,p.x)*15.); base=mix(uB,uA,smoothstep(.05,.9,a)); base=mix(base,uC,smoothstep(.86,1.,a)*.6); base*=.85+.25*n3(p*12.); gl=.35; }
    else if(v>2.5&&v<3.5){ float y=p.y*6.+n3(p*2.2)*1.1,i=floor(y),f=fract(y),h=h11(i*3.7+2.); vec3 c=h<.3?uA:h<.55?uB:h<.8?uC:uD; float h2=h11((i+1.)*3.7+2.); vec3 c2=h2<.3?uA:h2<.55?uB:h2<.8?uC:uD; base=mix(c,c2,smoothstep(.82,1.,f))*(.75+.45*f3(p*7.)); gl=.1; }
    else if(v>3.5&&v<4.5){ vec3 w=vor(vec3(p.x*4.4,.5,p.z*4.4)); float k=1.-smoothstep(.03,.12,w.y),o=smoothstep(.02,.05,p.y+.02); vec3 hi=mix(uB,uC,smoothstep(-.9,.9,p.z+.3*p.x)); hi=mix(hi,uD,smoothstep(.45,.7,n3(vec3(p.x*2.2+uT*.05,1.,p.z*5.)))*.55); base=mix(mix(uC,uA,.5+.5*sin(p.y*40.+n3(p*4.)*3.)),mix(hi,uA,k),o); em=hi*o*(1.-k)*.22; gl=o*(1.-k)*.9+.1; }
    else if(v>6.5&&v<7.5){ float R=length(p),b2=.5+.5*sin(R*46.+n3(p*5.)*3.); base=mix(uC,uB,smoothstep(.25,.8,R)); base=mix(base,uA,smoothstep(.75,1.15,R)); base*=.82+.25*b2; em=uD*(1.-smoothstep(.2,.75,R))*.9+vec3(1.,.85,.9)*smoothstep(.86,.95,n3(p*26.))*.6; gl=.7; }
    else if(v>9.5&&v<10.5){ float g=smoothstep(.66,.74,n3(p*17.)); base=mix(uB,uA,f3(p*4.)); base=mix(base,uC,g*.9); em=uA*pow(1.-nv,2.)*.5; gl=1.; me=.2; }
    else if(v>10.5){ float ri=.5+.5*sin((p.x+p.y*1.4)*24.+n3(p*2.6)*9.+p.z*8.),na=1.-smoothstep(-.30,.16,p.y+.22*(n3(p*3.)-.5)); base=mix(uB,uA,.35+.65*ri); base=mix(base,mix(uC,uC*.35,smoothstep(.1,-.5,p.y)),na); vec3 w=vor(p*6.); float st=1.-smoothstep(.05,.13,w.x); em=mix(vec3(1.,.9,.6),vec3(.7,.9,1.),fract(w.z*9.))*st*na*(.7+.4*sin(uT*2.+w.z*30.))+uD*na*smoothstep(.5,.7,f3(p*3.4))*.55; gl=.2+.4*na; }
    else { float ri=.5+.5*sin((p.x+p.y*1.4)*24.+n3(p*2.6)*9.+p.z*8.),h=f3(p*1.9+v); base=mix(uB,uA,smoothstep(.25,.75,h*.8+ri*.3)); base=mix(base,uC,smoothstep(.0,.09,abs(h-.48))<.5?.35:0.); base=mix(base,uD,(1.-smoothstep(-.75,-.1,p.y))*(v>4.5&&v<5.5?.45:.8)); gl=.12; em=uA*smoothstep(.93,.97,n3(p*34.))*.5; }`,
  boden2: `if(v<6.5){ float f=pow(1.-nv,1.6),w=n3(p*7.); base=mix(uD*.55,uD,w); vec3 z=vor(p*8.); em=uC*(f*.95+(1.-smoothstep(.08,.16,z.x))*step(.55,z.z)*(.6+.3*sin(uT*2.+z.z*20.))); gl=1.; me=.15; }
    else if(v<8.5){ vec3 d=normalize(transpose(vRot)*(vW-cameraPosition)); float t=max(-dot(p.xz,d.xz)/max(dot(d.xz,d.xz),1e-3),0.); vec3 P=p+d*t; float o=length(P.xz),u=p.y<0.?1.:0.; vec3 g;
      if(u>.5){ g=mix(uD*1.6,uD*.45,smoothstep(-.9,-.1,P.y)); vec3 z=vor(vec3(P.xy*7.,P.z*2.)); g+=vec3(.9,.95,1.)*(1.-smoothstep(.06,.13,z.x))*step(.35,z.z)*(.6+.4*sin(uT*2.+z.z*40.)); vec3 m=vec3(-.12,-.42,.1); float a=length(cross(m-p,d)),b2=length(cross(m+vec3(.06,.04,0.)-p,d)); g+=vec3(1.,.93,.7)*(1.-smoothstep(.115,.125,a))*smoothstep(.10,.115,b2); }
      else { g=mix(vec3(1.,.72,.55),uC,smoothstep(.3,1.,P.y)); float a=length(cross(vec3(.1,.78,0.)-p,d)); g=mix(g,vec3(1.,.95,.6),1.-smoothstep(.12,.14,a)); g+=vec3(1.,.8,.4)*exp(-a*a*30.)*.35; }
      float dn=u>.5?max(-.46-.68*o-P.y,-.90-p.y):max(.36+.30*o-P.y,.54-p.y),s=smoothstep(-.008,.008,dn),st=(1.-smoothstep(.018,.03,o))*step(P.y,.5)*step(-.6,P.y); float q=n3(p*24.); vec3 sa=mix(uB,uA,.45+.4*q+.25*sin(dn*60.+n3(p*4.)*4.)); base=mix(g,sa,max(s,st)); em=base*.18+uA*st*.35; glow=.35; gl=1.; }
    else { float w=f3(p*3.+vec3(0.,uT*.1,0.)); base=mix(vec3(1.,.62,.12),vec3(1.,.93,.5),smoothstep(.3,.65,w)); em=vec3(1.,.5,.1)*pow(1.-nv,2.)*.5; glow=.85; }`,
  welten: {
    kaktuskugel: {
      f: ['#5ae07a', '#0f7a6a', '#d8ff8a', '#ff7ab8'], v: 1, bau: (b) => {
        b.neig = 0.18; b.tempo = 0.24; const R = (v: P): number => (0.94 + 0.075 * Math.cos(Math.atan2(v.z, v.x) * 15) * Math.sqrt(Math.max(0, 1 - v.y * v.y))) * (1 - 0.1 * v.y * v.y); b.koerper(R, 27); const ro: Anstrich = { s: 'glanz', c: '#ff8ac8', c2: '#ffe0f0' };
        // Dornenbüschel auf jeder Rippe
        for (let i = 0; i < 15; i++) for (let j = 0; j < b.n(6, 3); j++) { const a = (i / 15) * 6.2832, e = -1.0 + (j + 0.5 * (i % 2)) * (2.1 / b.n(6, 3)), d = v3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)); for (let q = 0; q < (b.gross ? 4 : 2); q++) { const w = q * 1.571 + i; b.teil(b.auf(F.kegel(0.016, q ? 0.17 : 0.24, 4).rotateX(q ? 0.75 : 0).rotateY(w), d, 1, 0.01), { s: 'glanz', c: '#fff6c8', c2: '#ffb04a' }); } }
        // Blütenkranz am Scheitel
        const bluete = (d: P, g: number, m: number, c: Anstrich, tief = 0.02): void => { for (let q = 0; q < 2; q++) b.teil(b.auf(fuege(...Array.from({ length: m }, (_, i) => F.blatt(0.24, 0.45, b.gross ? 3 : 2).scale(1 - q * 0.3, 1 - q * 0.3, 1 - q * 0.3).rotateX(0.95 - q * 0.5).rotateY(((i + q * 0.5) / m) * 6.283))), d, g, tief), q ? { ...c, c: '#ffd0ec' } : c); b.teil(b.auf(F.kugel(0.2, 1), d, g, tief - 0.06 * g), { s: 'licht', c: '#fff27a', c2: '#ffb02a' }); };
        bluete(v3(0, 1, 0), 0.52, 9, ro); for (let i = 0; i < 6; i++) { const a = i * 1.047; bluete(v3(Math.cos(a) * 0.62, 1, Math.sin(a) * 0.62), 0.24, 6, i % 2 ? { s: 'glanz', c: '#ffb04a', c2: '#fff0a0' } : ro); }
        // Kindel: kleine Kugeln mit eigener Blüte
        for (const [d, g] of [[v3(-0.9, 0.35, 0.5), 0.3], [v3(0.85, -0.1, 0.65), 0.36], [v3(-0.3, -0.75, 0.75), 0.27], [v3(0.5, 0.1, -1), 0.33], [v3(-0.8, -0.3, -0.6), 0.28]] as const) { b.teil(b.auf(F.knolle(b.n(11, 5), (v) => 1 + 0.09 * Math.cos(Math.atan2(v.z, v.x) * 9) * Math.sqrt(Math.max(0, 1 - v.y * v.y))), d, g, -g * 0.55), { s: 'glanz', c: '#8af08a', c2: '#d8ffa0' }); bluete(d, g * 0.62, 6, { s: 'glanz', c: '#ffc04a', c2: '#fff0a0' }, -g * 1.5); for (let q = 0; q < 7; q++) { const n = d.clone().normalize(), o = b.punkt(d, g * 0.55), s = v3(Math.sin(q * 2.4), Math.cos(q * 1.7), Math.cos(q * 2.4)).normalize().addScaledVector(n, 0.5).normalize(); b.teil(F.stelle(F.kegel(0.013, 0.13, 4), o.addScaledVector(s, g * 0.98), s), { s: 'glanz', c: '#fff6c8', c2: '#ffb04a' }); } }
        // Hummel auf Rundflug
        const h = { r: 1.42, size: 0.13, t: 0.8, neig: 0.5 }; b.mond(ei(v3(0, 0, 0), 0.7, 0.72, 1, b.n(5, 2)), { s: 'streifen', c: '#ffd83a', c2: '#3a1a4a' }, h); b.mond(fuege(...[-1, 1].map((s) => F.blatt(0.3, 0, 2).scale(1.2, 1.2, 1.2).rotateZ(-s * 0.9).translate(0, 0.5, 0))), { s: 'licht', c: '#e8ffff', c2: '#8ae0ff' }, h);
        b.funken({ n: 20, c: '#fff2a0', c2: '#ffb0dc', art: 'glueh', size: 1.1, r: 1.25 });
      },
    },
    palmenteller: {
      f: ['#ffe08a', '#ffa85a', '#fff2c0', '#c85a7a'], v: 2, bau: (b) => {
        b.neig = 0.08; b.kipp = 0.48; b.tempo = 0.22; const k = vnoise(7), n = b.n(60, 24), h = (a: number): number => 0.2 + 0.14 * k(Math.cos(a) * 2, Math.sin(a) * 2, 1);
        // Teller aus Sand mit Dünenrand
        const pr = (a: number): THREE.CatmullRomCurve3 => new THREE.CatmullRomCurve3([v3(0.01, -0.62, 0), v3(0.42, -0.56, 0), v3(0.92, -0.32, 0), v3(1.28, 0.0, 0), v3(1.16, h(a), 0), v3(0.92, 0.12, 0), v3(0.7, -0.02, 0), v3(0.5, -0.12, 0)]);
        b.teil(tuch((u, w) => { const a = -u * 6.2832, q = pr(a).getPoint(w), f = 1 + 0.07 * k(Math.cos(a) * 1.7, q.y * 2, Math.sin(a) * 1.7); return v3(Math.cos(a) * q.x * f, q.y, Math.sin(a) * q.x * f); }, n, b.n(24, 10)), { s: 'boden' });
        b.teil(F.dreh([[0.78, 0.015], [0.4, 0.025], [0.001, 0.03]], n), { s: 'wasser', c: '#a0fff0', c2: '#0aa8c8' }); b.teil(F.reif(0.735, 0.03, n).scale(1, 0.4, 1).translate(0, 0.02, 0), { s: 'licht', c: '#ffffff', c2: '#c8fff8' });
        const st = (t: Teil[], o: P): void => { for (const x of t) b.teil(x.g.translate(o.x, o.y, o.z), x.a); };
        st(palme(b, 1.0, 0.32, 0.5), v3(-0.62, 0.05, -0.42)); st(palme(b, 0.78, 0.3, 3.6), v3(-0.82, 0.08, -0.18)); st(palme(b, 0.72, 0.42, 5.2), v3(-0.45, 0.05, -0.68)); st(palme(b, 0.62, 0.35, 2.7), v3(0.86, 0.1, 0.3)); st(palme(b, 0.45, 0.3, 1), v3(0.95, 0.12, 0.02));
        // Zelt mit Streifen, Lagerfeuer, Boot auf dem Wasser
        const z = v3(0.56, 0.1, -0.62); for (let i = 0; i < 8; i++) { const a = i * 0.7854, c = pol(a, 0.32), d = pol(a + 0.7854, 0.32); b.teil(doppelt(F.netz([0, 0.52, 0, c.x, 0.14, c.z, d.x, 0.14, d.z], [0, 2, 1])).translate(z.x, z.y, z.z), { s: 'stoff', c: i % 2 ? '#ffffff' : '#ff4a7a', c2: i % 2 ? '#ffe0d0' : '#ff8a9a' }); b.teil(doppelt(F.netz([c.x, 0.14, c.z, c.x * 0.94, -0.1, c.z * 0.94, d.x, 0.14, d.z, d.x * 0.94, -0.1, d.z * 0.94], [0, 2, 1, 1, 2, 3])).translate(z.x, z.y, z.z), { s: 'stoff', c: i % 2 ? '#ff4a7a' : '#ffffff', c2: i % 2 ? '#ff8a9a' : '#ffe0d0' }); }
        b.teil(F.kugel(0.045, 2).translate(z.x, z.y + 0.55, z.z), GOLD); b.teil(F.kegel(0.075, 0.2, 6).translate(0.12, 0.14, 0.9), { s: 'licht', c: '#ffe06a', c2: '#ff5a2a', um: { art: 'puls', t: 3, amp: 0.2, piv: v3(0.12, 0.14, 0.9) } });
        const bo = { art: 'wiege' as const, t: 1.2, amp: 0.1, piv: v3(0.05, 0.05, 0.12), ax: v3(1, 0, 0.4) }; b.teil(ei(v3(0.05, 0.06, 0.12), 0.2, 0.055, 0.085, b.n(4, 2)), { s: 'holz', c: '#ff8a5a', c2: '#8a2a5a', um: bo }); b.teil(doppelt(F.netz([0.05, 0.1, 0.12, 0.05, 0.48, 0.12, 0.27, 0.16, 0.12], [0, 2, 1])), { s: 'stoff', c: '#ffffff', c2: '#ffd0e0', um: bo });
        b.funken({ n: 20, c: '#fff2b0', c2: '#8afff0', art: 'glueh', size: 1.1, r: 1.1 });
      },
    },
    felsentor: {
      f: ['#ff8a5a', '#c83a4a', '#ffd8a0', '#7a3a8a'], v: 3, bau: (b) => {
        b.neig = 0.04; b.kipp = 0.22; b.tempo = 0.2; const k = vnoise(19), n = b.n(40, 18);
        // Tafelsockel, der Bogen, Felsnadeln
        b.teil(tuch((u, w) => { const a = -u * 6.2832, pr: [number, number][] = [[0.02, -1.32], [0.3, -1.2], [0.62, -0.95], [0.9, -0.76], [1.22, -0.68], [1.26, -0.5], [0.9, -0.46], [0.01, -0.44]], x = w * 7, i = Math.min(6, Math.floor(x)), f = x - i, R = pr[i]![0] + (pr[i + 1]![0] - pr[i]![0]) * f, y = pr[i]![1] + (pr[i + 1]![1] - pr[i]![1]) * f, g = 1 + 0.13 * k(Math.cos(a) * 2.4, y * 4, Math.sin(a) * 2.4); return v3(Math.cos(a) * R * g, y, Math.sin(a) * R * g * 0.86); }, n, b.n(28, 14)), { s: 'boden' });
        b.teil(schlauch([v3(-0.82, -0.62, 0.04), v3(-0.8, -0.1, 0), v3(-0.62, 0.5, -0.04), v3(-0.1, 0.86, 0), v3(0.45, 0.72, 0.04), v3(0.72, 0.2, 0), v3(0.7, -0.25, -0.02), v3(0.78, -0.62, 0)], (t) => 0.27 - 0.1 * Math.sin(t * 3.14) + 0.05 * k(t * 9, 1, 2), b.n(54, 24), b.n(16, 8)), { s: 'boden' });
        for (const [x, z, h, r] of [[0.95, 0.42, 0.62, 0.12], [-0.45, 0.62, 0.4, 0.1], [0.3, -0.62, 0.8, 0.13], [-1.0, -0.4, 0.5, 0.1]] as const) { b.teil(F.dreh([[r, -0.5], [r * 0.8, -0.5 + h * 0.3], [r * 0.95, -0.5 + h * 0.45], [r * 0.6, -0.5 + h * 0.7], [r * 0.5, -0.5 + h * 0.8]], b.n(12, 7)).translate(x, 0, z), { s: 'boden' }); b.teil(F.knolle(b.n(3, 1), (v) => 1 + 0.2 * k(v.x * 2 + x, v.y * 2, v.z * 2)).scale(r * 1.25, r * 0.75, r * 1.2).translate(x, -0.5 + h * 0.92, z), { s: 'fels', c: '#ffc08a', c2: '#c84a5a' }); }
        // Sonne im Tor
        const um = { art: 'puls' as const, t: 1.3, amp: 0.04, piv: v3(-0.05, 0.1, 0) }; b.teil(F.kugel(0.3, b.n(8, 4)).translate(-0.05, 0.1, 0), { s: 'licht', c: '#fff0a0', c2: '#ff9a3a', um }); for (let i = 0; i < 12; i++) { const a = i * 0.5236; b.teil(F.stelle(F.kegel(0.032, i % 2 ? 0.1 : 0.16, 4), v3(-0.05 + Math.cos(a) * 0.35, 0.1 + Math.sin(a) * 0.35, 0), v3(Math.cos(a), Math.sin(a), 0)), { s: 'licht', c: '#ffe07a', c2: '#ff7a3a', um: { art: 'dreh', t: 0.3, piv: v3(-0.05, 0.1, 0), ax: v3(0, 0, 1) } }); }
        // Armkakteen und Büsche
        for (const [x, z, h] of [[-0.12, 0.72, 0.42], [0.55, 0.55, 0.32], [-0.75, 0.45, 0.28]] as const) { const g: Anstrich = { s: 'laub', c: '#5af0a0', c2: '#0a6a6a' }; b.teil(fuege(F.stab(h * 0.13, h * 0.75).translate(0, h * 0.48, 0), schlauch([v3(0, h * 0.4, 0), v3(h * 0.34, h * 0.4, 0), v3(h * 0.36, h * 0.78, 0)], () => h * 0.09, 7, 6), schlauch([v3(0, h * 0.55, 0), v3(-h * 0.3, h * 0.55, 0), v3(-h * 0.32, h * 0.88, 0)], () => h * 0.08, 7, 6), F.kugel(h * 0.09, 1).translate(h * 0.36, h * 0.78, 0), F.kugel(h * 0.08, 1).translate(-h * 0.32, h * 0.88, 0)).translate(x, -0.47, z), g); b.teil(F.kugel(h * 0.08, 1).translate(x, -0.47 + h * 1.0, z), { s: 'glanz', c: '#ff7ab8', c2: '#ffe0f0' }); }
        b.funken({ n: 22, c: '#ffe0a0', c2: '#ffa08a', art: 'kreis', size: 0.9, r: 1.15 });
      },
    },
    salzspiegel: {
      f: ['#ffffff', '#ff8ac8', '#8a7af0', '#7af0ff'], v: 4, bau: (b) => {
        b.neig = 0.1; b.kipp = 0.4; b.tempo = 0.2;
        // sechseckige Salzplatte mit Sockelschichten
        for (const [r, y, h] of [[1.3, -0.14, 0.2], [1.06, -0.3, 0.17], [0.78, -0.46, 0.17], [0.48, -0.62, 0.17]] as const) b.teil(flach(F.zyl(r * 0.94, r, h, 6)).translate(0, y, 0), { s: 'boden' });
        for (let i = 0; i < 6; i++) { const a = i * 1.047, c = v3(Math.sin(a) * 1.24, 0.05, Math.cos(a) * 1.24), d = v3(Math.sin(a + 1.047) * 1.24, 0.05, Math.cos(a + 1.047) * 1.24); b.teil(glied(c, d, 0.05, 0.05, 5), { s: 'kristall', c: '#ffffff', c2: '#ffb0e0' }); for (let j = 0; j < 4; j++) { const h = 0.12 + 0.24 * b.z.next(); b.teil(F.stelle(quader(h * 0.45, h * 1.5, h * 0.45, 0.012), c.clone().lerp(d, 0.08 * j - 0.1), v3(c.x * 0.35 + b.z.range(-0.3, 0.3), 1, c.z * 0.35 + b.z.range(-0.3, 0.3))), { s: 'kristall', c: j % 2 ? '#ffffff' : '#ffd0f0', c2: j % 2 ? '#a08aff' : '#ff7ac0', glow: 0.1 }); } }
        // Flamingos: S-Hals, ein Bein angezogen, mit hellen Ringen im Wasser
        const flamingo = (x: number, z: number, s: number, dr: number, art: number): void => { const t = (g: G): G => g.scale(s, s, s).rotateY(dr).translate(x, 0.055, z), ro: Anstrich = { s: 'glanz', c: '#ff5a9a', c2: '#ffc0dc' }, um = { art: 'wiege' as const, t: 0.9, amp: 0.035, ph: x * 5, piv: v3(x, 0.1, z), ax: v3(0, 0, 1) }, p = (g: G, a: Anstrich): void => { b.teil(t(g), { ...a, um }); };
          p(ei(v3(0, 0.62, 0), 0.24, 0.17, 0.15, b.n(6, 3)).rotateZ(0.12).translate(0.07, 0, 0), ro); for (const q of [-1, 1]) p(F.blatt(0.26, 0.15, 3).scale(0.38, 0.38, 0.38).rotateZ(Math.PI / 2 + 0.25).rotateX(q * 0.3).translate(0.12, 0.66, q * 0.13), { s: 'glanz', c: '#ff8ab8', c2: '#ff3a7a' });
          const hals = art ? [v3(-0.14, 0.66, 0), v3(-0.36, 0.76, 0), v3(-0.3, 1.0, 0), v3(-0.18, 1.18, 0), v3(-0.34, 1.32, 0)] : [v3(-0.14, 0.66, 0), v3(-0.38, 0.72, 0), v3(-0.44, 0.45, 0), v3(-0.46, 0.22, 0)], e = hals[hals.length - 1]!; p(schlauch(hals, (q) => 0.062 - 0.024 * q, b.n(18, 9), b.n(8, 5)), ro);
          const ko = art ? v3(-0.38, 1.33, 0) : e; p(ei(ko, 0.075, 0.06, 0.055, 3), ro); p(schlauch(art ? [v3(-0.42, 1.33, 0), v3(-0.52, 1.31, 0), v3(-0.55, 1.22, 0)] : [v3(-0.47, 0.19, 0), v3(-0.48, 0.1, 0), v3(-0.42, 0.05, 0)], (q) => 0.034 - 0.026 * q, 7, 6), { s: 'glanz', c: '#3a1a4a', c2: '#ffe0a0' }); for (const q of [-1, 1]) p(F.kugel(0.014, 1).translate(ko.x - 0.02, ko.y + 0.015, q * 0.052), { s: 'glanz', c: '#1a0a2a' });
          p(schlauch([v3(0.05, 0.52, 0.03), v3(0.02, 0.28, 0.03), v3(0.05, 0, 0.03)], () => 0.017, 6, 5), { s: 'glanz', c: '#ff7aa0', c2: '#ffb0a0' }); p(schlauch(art ? [v3(0.08, 0.52, -0.04), v3(-0.08, 0.32, -0.04), v3(0.12, 0.3, -0.04)] : [v3(0.08, 0.52, -0.04), v3(0.1, 0.28, -0.04), v3(0.07, 0, -0.04)], () => 0.017, 7, 5), { s: 'glanz', c: '#ff7aa0', c2: '#ffb0a0' });
          b.teil(F.reif(0.13 * s, 0.01, b.n(20, 10)).translate(x + 0.05 * s, 0.075, z), { s: 'licht', c: '#ffffff', c2: '#ffd0f0', um: { art: 'puls', t: 1.6, amp: 0.4, ph: x * 7, piv: v3(x, 0.075, z) } }); };
        flamingo(0.1, 0.1, 0.98, 0.25, 1); flamingo(-0.55, 0.5, 0.72, -0.3, 0); flamingo(0.68, -0.35, 0.68, 2.6, 1); flamingo(-0.5, -0.5, 0.6, 0.9, 1);
        b.mond(F.kugel(1, b.n(6, 3)), { s: 'licht', c: '#fff0c8', c2: '#ff9ac0' }, { r: 1.45, size: 0.14, t: 0.3, neig: 0.7, ph: 0.6 }); b.funken({ n: 26, c: '#ffffff', c2: '#ffb0f0', art: 'glueh', size: 1.3, r: 1.2 });
      },
    },
    karawane: {
      f: ['#ffd06a', '#f07a3a', '#fff0b0', '#a03a8a'], v: 5, bau: (b) => {
        b.neig = 0.28; b.kipp = 0.18; b.tempo = 0.1; b.luft = ['#ffb86a', 0.5]; const k = vnoise(27);
        // Dünenkämme überall, nur der Karawanenweg am Äquator bleibt eben
        b.koerper((v) => { const w = Math.min(1, Math.max(0, (Math.abs(v.y) - 0.16) * 5)), n = 1 - Math.abs(k(v.x * 1.9 + v.y, v.y * 3, v.z * 1.9)), g = Math.max(0, n - 0.55); return 0.86 + w * (0.42 * g - 0.03); }, 26);
        const C = ['#ff3a6a', '#2ac8d8', '#8a4af0', '#3ad07a', '#ff8a2a'], m = 5; for (let i = 0; i < m; i++) { const a = 1.0 + i * 0.5, um = { art: 'dreh' as const, t: -0.13 }; for (const t of kamel(b, C[i]!)) b.teil(b.auf(t.g, pol(a, 1), 0.46 - 0.02 * i, 0.012, Math.PI / 2 - a), { ...t.a, um }); if (i) b.teil(b.auf(schlauch([v3(0.1, 0.62, 0), v3(0.62, 0.42, 0), v3(1.0, 0.5, 0)], () => 0.012, 8, 4), pol(a, 1), 0.46, 0.012, Math.PI / 2 - a), { s: 'stoff', c: '#ffffff', um }); }
        // hinter ihnen Zelte, eine Palmengruppe und Ruhe
        for (const a of [4.3, 4.75, 5.1]) for (let i = 0; i < 6; i++) b.teil(b.auf(F.platte([[-0.115, 0], [0.115, 0], [0, 0.3]], 0.01).rotateX(-0.62).translate(0, 0, 0.19).rotateY(i * 1.047), pol(a, 1, 0.06 * Math.sin(a * 9)), 1, 0.01), { s: 'stoff', c: i % 2 ? '#ffffff' : '#2ab8c8', c2: i % 2 ? '#ffe0c0' : '#8af0f0' }); for (const [a, y, h] of [[3.75, 0.1, 0.42], [3.95, -0.08, 0.34], [5.5, 0.05, 0.4]] as const) for (const t of palme(b, h, 0.3, a)) b.teil(b.auf(t.g, pol(a, 1, y), 1, 0.01), t.a);
        b.mond(F.kugel(1, b.n(7, 3)), { s: 'licht', c: '#fff2a8', c2: '#ffa03a' }, { r: 1.55, size: 0.17, t: 0.35, neig: 0.5 }); b.mond(F.kugel(1, b.n(5, 2)), { s: 'fels', c: '#d8c0ff', c2: '#6a4ab0' }, { r: 1.55, size: 0.1, t: 0.35, neig: 0.5, ph: 3.14 });
        b.funken({ n: 30, c: '#ffe0a0', c2: '#ffb06a', art: 'kreis', size: 0.8, r: 1.0 });
      },
    },
    skorpion: {
      f: ['#ffc86a', '#e0603a', '#3affe0', '#3a1a9a'], v: 6, bau: (b) => {
        b.neig = 0.05; b.kipp = 0.32; b.tempo = 0.22; const k = vnoise(33), PA: Anstrich = { s: 'boden2' }, d = b.n(8, 3), ho = 0.12;
        // Felsplatte im Sand
        b.teil(F.knolle(b.n(15, 6), (v) => (1 + 0.12 * k(v.x * 2.4, v.y * 2.4, v.z * 2.4)) * (v.y > 0 ? 1 - 0.45 * v.y : 1)).scale(1.15, 0.52, 0.95).translate(0.05, -0.72, 0), { s: 'boden' });
        // Leib aus Platten, nach hinten schmaler
        b.teil(ei(v3(-0.52, ho, 0), 0.34, 0.19, 0.32, d), PA); for (let i = 0; i < 6; i++) b.teil(ei(v3(-0.26 + i * 0.165, ho + 0.02 - i * 0.004, 0), 0.15, 0.21 - i * 0.012, 0.37 - i * 0.032 + (i < 2 ? 0.02 * i : 0), d), PA);
        // Schwanz bäumt sich auf und zielt nach vorn
        const c = new THREE.CatmullRomCurve3([v3(0.66, 0.1, 0), v3(1.0, 0.28, 0), v3(1.16, 0.72, 0), v3(0.9, 1.14, 0), v3(0.42, 1.26, 0), v3(0.02, 1.08, 0)]), um = { art: 'wiege' as const, t: 1.1, amp: 0.05, piv: v3(0.66, 0.1, 0), ax: v3(0, 0, 1) }, m = 7;
        for (let i = 0; i < m; i++) { const p = c.getPointAt((i + 0.4) / m), t = c.getTangentAt((i + 0.4) / m); b.teil(F.stelle(ei(v3(0, 0, 0), 0.155 - i * 0.008, 0.19, 0.155 - i * 0.008, b.n(6, 3)), p, t), { ...PA, um }); const o = v3(-t.y, t.x, 0).negate(); b.teil(F.stelle(F.kegel(0.04, 0.13, 5), p.clone().addScaledVector(o, 0.13), o), { s: 'licht', c: '#8afff0', c2: '#2ac8ff', um }); }
        const e = c.getPointAt(1); b.teil(ei(e.clone().add(v3(-0.06, -0.02, 0)), 0.2, 0.16, 0.16, b.n(7, 3)), { s: 'licht', c: '#c0ffa0', c2: '#2affb0', um }); b.teil(schlauch([e.clone().add(v3(-0.2, -0.05, 0)), e.clone().add(v3(-0.36, -0.12, 0)), e.clone().add(v3(-0.4, -0.32, 0))], (t) => 0.075 * (1 - t) + 0.003, b.n(10, 5), 7), { s: 'glanz', c: '#ffffff', c2: '#8affd0', um });
        for (const s of [-1, 1]) {
          // Scheren
          const w = { art: 'wiege' as const, t: 0.9, amp: 0.08, ph: s, piv: v3(-0.6, ho, s * 0.25), ax: v3(0, 1, 0) }; b.teil(schlauch([v3(-0.62, ho, s * 0.22), v3(-0.72, ho + 0.04, s * 0.58), v3(-1.0, ho + 0.05, s * 0.72)], (t) => 0.09 - 0.02 * Math.sin(t * 9), b.n(12, 6), 7), { ...PA, um: w }); b.teil(ei(v3(-1.14, ho + 0.05, s * 0.68), 0.22, 0.14, 0.16, b.n(7, 3)), { ...PA, um: w });
          for (const q of [-1, 1]) b.teil(schlauch([v3(-1.24, ho + 0.05, s * 0.66 + q * 0.09), v3(-1.42, ho + 0.05, s * 0.6 + q * 0.16), v3(-1.62, ho + 0.05, s * 0.52 + q * 0.03)], (t) => 0.085 * (1 - t) + 0.008, b.n(10, 5), 7), { ...PA, um: { art: 'wiege', t: 1.4, amp: 0.13 * q, ph: s * 2, piv: v3(-1.24, ho, s * 0.66), ax: v3(0, 1, 0) } });
          for (let i = 0; i < 4; i++) { const x = -0.42 + i * 0.2, y = -0.42 - 0.04 * Math.abs(i - 1.5); b.teil(schlauch([v3(x, ho - 0.03, s * 0.24), v3(x + (i - 1.3) * 0.12, ho + 0.22, s * 0.62), v3(x + (i - 1.3) * 0.2, y * 0.5, s * 0.84), v3(x + (i - 1.3) * 0.26, y + 0.04, s * 0.92)], (t) => 0.05 * (1.15 - t), b.n(12, 6), 6), { ...PA, um: { art: 'wiege', t: 1.8, amp: 0.05, ph: i * 1.6 + s, piv: v3(x, ho, s * 0.24), ax: v3(0, 1, 0) } }); }
          for (const [x, z] of [[-0.8, 0.09], [-0.74, 0.17]] as const) b.teil(F.kugel(0.036, 2).translate(x, ho + 0.13, s * z), { s: 'licht', c: '#fff27a', c2: '#ff9a2a' });
        }
        for (const [x, z, h] of [[0.75, 0.55, 0.32], [0.6, -0.6, 0.26]] as const) b.teil(fuege(F.stab(h * 0.14, h * 0.7).translate(0, h * 0.4, 0), schlauch([v3(0, h * 0.35, 0), v3(h * 0.34, h * 0.35, 0), v3(h * 0.35, h * 0.7, 0)], () => h * 0.09, 6, 5)).translate(x, -0.45, z), { s: 'laub', c: '#5af08a', c2: '#0a6a6a' });
        b.funken({ n: 28, c: '#8afff0', c2: '#ffd08a', art: 'glueh', size: 1.2, r: 1.2 });
      },
    },
    wuestenrose: {
      f: ['#fff4e0', '#ff9a8a', '#c83a7a', '#ff6a8a'], v: 7, bau: (b) => {
        b.neig = 0.2; b.kipp = 0.3; b.tempo = 0.2; b.luft = ['#ff9ab0', 0.3]; const z = b.z, K: Anstrich = { s: 'boden' };
        // Gipsscheiben: jede steht auf der Kante und zeigt nach außen, große nach oben offen
        const scheibe = (d: P, r: number, dr: number, ab: number): void => { const n = b.n(18, 9), g = F.dreh([[0.001, -0.075 * r - 0.02], [r * 0.7, -0.06 * r - 0.012], [r, 0], [r * 0.7, 0.06 * r + 0.012], [0.001, 0.075 * r + 0.02]], n).rotateX(Math.PI / 2).rotateY(dr); b.teil(F.stelle(g, d.clone().normalize().multiplyScalar(ab), d), K); };
        scheibe(v3(0.1, 1, 0.1), 0.72, 0.3, 0.52); scheibe(v3(-0.15, 1, -0.1), 0.66, 1.9, 0.5); scheibe(v3(0.75, 0.6, 0.55), 0.6, 1.0, 0.5); scheibe(v3(-0.8, 0.5, 0.5), 0.62, 2.3, 0.5);
        b.orte(b.gross ? 34 : 22, undefined, 0.6).forEach((d, i) => scheibe(d, 0.34 + 0.24 * z.next(), i * 1.9 + z.next(), 0.5 + 0.16 * z.next())); b.teil(F.kugel(0.42, b.n(6, 3)), { s: 'licht', c: '#ffd0a0', c2: '#ff5a8a' });
        // Eidechse sonnt sich, Glitzersplitter
        const G1: Anstrich = { s: 'glanz', c: '#2af0d0', c2: '#2a6af0' }, T = (g: G): G => g.scale(1.15, 1.15, 1.15).rotateX(0.75).rotateZ(0.35).translate(-0.05, 0.62, 0.86); b.teil(T(fuege(ei(v3(0, 0, 0), 0.075, 0.05, 0.17, 3), ei(v3(0.02, 0.02, 0.23), 0.065, 0.045, 0.085, 3), schlauch([v3(0, 0, -0.13), v3(0.05, 0, -0.3), v3(-0.06, 0, -0.44), v3(0.04, 0, -0.56)], (t) => 0.045 * (1 - t) + 0.004, 12, 6), ...[-1, 1].flatMap((s) => [0.1, -0.1].map((q) => schlauch([v3(s * 0.05, 0, q), v3(s * 0.16, 0.01, q + 0.03), v3(s * 0.17, -0.02, q + 0.11)], () => 0.02, 5, 5))))), G1); b.teil(T(fuege(...[-1, 1].map((s) => F.kugel(0.02, 1).translate(0.02 + s * 0.05, 0.05, 0.25)))), { s: 'licht', c: '#fff27a', c2: '#ffb02a' });
        for (let i = 0; i < 9; i++) { const p = pol(i * 0.698, 1.42 + 0.14 * z.next(), z.range(-0.35, 0.35)); b.teil(F.stelle(F.dreh([[0.001, -0.02], [0.1, 0], [0.001, 0.02]], 8), p, v3(z.range(-1, 1), z.range(-1, 1), z.range(-1, 1))), { s: 'kristall', c: '#fff0e0', c2: '#ff8aa8', um: { art: 'dreh', t: 0.3 } }); }
        b.funken({ n: 40, c: '#ffffff', c2: '#ffb0c0', art: 'glueh', size: 1.5, r: 1.15 });
      },
    },
    sanduhr: {
      f: ['#ffe07a', '#f08a2a', '#5ad8ff', '#2a2aa0'], v: 8, bau: (b) => {
        b.neig = 0.22; b.kipp = 0.12; b.tempo = 0.26; const n = b.n(44, 20), pr: [number, number][] = [[0.46, -1.12], [0.62, -1.02], [0.7, -0.84], [0.68, -0.62], [0.54, -0.38], [0.3, -0.18], [0.11, -0.05], [0.09, 0]]; const sp = [...pr, ...pr.slice(0, -1).reverse().map(([x, y]) => [x, -y] as [number, number])], gl = new THREE.SplineCurve(sp.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(b.n(48, 24)).map((q) => [q.x, q.y] as [number, number]);
        b.teil(F.dreh(gl, n), { s: 'boden2' });
        const tk: Anstrich = { s: 'metall', c: '#4ae0d8', c2: '#1a5ab0' }; for (const s of [-1, 1]) { b.teil(flach(F.zyl(0.92, 0.92, 0.1, 8)).translate(0, s * 1.2 - 0.05, 0), tk); b.teil(flach(F.zyl(s > 0 ? 0.8 : 0.66, s > 0 ? 0.66 : 0.8, 0.1, 8)).translate(0, s * 1.3 - 0.05, 0), GOLD); b.teil(F.reif(0.5, 0.05, n).translate(0, s * 1.12, 0), GOLD); b.teil(F.reif(0.93, 0.03, 8).rotateY(0.3927).translate(0, s * 1.2, 0), GOLD); for (let i = 0; i < 8; i++) { const a = i * 0.7854 + 0.3927; b.teil(F.kugel(0.05, b.n(2, 1)).translate(Math.sin(a) * 0.87, s * 1.2, Math.cos(a) * 0.87), { s: 'licht', c: s > 0 ? '#fff0a0' : '#a0e0ff', c2: s > 0 ? '#ff9a3a' : '#5a6aff' }); } }
        b.teil(F.reif(0.11, 0.045, b.n(20, 10)), GOLD);
        // gedrehte Säulen
        for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; for (const q of [0, 3.14]) b.teil(schlauch(Array.from({ length: 13 }, (_, j) => pol(a, 0.8, -1.15 + (j / 12) * 2.3).add(pol(j * 1.05 + q, 0.035))), () => 0.034, b.n(36, 14), 6), q ? tk : GOLD); b.teil(F.kugel(0.08, 2).translate(...(pol(a, 0.8, 0).toArray() as [number, number, number])), { s: 'kristall', c: '#ff8ab0', c2: '#c01a6a' }); }
        // Sonne und Mond umkreisen sie
        b.mond(fuege(F.kugel(1, b.n(5, 2)), ...Array.from({ length: 8 }, (_, i) => F.stelle(F.kegel(0.24, 0.65, 4), v3(Math.cos(i * 0.785) * 1.1, Math.sin(i * 0.785) * 1.1, 0), v3(Math.cos(i * 0.785), Math.sin(i * 0.785), 0)))), { s: 'licht', c: '#fff0a0', c2: '#ffa02a' }, { r: 1.45, size: 0.13, t: 0.45, neig: 0.45 }); b.mond(F.platte(Array.from({ length: 22 }, (_, i) => { const u = i / 21, a = u < 0.5 ? 0.6 + u * 2 * 5.1 : 5.7 - (u - 0.5) * 2 * 5.1, r = u < 0.5 ? 1 : 0.78; return [Math.cos(a) * r + (u < 0.5 ? 0 : 0.26), Math.sin(a) * r]; }), 0.3), { s: 'licht', c: '#e8f4ff', c2: '#8aa8ff' }, { r: 1.45, size: 0.15, t: 0.45, neig: 0.45, ph: 3.14 });
        b.funken({ n: 40, c: '#ffe08a', c2: '#a0c8ff', art: 'fall', size: 1, r: 1.15 });
      },
    },
    fatamorgana: {
      f: ['#ffd87a', '#ff9a5a', '#fff0c0', '#c04a9a'], v: 9, bau: (b) => {
        b.neig = 0.05; b.kipp = 0.16; b.tempo = 0.2; const k = vnoise(15); let oben = false; const um = { art: 'schweb' as const, t: 0.7, amp: 0.05 };
        // unten Sand und Stein, oben dieselbe Stadt kopfüber aus Licht
        const teil = (g: G, a: Anstrich, sp: Anstrich): void => { b.teil(oben ? g.translate(0, -1.16, 0).rotateX(Math.PI).translate(0, 0.1, 0) : g.translate(0, -1.0, 0), oben ? { ...sp, um } : a); };
        const L1: Anstrich = { s: 'kristall', c: '#b8a0ff', c2: '#6a4af0', glow: 0.35 }, L2: Anstrich = { s: 'kristall', c: '#7af0ff', c2: '#2a8af0', glow: 0.4 }, L3: Anstrich = { s: 'licht', c: '#ffd0f8', c2: '#ff7ae0' };
        const W: Anstrich = { s: 'fenster', c: '#fff0e0', c2: '#ffb03a' }, T: Anstrich = { s: 'glanz', c: '#1ac8d0', c2: '#8afff0' };
        const kuppel = (r: number, m: number): G => F.dreh([[r * 0.92, 0], [r * 1.12, r * 0.35], [r * 1.05, r * 0.75], [r * 0.7, r * 1.2], [r * 0.3, r * 1.55], [r * 0.06, r * 2]], m), turm = (x: number, z: number, r: number, h: number, farbe = T): void => { const m = b.n(14, 7); teil(F.zyl(r, r * 0.92, h, m).translate(x, 0, z), W, L1); teil(F.zyl(r * 1.22, r * 1.22, r * 0.25, m).translate(x, h - r * 0.1, z), GOLD, L3); teil(kuppel(r, m).translate(x, h + r * 0.12, z), farbe, L2); teil(F.kegel(r * 0.1, r * 1.0, 5).translate(x, h + r * 2.0, z), GOLD, L3); teil(F.kugel(r * 0.14, 1).translate(x, h + r * 2.15, z), GOLD, L3); };
        for (const s of [false, true]) { oben = s;
          teil(F.knolle(b.n(15, 6), (v) => (1 + 0.1 * k(v.x * 2.4, v.y * 2.4, v.z * 2.4)) * (v.y > 0 ? 0.4 : 1)).scale(1.18, 0.42, 1.0).translate(0, 0.0, 0), { s: 'boden' }, { s: 'wasser', c: '#ffb0f0', c2: '#5a3ae0', glow: 0.25 });
          turm(0, 0, 0.24, 0.42); turm(-0.42, 0.2, 0.11, 0.62, { s: 'glanz', c: '#ff5a8a', c2: '#ffc0c0' }); turm(0.42, 0.18, 0.11, 0.58, { s: 'glanz', c: '#ff5a8a', c2: '#ffc0c0' }); turm(0.3, -0.38, 0.13, 0.5); turm(-0.32, -0.4, 0.12, 0.46); turm(0.72, -0.1, 0.09, 0.3); turm(-0.74, -0.06, 0.09, 0.34);
          for (const [x, z, w, h] of [[-0.2, 0.42, 0.24, 0.24], [0.2, 0.44, 0.22, 0.2], [0.58, 0.3, 0.2, 0.17], [-0.62, 0.36, 0.2, 0.17], [0.02, -0.62, 0.26, 0.2], [0.55, -0.45, 0.18, 0.2], [-0.62, -0.38, 0.18, 0.18]] as const) { teil(quader(w, h, w * 0.9, 0.015).translate(x, h / 2 + 0.05, z), W, L1); teil(F.dreh([[w * 0.34, 0], [w * 0.28, w * 0.2], [0.001, w * 0.34]], b.n(10, 6)).translate(x, h + 0.05, z), { s: 'glanz', c: '#ffb04a', c2: '#fff0a0' }, L2); }
          teil(quader(0.3, 0.32, 0.08, 0.015).translate(0, 0.2, 0.62), W, L1); teil(F.platte([[-0.08, 0], [0.08, 0], [0.08, 0.14], [0, 0.23], [-0.08, 0.14]], 0.1).translate(0, 0.05, 0.62), { s: 'licht', c: '#ffc04a', c2: '#ff6a3a' }, L3);
          for (const [x, z, h, d] of [[0.85, 0.25, 0.42, 0.2], [-0.9, 0.2, 0.44, 2.9], [0.35, 0.72, 0.3, 0.8], [-0.4, 0.68, 0.32, 2.2]] as const) for (const t of palme(b, h, 0.3, d)) teil(t.g.translate(x, 0.1, z), t.a, L2);
        }
        // flirrende Luft zwischen beiden
        for (let i = 0; i < 5; i++) b.teil(F.reif(0.5 + 0.2 * i, 0.011, b.n(44, 22)).scale(1, 1, 0.85).translate(0, 0.1 + 0.05 * Math.sin(i * 2.3), 0), { s: 'licht', c: i % 2 ? '#a0f8ff' : '#ffd0f8', c2: '#ffffff', um: { art: 'puls', t: 1.1, amp: 0.13, ph: i * 1.3, piv: v3(0, 0.1, 0) } });
        b.ring({ c: '#ffd0ff', c2: '#7ae0ff', art: 'bogen', r0: 1.3, r1: 1.6, neig: 0.16, alpha: 0.75 }); b.funken({ n: 50, c: '#ffd0ff', c2: '#a0f0ff', art: 'glueh', size: 1.4, r: 1.15 });
      },
    },
    sonnenkaefer: {
      f: ['#2a6af0', '#1a1a90', '#ffd04a', '#ff4a5a'], v: 10, bau: (b) => {
        b.neig = 0; b.kipp = 0.05; b.tempo = 0.16; b.luft = ['#ffc04a', 0.25]; const LA: Anstrich = { s: 'boden' }, d = b.n(9, 4), so = v3(0, 1.0, 0.05);
        // Leib von oben gesehen, Kopf zeigt zur Sonne
        b.teil(ei(v3(0, -0.45, 0), 0.4, 0.52, 0.26, b.n(12, 5)), LA); b.teil(ei(v3(0, 0.06, 0), 0.36, 0.2, 0.22, d), { s: 'glanz', c: '#1ad0c8', c2: '#0a5ab0' }); b.teil(ei(v3(0, 0.27, 0.01), 0.2, 0.13, 0.14, d), LA);
        b.teil(schlauch([v3(0, 0.0, 0.225), v3(0, -0.4, 0.275), v3(0, -0.95, 0.06)], () => 0.018, b.n(14, 7), 5), GOLD); for (const s of [-1, 1]) for (const x of [0.13, 0.26]) b.teil(schlauch([v3(s * x * 0.8, -0.1, 0.23), v3(s * x * 1.15, -0.5, 0.24 - x * 0.18), v3(s * x * 0.7, -0.88, 0.1)], () => 0.011, b.n(12, 6), 4), GOLD); b.teil(F.reif(0.36, 0.028, b.n(30, 14)).scale(1, 1, 0.62).translate(0, -0.08, 0), GOLD);
        for (let i = -2; i <= 2; i++) b.teil(F.stelle(F.kegel(0.045, 0.13, 5), v3(i * 0.065, 0.36 - 0.012 * i * i, 0.02), v3(i * 0.25, 1, 0)), GOLD); for (const s of [-1, 1]) b.teil(F.kugel(0.05, 3).translate(s * 0.16, 0.3, 0.09), { s: 'licht', c: '#ff9a7a', c2: '#ff2a4a' });
        // Beine: vorn halten sie die Sonne, hinten eine kleine Kugel
        const bein = (p: P[], r = 0.042): void => { b.teil(schlauch(p, (t) => r * (1.1 - 0.5 * t), b.n(14, 7), 6), GOLD); };
        for (const s of [-1, 1]) { bein([v3(s * 0.26, 0.12, 0.1), v3(s * 0.52, 0.32, 0.16), v3(s * 0.46, 0.62, 0.14), v3(s * 0.33, 0.78, 0.12)]); bein([v3(s * 0.32, -0.6, 0.08), v3(s * 0.56, -0.8, 0.14), v3(s * 0.42, -1.12, 0.1), v3(s * 0.2, -1.22, 0.08)]); bein([v3(s * 0.34, -0.42, 0.1), v3(s * 0.66, -0.56, 0.18), v3(s * 0.78, -0.86, 0.1)], 0.036); }
        b.teil(F.kugel(0.17, b.n(6, 3)).translate(0, -1.26, 0.05), { s: 'kristall', c: '#ff8a7a', c2: '#d01a5a', glow: 0.2 }); b.teil(F.reif(0.18, 0.026, b.n(24, 12)).rotateX(Math.PI / 2).translate(0, -1.26, 0.05), GOLD);
        // Sonne mit Goldreif und Strahlen
        b.teil(F.kugel(0.36, b.n(11, 5)).translate(so.x, so.y, so.z), { s: 'boden2' }); b.teil(F.reif(0.42, 0.036, b.n(44, 20)).rotateX(Math.PI / 2).translate(so.x, so.y, so.z), GOLD); for (let i = 0; i < 20; i++) { const a = i * 0.31416, l = i % 2 ? 0.13 : 0.24; b.teil(F.stelle(F.kegel(0.035, l, 4), v3(so.x + Math.cos(a) * 0.47, so.y + Math.sin(a) * 0.47, so.z), v3(Math.cos(a), Math.sin(a), 0)), { s: 'licht', c: '#fff0a0', c2: '#ffa02a', um: { art: 'dreh', t: 0.2, piv: so, ax: v3(0, 0, 1) } }); }
        // Schwingen: drei Reihen Emaillefedern auf goldenem Bogen
        const FA = [['#1ad8d0', '#0a6ab8'], ['#ff5a6a', '#b01a5a'], ['#3a6af8', '#1a1a98']] as const;
        for (const s of [-1, 1]) {
          const um = { art: 'wiege' as const, t: 1.1, amp: 0.06 * s, piv: v3(s * 0.25, 0, 0), ax: v3(0, 0, 1) }, bo = new THREE.CatmullRomCurve3([v3(s * 0.26, -0.02, 0), v3(s * 0.75, -0.06, 0), v3(s * 1.2, 0.2, 0), v3(s * 1.38, 0.68, 0)]); b.teil(schlauch(bo.points, (t) => 0.062 - 0.03 * t, b.n(20, 9), 7), { ...GOLD, um });
          for (const [r, m, l, w] of [[0, 15, 0.62, 0.075], [1, 13, 0.42, 0.072], [2, 11, 0.24, 0.07]] as const) { const q = b.n(m, 7); for (let i = 0; i < q; i++) { const t = i / (q - 1), p = bo.getPointAt(0.06 + 0.93 * t), a = -1.75 + 1.75 * t ** 1.4, L = l * (0.82 + 0.3 * Math.sin(t * 2.6)), W = w * (b.gross ? 1 : 1.6), f: [number, number][] = [[-W * 0.55, 0], [-W, -L * 0.75], [-W * 0.6, -L * 0.95], [0, -L], [W * 0.6, -L * 0.95], [W, -L * 0.75], [W * 0.55, 0]], o = (g: G, z: number): G => g.rotateZ(s > 0 ? a + Math.PI / 2 : -(a + Math.PI / 2)).translate(p.x, p.y, z + r * 0.035); const c = FA[(r + i) % 2 ? r : (r + 1) % 3]!; b.teil(o(F.platte(f, 0.03), 0), { s: 'glanz', c: c[0], c2: c[1], um }); if (b.gross) b.teil(o(F.platte(f.map(([x, y]) => [x * 1.22, y * 1.045] as [number, number]), 0.016), -0.004), { ...GOLD, um }); } }
        }
        b.funken({ n: 60, c: '#ffe07a', c2: '#7af0ff', art: 'steig', size: 1.2, r: 1.25 });
      },
    },
    duenenfuchs: {
      f: ['#ffdc9a', '#f0905a', '#2a2a9a', '#b04af0'], v: 11, bau: (b) => {
        b.neig = 0.06; b.kipp = 0.5; b.tempo = 0.12; b.luft = ['#8a7aff', 0.3]; const SA: Anstrich = { s: 'boden' }, at = { art: 'puls' as const, t: 1.1, amp: 0.018, piv: v3(0, -0.4, 0) }, we: Anstrich = { s: 'fels', c: '#fffaf0', c2: '#ffd8c0' };
        // Leib im Kreis: Hüfte links, Rücken hinten, Schulter rechts
        const g2 = (x: number): number => (x * Math.PI) / 180, leib = [168, 200, 235, 270, 305, 340, 372, 395].map((w, i) => pol(g2(w), 0.66 + (i > 5 ? -0.06 : 0), -0.05 + (i === 1 ? 0.06 : 0)));
        b.teil(schlauch(leib, (t) => 0.02 + 0.46 * Math.sin(Math.min(1, t * 5 + 0.25) * 1.571) * (1 - 0.32 * t) * (t > 0.88 ? 1 - (t - 0.88) * 2.5 : 1), b.n(50, 20), b.n(24, 11)), { ...SA, um: at }); b.teil(ei(pol(g2(175), 0.6, -0.08), 0.42, 0.42, 0.46, b.n(10, 4)), { ...SA, um: at }); b.teil(ei(v3(0.05, -0.28, 0.05), 0.55, 0.24, 0.5, b.n(7, 3)), SA);
        // buschiger Schwanz legt sich vorn herum bis zur Nase
        b.teil(schlauch([162, 142, 118, 94, 70].map((w, i) => pol(g2(w), 0.9 + 0.13 * Math.sin(i * 0.8), -0.24)), (t) => 0.02 + 0.27 * Math.sin(Math.min(1, t * 1.25 + 0.12) * 2.6) ** 0.8, b.n(34, 14), b.n(18, 9)), SA); b.teil(ei(pol(g2(64), 0.98, -0.23), 0.23, 0.17, 0.17, b.n(7, 3)).rotateY(0), we);
        // Kopf ruht auf dem Schwanz, Blick nach links vorn
        const M = new THREE.Matrix4().makeRotationY(-0.35).setPosition(0.42, 0.14, 0.62), K = (g: G, a: Anstrich, um?: Anstrich['um']): void => { b.teil(g.applyMatrix4(M), { ...a, um }); };
        K(ei(v3(0, 0.02, 0), 0.35, 0.29, 0.32, b.n(10, 4)), SA); K(ei(v3(-0.25, -0.06, 0.06), 0.27, 0.17, 0.2, b.n(8, 3)), we); K(ei(v3(-0.4, -0.04, 0.07), 0.18, 0.1, 0.1, b.n(7, 3)), we); K(ei(v3(-0.57, -0.02, 0.08), 0.05, 0.045, 0.05, 3), { s: 'glanz', c: '#2a1a4a', c2: '#7a5ac0' }); for (const z of [-0.17, 0.27]) K(ei(v3(0.02, -0.08, z * 1.1), 0.2, 0.14, 0.09, b.n(5, 2)), we);
        for (const z of [-1, 1]) K(schlauch([v3(-0.14, 0.06, 0.06 + z * 0.23), v3(-0.22, 0.015, 0.06 + z * 0.22), v3(-0.29, 0.05, 0.06 + z * 0.165)], () => 0.018, b.n(10, 5), 5), { s: 'matt', c: '#3a1a4a' });
        // riesige Ohren, innen Sternenhimmel; eins zuckt im Schlaf
        for (const z of [-1, 1]) { const ohr = (f: number, tief: number): G => tuch((u, w) => { const y = u, B = 0.25 * Math.sin(Math.PI * Math.min(1, 0.2 + 0.8 * y)) ** 0.75 * f, x = (w - 0.5) * 2; return v3(x * B, y * 0.92 * f + (1 - f) * 0.35, tief + 0.13 * (1 - x * x) * (y < 0.98 ? 1 : 0)); }, b.n(14, 6), b.n(8, 4)), dr = (g: G): G => g.rotateY(-0.95).rotateX(z * 0.42).rotateZ(-0.12).translate(0.08, 0.16, z * 0.17), um = { art: 'wiege' as const, t: z > 0 ? 1.7 : 1.1, amp: z > 0 ? 0.07 : 0.03, ph: z, piv: v3(0.45, 0.3, 0.62 + z * 0.16), ax: v3(1, 0, 0.3) }; K(doppelt(dr(ohr(1, 0))), SA, um); K(doppelt(dr(ohr(0.78, -0.03))), { s: 'glanz', c: '#5a4af0', c2: '#ff8ae0', glow: 0.25 }, um); for (let i = 0; i < 4; i++) { const p = v3((i % 2 ? 1 : -1) * 0.06 * (1 + i * 0.2), 0.3 + i * 0.13, -0.05); K(dr(F.stern(4, 0.3, 0.02).scale(0.045, 0.045, 1).rotateY(Math.PI).translate(p.x, p.y, p.z)), { s: 'licht', c: '#fff6c0', c2: '#ffe08a' }, um); } }
        // auf dem Rücken eine winzige Oase mit Zelt und Laterne
        const ob = (w: number, r = 0.66): P => pol(g2(w), r, 0.36); for (const [w, h, d] of [[262, 0.4, 0.5], [276, 0.3, 3.4], [250, 0.26, 2.2]] as const) { const o = ob(w); for (const t of palme(b, h, 0.3, d)) b.teil(t.g.translate(o.x, o.y - 0.03, o.z), t.a); } const ze = ob(222); for (let i = 0; i < 6; i++) b.teil(F.platte([[-0.1, 0], [0.1, 0], [0, 0.27]], 0.01).rotateX(-0.6).translate(0, 0, 0.165).rotateY(i * 1.047).translate(ze.x, ze.y - 0.02, ze.z), { s: 'stoff', c: i % 2 ? '#ffffff' : '#ff4a8a', c2: '#ffd0e0' }); const la = ob(240, 0.74); b.teil(F.kugel(0.045, 2).translate(la.x, la.y + 0.1, la.z), { s: 'licht', c: '#fff2a0', c2: '#ffa02a', um: { art: 'puls', t: 2, amp: 0.2, piv: v3(la.x, la.y + 0.1, la.z) } });
        // Mond und Traumsterne steigen auf
        b.teil(F.platte(Array.from({ length: 30 }, (_, i) => { const u = i / 29, a = u < 0.5 ? 0.7 + u * 2 * 4.9 : 5.6 - (u - 0.5) * 2 * 4.9, r = u < 0.5 ? 1 : 0.8; return [Math.cos(a) * r + (u < 0.5 ? 0 : 0.24), Math.sin(a) * r]; }), 0.3).scale(0.26, 0.26, 0.3).rotateZ(0.5).rotateX(-0.45).translate(-0.62, 1.05, -0.1), { s: 'licht', c: '#fff6d0', c2: '#ffd06a', um: { art: 'schweb', t: 0.8, amp: 0.06 } });
        for (let i = 0; i < 9; i++) stern(b, v3(-0.35 + 0.55 * Math.sin(i * 2.1), 0.75 + 0.09 * i, -0.2 + 0.5 * Math.cos(i * 1.7)), 0.05 + 0.03 * (i % 3), i % 2 ? '#fff2b0' : '#c8e0ff');
        b.ring({ c: '#ffe0a0', c2: '#6a5aff', art: 'staub', r0: 1.3, r1: 1.65, neig: 0.1, alpha: 0.75 }); b.funken({ n: 60, c: '#fff0b0', c2: '#b0a0ff', art: 'glueh', size: 1.5, r: 1.3 });
      },
    },
  },
});
