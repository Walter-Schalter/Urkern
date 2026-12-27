import { F, familie, fuege, v3, vnoise } from './kit';

const krone = (d: number, seed: number): ReturnType<typeof F.kugel> => { const n = vnoise(seed); return F.knolle(d, (v) => 0.86 + 0.24 * n(v.x * 2.4, v.y * 2.4, v.z * 2.4)); };
/** Wald: sattes Land mit Seen, Moos und Lichtungen; die Höhe trennt Wasser und Land */
export default familie({
  hoehe: `float h=f3(p*1.7+v*7.); return smoothstep(.45,.62,h)*.12+.03*n3(p*13.);`,
  boden: `float h=f3(p*1.7+v*7.),d=f3(p*6.+3.); float l=smoothstep(.445,.46,h); vec3 see=mix(uC*.35,uC*1.05,smoothstep(.3,.45,h)); vec3 gr=mix(uB,uA,smoothstep(.35,.65,d)); gr=mix(gr,uD,smoothstep(.6,.72,n3(p*3.4+9.))*.6); vec3 san=vec3(1.,.9,.62); vec3 la=mix(san,gr,smoothstep(.462,.482,h+.02*(d-.5))); base=mix(see,la,l);
    float sch=smoothstep(.02,.0,abs(h-.448)); base+=sch*.25; base=mix(base,mix(vec3(1.,.8,.95),vec3(1.,.95,.5),n3(p*30.)),step(.83,n3(p*26.))*l*.7); gl=(1.-l)*.9+.05;`,
  welten: {
    moosherz: {
      f: ['#9af05a', '#1f8a4a', '#2ab8e8', '#4ad89a'], v: 2, bau: (b) => {
        const n = vnoise(5); b.neig = 0.25; b.luft = ['#a8ffd0', 0.55]; b.koerper((v) => 0.9 + 0.07 * n(v.x * 1.8, v.y * 1.8, v.z * 1.8), 22);
        // Weltenbaum: verzweigter Stamm mit Wurzeln und Laubwolken
        const st = '#8a5a3a', st2 = '#4a2a2a', w: [number, number, number, number][] = [[0, 0.72, 0, 0.36], [0.3, 0.6, 0.08, 0.23], [-0.27, 0.62, 0.12, 0.25], [0.06, 0.58, -0.3, 0.24], [0.04, 0.5, 0.32, 0.2]];
        const up = (g: ReturnType<typeof F.kugel>): typeof g => b.auf(g, v3(0, 1, 0), 1, 0.04);
        b.teil(up(F.dreh([[0.2, 0], [0.12, 0.08], [0.085, 0.25], [0.08, 0.5]], b.n(10))), { s: 'holz', c: st, c2: st2 });
        for (let i = 0; i < 6; i++) { const a = i * 1.05; b.teil(up(F.rohr([v3(0, 0.12, 0), v3(Math.cos(a) * 0.16, 0.05, Math.sin(a) * 0.16), v3(Math.cos(a) * 0.32, -0.04, Math.sin(a) * 0.32)], 0.035, b.n(8), 5)), { s: 'holz', c: st, c2: st2 }); }
        w.forEach(([x, y, z, r], i) => { if (i) b.teil(up(F.rohr([v3(0, 0.3, 0), v3(x * 0.6, y - 0.15, z * 0.6), v3(x, y, z)], 0.03, b.n(8), 5)), { s: 'holz', c: st, c2: st2 }); b.teil(up(krone(b.n(8, 3), 40 + i).scale(r, r * 0.8, r).translate(x, y, z)), { s: 'laub', c: i % 2 ? '#ffd0ee' : '#ffb0dc', c2: '#c84a9a' }); });
        b.streu(46, (z, i) => i % 3 ? [{ g: fuege(F.kegel(0.075, 0.13, 7).translate(0, 0.04, 0), F.kegel(0.056, 0.11, 7).translate(0, 0.11, 0), F.kegel(0.036, 0.09, 7).translate(0, 0.17, 0)), a: { s: 'laub', c: '#4ae08a', c2: '#0f5a48' } }, { g: F.zyl(0.014, 0.012, 0.06, 5), a: { s: 'holz', c: st, c2: st2 } }]
          : [{ g: krone(b.n(4, 2), 7 + (i % 3)).scale(0.085, 0.075, 0.085).translate(0, 0.13, 0), a: { s: 'laub', c: z.next() > 0.5 ? '#c8f06a' : '#8ae85a', c2: '#2a7a3a' } }, { g: F.zyl(0.016, 0.012, 0.1, 5), a: { s: 'holz', c: st, c2: st2 } }], { wo: (v) => v.y < 0.82, tief: 0.015, size: [0.9, 1.5] });
        b.wolken({ c: '#ffffff', dichte: 0.35, hoehe: 1.14 }); b.funken({ n: 26, c: '#fff6a0', c2: '#a8ffb0', art: 'glueh', size: 1.1, r: 1.12 });
      },
    },
  },
});
