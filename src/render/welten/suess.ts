import { F, familie, v3 } from './kit';

/** Süßes: Teig als Boden, Glasur als zweiter Stoff */
export default familie({
  hoehe: `return .035*f3(p*6.)+.02*n3(p*18.);`,
  boden: `float w=f3(p*4.+v*3.); base=mix(uB,uA,smoothstep(.3,.65,w)); base*=.86+.22*n3(p*24.); gl=.15;`,
  boden2: `float w=n3(p*3.+v); base=mix(uC,uD,smoothstep(.45,.75,w)*.5+pow(1.-nv,2.)*.4); gl=1.; em=uC*.06;`,
  welten: {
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
  },
});
