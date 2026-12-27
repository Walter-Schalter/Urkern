import { F, familie, v3, vnoise } from './kit';

/** Lava: dunkle Kruste in Schollen, dazwischen fließende Glut */
export default familie({
  hoehe: `vec3 w=vor(p*2.2+.3*f3(p*3.)+v*4.); return .10*smoothstep(.0,.16,w.y)+.035*f3(p*9.);`,
  boden: `vec3 w=vor(p*2.2+.3*f3(p*3.)+v*4.); float k=smoothstep(.17,.02,w.y),fl=n3(p*6.-vec3(0.,uT*.45,0.)); base=mix(uB*.45,uB*1.25,f3(p*6.+w.z*4.)); base=mix(base,uD,smoothstep(.62,.75,f3(p*3.+7.))*.55); base=mix(base,uC*.5,k);
    vec3 glut=mix(uC,uA,clamp(k*k*(.5+.8*fl),0.,1.)); em=glut*k*(.85+.25*sin(uT*1.8+w.z*20.))+uC*smoothstep(.42,.0,w.y)*.28; gl=.2;`,
  welten: {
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
  },
});
