import { F, familie, v3 } from './kit';

/** Uhrwerk: vernietete Messingplatten, dazwischen dunkle Fugen und blaues Licht aus dem Innern */
export default familie({
  hoehe: `vec2 a=vec2(atan(p.z,p.x)*2.546,p.y*5.); a.x+=.5*mod(floor(a.y),2.); vec2 g=abs(fract(a)-.5); float fu=smoothstep(.5,.455,max(g.x,g.y)); vec2 k=abs(fract(a)-.5)-.38; return .03*fu+.02*smoothstep(.05,.02,length(k));`,
  boden: `vec2 a=vec2(atan(p.z,p.x)*2.546,p.y*5.); a.x+=.5*mod(floor(a.y),2.); vec2 id=floor(a),g=abs(fract(a)-.5); float fu=smoothstep(.5,.45,max(g.x,g.y)),ni=smoothstep(.05,.035,length(g-.38)); float z=h21(mod(id,vec2(16.,99.))+v); base=mix(uB,uA,.35+.65*z)*(.75+.35*f3(p*8.)); base=mix(base,uC,step(.82,z)*.7); base=mix(base,uA*1.1,ni); base*=.35+.65*fu; float pa=smoothstep(.55,.68,f3(p*3.+v))*fu; base=mix(base,vec3(.25,.6,.52),pa*.55);
    em=uD*(1.-fu)*(.7+.3*sin(uT*2.+id.y)); gl=mix(1.,.3,pa); me=.42*fu*(1.-pa);`,
  welten: {
    taktgeber: {
      f: ['#ffd88a', '#a8642a', '#d08a5a', '#4ad8ff'], v: 1, bau: (b) => {
        b.neig = 0.42; b.tempo = 0.18; b.koerper(() => 0.82, 18);
        // Zahnkranz um die Mitte, dreht gegen den Körper
        b.teil(F.zahnrad(b.n(30, 18), 0.14, 0.8).rotateX(Math.PI / 2).scale(1.22, 1, 1.22), { s: 'metall', c: '#ffcf7a', c2: '#a05a2a', um: { art: 'dreh', t: -0.55 } });
        b.teil(F.reif(1.0, 0.035, b.n(48, 24)), { s: 'metall', c: '#e8f0ff', c2: '#8a9ac0' });
        // Räder, die auf der Oberfläche ineinandergreifen
        const rad = (d: ReturnType<typeof v3>, r: number, z: number, t: number, c: string, c2: string): void => { const ax = d.clone().normalize(); for (const [g, k, cc] of [[F.zahnrad(z, 0.22, 0.45), 0, c], [F.box(0.16, 1.5, 0.12).translate(0, -0.75, 0), 1, c2], [F.box(1.5, 0.16, 0.12).translate(0, -0.08, 0), 1, c2], [F.zyl(0.2, 0.2, 0.5, 10).rotateX(Math.PI / 2), 2, '#fff0c0']] as const) b.teil(b.auf(g.clone().rotateX(Math.PI / 2).scale(r, r, r), d, 1, -0.05), { s: 'metall', c: cc, c2: k === 2 ? '#ffb04a' : '#7a4a2a', um: { art: 'dreh', t, ax, piv: v3(0, 0, 0) } }); };
        rad(v3(0.5, 0.75, 0.55), 0.36, 12, 0.9, '#ffb85a', '#e08a3a'); rad(v3(-0.35, 0.72, 0.62), 0.27, 9, -1.2, '#d8e4ff', '#9aa8d0'); rad(v3(0.2, -0.72, 0.72), 0.32, 11, -0.9, '#ff9a6a', '#c05a3a'); rad(v3(-0.55, -0.7, -0.4), 0.38, 12, 0.8, '#ffb85a', '#e08a3a'); rad(v3(-0.1, 0.7, -0.75), 0.4, 13, 0.7, '#ffd07a', '#d08a3a'); rad(v3(0.75, -0.62, -0.3), 0.28, 9, 1.1, '#d8e4ff', '#9aa8d0');
        // Aufziehschlüssel am Pol
        b.teil(b.auf(F.zyl(0.07, 0.055, 0.34, 8), v3(0, 1, 0)), { s: 'metall', c: '#ffe0a0', c2: '#a0602a' });
        for (const x of [-1, 1]) b.teil(F.reif(0.15, 0.04, b.n(18, 10)).rotateX(Math.PI / 2).translate(x * 0.17, 1.24, 0), { s: 'metall', c: '#ffe0a0', c2: '#c0702a', um: { art: 'dreh', t: 0.5 } });
        b.mond(F.kugel(1, 3), { s: 'metall', c: '#8ae8ff', c2: '#2a6ad0' }, { r: 1.5, size: 0.11, t: 0.9, neig: 0.35 });
        b.funken({ n: 18, c: '#8af0ff', c2: '#ffe0a0', art: 'glueh', size: 1.4, r: 1.15 });
      },
    },
  },
});
