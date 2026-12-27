import { F, familie, v3 } from './kit';

/** Eis: rissige, tiefe Eisdecke über leuchtendem Meer, Schnee auf allem, was nach oben zeigt */
export default familie({
  hoehe: `vec3 w=vor(p*2.6+v*3.); return .045*smoothstep(.0,.12,w.y)+.03*f3(p*7.);`,
  boden: `vec3 w=vor(p*2.6+v*3.); float ri=smoothstep(.085,.015,w.y); float s=f3(p*2.1+v*5.); vec3 eis=mix(uB,uA,smoothstep(.3,.62,s+.12*w.z)); vec3 tief=mix(uC*.35,uC,pow(1.-nv,1.5)); base=mix(eis,tief,ri);
    em=uC*ri*(.45+.2*sin(uT*1.4+w.z*20.)); float sn=smoothstep(.5,.62,s+.25*abs(q.y)); base=mix(base,vec3(.95,.98,1.),sn*(1.-ri)); float bl=smoothstep(.64,.7,n3(p*9.)); base=mix(base,uD,bl*.25*(1.-sn)); gl=mix(1.,.15,sn); me=.18*(1.-sn);`,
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
  },
});
