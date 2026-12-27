import * as THREE from 'three';
import { type Anstrich, doppelt, F, familie, type G, v3, vnoise } from './kit';
import { type Bauer, haut, stell, weich, wurst } from './suess';

type V = THREE.Vector3; type Um = Anstrich['um'];
/** Zahl in glow wählt den Stoff in boden2: Lichtband (Normalfall), Insektenflügel, Sternenstoff */
const FLUEGEL = 0.1, STOFF = 0.2;
const GOLD = { s: 'metall', c: '#ffd87a', c2: '#c07a3a' } as const, STERN = { s: 'licht', c: '#ffd84a', c2: '#ff9a3a' } as const;
const stern = (r: number, dick = 0.35): G => F.stern(5, 0.52, dick).scale(r, r, r);
/** Figur als Sternbild: Kanten leuchten, Ecken sind Sterne, die Flächen kommen in boden */
const sternbild = (b: Bauer, gs: G[], um?: Um): void => {
  const kant = new Set<string>(), eck = new Set<string>(), k = (p: THREE.BufferAttribute, i: number): V => v3(+p.getX(i).toFixed(2), +p.getY(i).toFixed(2), +p.getZ(i).toFixed(2));
  for (const g of gs) { const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i += 3) { const v = [k(p, i), k(p, i + 1), k(p, i + 2)] as const; for (let j = 0; j < 3; j++) { const x = v[j]!, y = v[(j + 1) % 3]!, s = `${x.x},${x.y},${x.z}`, t = `${y.x},${y.y},${y.z}`; if (s === t) continue; const id = s < t ? s + '|' + t : t + '|' + s;
    if (!eck.has(s)) { eck.add(s); b.teil(F.kugel(0.022 + 0.016 * (eck.size % 3), 0).translate(x.x, x.y, x.z), { s: 'licht', c: eck.size % 4 ? '#ffe08a' : '#8af0ff', c2: '#ffb04a', um }); } if (!kant.has(id)) { kant.add(id); b.teil(F.stelle(new THREE.CylinderGeometry(0.0075, 0.0075, x.distanceTo(y), 3, 1, true), x.clone().add(y).multiplyScalar(0.5), y.clone().sub(x)), { s: 'licht', c: '#8aa8ff', c2: '#6a7aff', um }); } } } }
  for (const g of gs) b.teil(g, { s: 'boden', um });
};
const kanten = (g: G): G => { const q = g.index ? g.toNonIndexed() : g.clone(); q.computeVertexNormals(); return q; };
/** Mondsichel um den Ursprung, offen nach auf (Winkel) */
const sichel = (b: Bauer, R: number, dick: number, auf: number, bogen = 4.3, tief = 1): G => haut(b.n(16, 7), b.n(28, 12), (u, t) => { const q = u * 6.2832, k = Math.sin(t * 3.1416), a = auf + (6.2832 - bogen) / 2 + t * bogen; return v3(Math.cos(a) * (R + Math.cos(q) * dick * k), Math.sin(a) * (R + Math.cos(q) * dick * k), -Math.sin(q) * dick * k * tief); });

/** Nacht: tiefe, satte Farben, und in jeder Welt etwas, das leuchtet */
export default familie({
  hoehe: `if(v<1.5||v>6.5&&v<7.5){ vec3 w=vor(p*(v<1.5?3.4:7.)); return .05*smoothstep(.12,.34,w.x); } if(v>2.5&&v<3.5) return .03*n3(p*12.); if(v>5.5&&v<6.5) return .04*n3(p*5.); if(v>7.5&&v<8.5) return .035*n3(p*9.); return 0.;`,
  boden: `if(v<1.5){ vec3 w=vor(p*3.4); float k=smoothstep(.12,.36,w.x); base=mix(uB,uA,.35+.5*k+.25*n3(p*5.)); base=mix(base,uC,pow(1.-nv,2.)*.6); em=uA*.10+uC*pow(1.-nv,3.)*.35; gl=.3; }
    else if(v<2.5){ float y=p.y*7.,ro=floor(y),x=p.x*6.+.5*mod(ro,2.); vec2 g=vec2(fract(x)-.5,fract(y)); float d=length(vec2(g.x*1.1,g.y-1.)); float bo=smoothstep(.72,.62,d),li=smoothstep(.06,.0,abs(d-.66)); float bauch=smoothstep(.0,.25,p.z-.18)*smoothstep(.5,.36,abs(p.x))*smoothstep(.12,.0,p.y); base=mix(uB,uA,.25+.3*bo+.35*n3(p*5.)); base=mix(base,mix(uC*.75,uC,bo),bauch); base=mix(base,uB*.6,li*.6); vec3 st=vor(p*6.); float s=smoothstep(.12,.05,st.x)*step(.6,st.z)*(1.-bauch); base=mix(base,uD,s); em=uD*s*(.5+.4*sin(uT*2.+st.z*30.))+uA*pow(1.-nv,2.5)*.6; gl=.2; }
    else if(v<3.5){ float w=f3(p*3.); base=mix(uB,uA,smoothstep(.3,.7,n3(p*10.)*.5+.5*w)); base=mix(base,uD*.4,smoothstep(.0,-.5,p.y+.8)*.6); vec3 st=vor(p*8.); float s=smoothstep(.13,.05,st.x)*step(.66,st.z); em=uC*s*(.6+.5*sin(uT*1.8+st.z*40.)); base=mix(base,uC,s); gl=.2; }
    else if(v<4.5){ float a=atan(p.y,p.x),w=fract(a*7.639+atan(p.z,length(p.xy)-.92)*.159); base=mix(uB,uA,smoothstep(.0,.25,w)*smoothstep(1.,.75,w)); base*=.8+.3*n3(p*20.); gl=.3; }
    else if(v<5.5){ vec2 g=fract(p.xz*3.2+.5)-.5; float a=atan(g.y,g.x),d=length(g)*(1.+.28*cos(a*5.)); float s=smoothstep(.17,.14,d); base=mix(uB,uA,.4+.4*n3(p*4.)+.2*n.y); base=mix(base,uC,s); em=uC*s*.25+uA*pow(1.-nv,2.5)*.4; gl=.15; }
    else if(v<6.5){ vec3 w=vor(p*4.5); base=mix(uB,uA,.3+.45*w.z+.4*nv); float k=smoothstep(.10,.0,w.y); base=mix(base,uC,k); em=uC*k*(.35+.2*sin(uT*2.+w.z*20.))+uB*.12+uD*pow(1.-nv,2.5)*.5; gl=.7; }
    else if(v<7.5){ float a=atan(p.z,p.x),i=floor(a/.7854+.5),f=i*.7854; vec3 c=vec3(cos(f),0.,sin(f)); vec3 m=normalize(p-c*1.18),t=vec3(-c.z,0.,c.x); float li=smoothstep(-.08,.12,dot(m,c*cos(f)+t*sin(f))),k=smoothstep(.12,.34,vor(p*7.).x); vec3 hell=mix(uB,uA,.3+.7*k); base=mix(uC*(.55+.3*k),hell,li); em=hell*li*.28+uD*pow(1.-nv,2.5)*.6; gl=.25; }
    else if(v<8.5){ float w=f3(p*3.); base=mix(uB,uA,smoothstep(.25,.7,n.y*.45+w)); vec3 st=vor(p*7.); float s=smoothstep(.12,.05,st.x)*step(.7,st.z)*smoothstep(.2,.7,n.y); base=mix(base,uC,s); em=uC*s*.6; gl=.15; }
    else if(v<9.5){ vec3 st=vor(p*8.); float f=1.-nv,s=smoothstep(.12,.03,st.x)*step(.55,st.z),w=n3(p*3.+vec3(0.,uT*.15,0.)); base=mix(uB,uA,w); em=mix(uA,uC,w)*(.22+.6*f*f)+uD*s*(.7+.4*sin(uT*2.+st.z*40.)); al=clamp(.34+.4*f+s*.6,0.,1.); gl=.7; }
    else if(v<10.5){ float x=abs(p.x),y=p.y,l=length(vec2(x,y-.1)); base=mix(uA,uB,smoothstep(.15,1.15,l)); base=mix(base,uC,smoothstep(.35,-.9,y)*.75); float a=atan(y-.1,x),ve=smoothstep(.06,.0,abs(fract(a*4.5+.12*sin(l*6.))-.5)-.02)*smoothstep(.15,.4,l); base=mix(base,uA*1.2,ve*.35);
      vec2 e1=vec2(x-.78,y-.5),e2=vec2(x-.52,y+.42); float d1=length(e1),d2=length(e2); float mo=smoothstep(.205,.19,d1),sc=smoothstep(.17,.18,length(e1-vec2(.09,.05))),m2=smoothstep(.15,.135,d2),s2=smoothstep(.12,.13,length(e2-vec2(-.06,.04))); float ri=smoothstep(.02,.0,abs(d1-.235))+smoothstep(.018,.0,abs(d2-.175)); base=mix(base,uB*.35,max(smoothstep(.24,.22,d1),smoothstep(.18,.16,d2))*.8); base=mix(base,uD,clamp(mo*sc+m2*s2+ri*.8,0.,1.)); em=uD*(mo*sc+m2*s2)*.55+uD*ri*.3; vec3 st=vor(p*9.); float s=smoothstep(.12,.04,st.x)*step(.62,st.z); em+=vec3(.9,.95,1.)*s*(.5+.4*sin(uT*2.+st.z*50.))*.8+uA*ve*.25+mix(uA,uC,.5)*pow(1.-nv,2.)*.5; al=.93; gl=.55; }
    else { float h=f3(p*3.4+3.),l=smoothstep(.48,.5,h); base=mix(mix(uB*.75,uB,smoothstep(.3,.48,h)),mix(uA,uC,smoothstep(.55,.68,h)),l); base=mix(base,vec3(1.,.95,.8),smoothstep(.018,.0,abs(h-.49))); em=uD*pow(1.-nv,2.2)*.7+uB*(1.-l)*.12; gl=.8*(1.-l)+.1; }`,
  boden2: `int k=int(vS.y*10.+.5); glow=0.; if(k==0){ float f=1.-nv,w=n3(p*vec3(5.,5.,5.)-vec3(-uT*.6,-uT*.5,0.)); base=mix(vC,vD,smoothstep(.2,.8,w)); base*=.55; em=base*(.55+.5*w); al=clamp((.6+.6*w)*smoothstep(1.8,1.,r),0.,.96); gl=0.; }
    else if(k==1){ float f=1.-nv; base=mix(vC,vD,f+.25*sin(p.x*9.+p.y*7.)); em=base*.25; float ve=smoothstep(.12,.04,abs(vor(p*5.).y)); al=clamp(.25+.5*f+ve*.35,0.,1.); gl=1.; }
    else { vec3 st=vor(p*6.); float s=smoothstep(.16,.09,st.x)*step(.4,st.z); base=mix(vC,vD,s); em=vD*s*.4+vC*pow(1.-nv,2.5)*.5; gl=.15; }`,
  welten: {
    schlafmond: {
      f: ['#ffe08a', '#e8923a', '#ffb0d0', '#ffffff'], v: 1, bau: (b0) => {
        b0.neig = 0; b0.tempo = 0.18; const b = stell(b0, 0, 1, v3(0.18, 0, 0)), P = (t: number): V => { const a = 1.12 + t * 4.05; return v3(Math.cos(a) * 0.88, Math.sin(a) * 1.0, 0); };
        b.teil(wurst(Array.from({ length: 24 }, (_, i) => P(i / 23)), (t) => 0.4 * Math.max(0, Math.sin(t * 3.1416)) ** 0.72, b.n(60, 24), b.n(30, 12)), { s: 'boden' });
        // Gesicht auf beiden Seiten
        for (const z of [-1, 1]) { b.teil(F.rohr([v3(-0.92, 0.16, z * 0.37), v3(-0.82, 0.08, z * 0.41), v3(-0.7, 0.09, z * 0.37), v3(-0.62, 0.18, z * 0.29)], 0.026, b.n(12, 6), 6), { s: 'matt', c: '#6a2a5a' }).teil(F.kugel(0.1, b.n(4, 2)).scale(1.1, 0.7, 0.4).translate(-0.82, -0.12, z * 0.4), { s: 'licht', c: '#ff8a9a', c2: '#ff6a8a' }).teil(F.rohr([v3(-0.72, -0.27, z * 0.33), v3(-0.62, -0.32, z * 0.27), v3(-0.54, -0.27, z * 0.18)], 0.022, b.n(8, 4), 6), { s: 'matt', c: '#6a2a5a' }); }
        b.teil(F.kugel(0.12, b.n(6, 3)).scale(1.2, 1, 0.9).translate(-0.47, -0.02, 0), { s: 'glanz', c: '#ffc87a', c2: '#ffb0a0' });
        // Schlafmütze über der oberen Spitze
        const cap = [v3(-0.1, 0.68, 0), v3(0.0, 1.02, 0), v3(0.22, 1.3, 0), v3(0.58, 1.34, 0), v3(0.82, 1.1, 0), v3(0.88, 0.82, 0)]; b.teil(wurst(cap, (t) => 0.4 * (1 - t) ** 0.7 * Math.min(1, t * 20 + 0.6) + 0.03, b.n(34, 16), b.n(22, 10)), { s: 'boden2', glow: STOFF, c: '#5a4af0', c2: '#ffe07a' }).teil(F.reif(0.4, 0.1, b.n(30, 14)).rotateZ(-0.18).translate(-0.1, 0.72, 0), { s: 'laub', c: '#ffffff', c2: '#c8b8ff' }).teil(F.kugel(0.13, b.n(6, 2)).translate(0.88, 0.74, 0), { s: 'laub', c: '#ffffff', c2: '#c8b8ff', um: { art: 'wiege', t: 1.4, amp: 0.12, piv: v3(0.85, 1.1, 0), ax: v3(0, 0, 1) } });
        // Sterne an Fäden in der Beuge
        for (const [x, l, r] of [[0.05, 0.62, 0.17], [0.3, 0.98, 0.12], [-0.17, 0.3, 0.09]] as const) { const um = { art: 'wiege', t: 1.2, amp: 0.09, ph: x * 9, piv: v3(x, 0.62, 0), ax: v3(0, 0, 1) } as const; b.teil(F.zyl(0.008, 0.008, l, 4).translate(x, 0.62 - l, 0), { ...GOLD, um }).teil(stern(r, 0.5).translate(x, 0.62 - l - r * 0.7, 0), { ...STERN, um }); }
        b0.mond(F.kugel(1, 2), { s: 'licht', c: '#8ab8ff', c2: '#5a6aff' }, { r: 1.5, size: 0.06, t: 0.5, neig: 0.4 }); b0.funken({ n: 30, c: '#ffe8a0', c2: '#a8b0ff', art: 'glueh', size: 1.5, r: 1.25 });
      },
    },
    nachtkauz: {
      f: ['#5a6af0', '#2a1f80', '#ffd8a8', '#8affe8'], v: 2, bau: (b) => {
        b.neig = -0.06; b.tempo = 0.2; const f = weich([[0, -0.32, 0, 0.7], [0, 0.32, 0.03, 0.62]], 0.35); b.teil(F.knolle(b.n(22, 9), f), { s: 'boden' });
        for (const x of [-1, 1]) {
          b.teil(F.kugel(0.32, b.n(9, 4)).scale(1, 1.06, 0.42).rotateY(x * 0.4).translate(x * 0.27, 0.4, 0.5), { s: 'matt', c: '#ffe8c8', c2: '#e8a88a' }).teil(F.kugel(0.225, b.n(8, 3)).scale(1, 1, 0.5).rotateY(x * 0.36).translate(x * 0.27, 0.4, 0.57), { s: 'licht', c: '#ffb82a', c2: '#ff7a1a' }).teil(F.kugel(0.14, b.n(6, 3)).scale(1, 1, 0.5).rotateY(x * 0.3).translate(x * 0.26, 0.4, 0.645), { s: 'glanz', c: '#1a1040', c2: '#4a3a9a' }).teil(F.kugel(0.045, 2).translate(x * 0.26 - 0.05, 0.47, 0.7), { s: 'licht', c: '#ffffff' });
          b.teil(wurst([v3(x * 0.3, 0.72, 0.1), v3(x * 0.46, 0.95, 0.08), v3(x * 0.66, 1.16, 0)], (t) => 0.17 * (1 - t) ** 0.8, b.n(10, 5), b.n(12, 6)), { s: 'boden' });
          const um = { art: 'wiege', t: 1.7, amp: 0.1, ph: x > 0 ? 0 : 3.14, piv: v3(x * 0.6, 0.1, 0), ax: v3(0, 0, 1) } as const; ([[7, 0.95, -0.02], [6, 0.68, 0.05], [5, 0.42, 0.1]] as const).forEach(([z, L, o], i) => { for (let j = 0; j < z; j++) { const k = j / (z - 1); b.teil(F.blatt(0.24, 0.12, b.n(4, 2)).scale(L, L, L).rotateZ(3.1416 - x * (0.2 + 0.75 * k)).rotateY(x * (0.5 - 0.5 * k)).translate(x * (0.6 + 0.03 * i), 0.12 - 0.02 * i, 0.3 - 0.45 * k + o), { s: 'matt', c: ['#4a4ad8', '#5a7aff', '#8ac8ff'][i]!, c2: ['#2a1a80', '#3a3ac0', '#4a7af0'][i]!, um }); } });
          for (let i = -1; i < 2; i++) b.teil(F.kugel(0.075, 2).scale(0.8, 1, 1.3).translate(x * 0.25 + i * 0.1, -1.0, 0.24), { s: 'glanz', c: '#ffb03a', c2: '#ffe08a' });
        }
        b.teil(F.kegel(0.09, 0.24, 6).rotateX(2.5).translate(0, 0.32, 0.72), { s: 'glanz', c: '#ffb03a', c2: '#ff7a3a' });
        // Ast mit Blättern
        b.teil(wurst([v3(-1.4, -1.0, 0), v3(-0.6, -1.12, 0.06), v3(0.3, -1.12, 0.08), v3(1.0, -1.05, 0), v3(1.4, -0.86, -0.05)], (t) => 0.13 - 0.07 * t, b.n(24, 11), b.n(10, 6), (a, t) => 1 + 0.12 * Math.sin(a * 3 + t * 9)), { s: 'holz', c: '#c87a8a', c2: '#5a2a5a' });
        for (const [x, r] of [[-1.25, 0.6], [-1.0, -0.7], [0.9, 0.7], [1.2, -0.5], [1.36, 0.4]] as const) b.teil(F.blatt(0.4, 0.3, b.n(3, 1)).scale(0.36, 0.36, 0.36).rotateZ(r).translate(x, -0.96, 0.03), { s: 'matt', c: '#4af0b0', c2: '#0f7a7a' });
        b.mond(stern(1, 0.5), STERN, { r: 1.32, size: 0.12, t: 0.4, neig: 0.4 }); b.mond(stern(1, 0.5), STERN, { r: 1.4, size: 0.08, t: 0.4, ph: 2.2, neig: 0.4 }); b.funken({ n: 26, c: '#ffe08a', c2: '#8af0ff', art: 'glueh', size: 1.5, r: 1.25 });
      },
    },
    glimmerling: {
      f: ['#2ab89a', '#0f4a6a', '#d8ff6a', '#5a3ad0'], v: 3, bau: (b) => {
        b.neig = 0.04; b.kipp = 0.18; b.tempo = 0.2; const w = vnoise(4);
        b.teil(F.knolle(b.n(20, 8), (v) => (v.y > 0 ? 1.0 : 1.0 + 0.2 * w(v.x * 3, 2, v.z * 3) * -v.y)).scale(1, 0.5, 1).translate(0, -0.98, 0), { s: 'boden' });
        for (let i = 0; i < b.n(46, 22); i++) { const a = i * 2.4, r = 0.95 * Math.sqrt((i + 1) / 47), y = -0.98 + 0.5 * Math.sqrt(Math.max(0, 1 - r * r)) - 0.03, h = 0.25 + 0.3 * b.z.next() * (r > 0.5 ? 1.3 : 0.7); b.teil(F.blatt(0.14, 0.7, b.n(3, 2)).scale(h, h, h).rotateX(0.15 + 0.3 * r).rotateY(1.57 - a).translate(Math.cos(a) * r, y, Math.sin(a) * r), { s: 'glanz', c: i % 3 ? '#3ad8a0' : '#5af0e0', c2: '#8a7aff', um: { art: 'wiege', t: 1.4, amp: 0.08, ph: i, piv: v3(Math.cos(a) * r, y, Math.sin(a) * r), ax: v3(1, 0, 0.4) } }); }
        for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.5, x = Math.cos(a) * 0.72, z = Math.sin(a) * 0.72, h = 0.3 + 0.1 * (i % 2); b.teil(F.zyl(0.016, 0.012, h, 5).translate(x, -0.66, z), { s: 'matt', c: '#3ad8a0' }); for (let j = 0; j < 5; j++) b.teil(F.blatt(0.45, 0.35, b.n(2, 1)).scale(0.17, 0.17, 0.17).rotateX(0.55).rotateY(j * 1.257).translate(x, -0.66 + h, z), { s: 'licht', c: '#a86aff', c2: '#5a2af0' }); b.teil(F.kugel(0.05, 2).translate(x, -0.6 + h, z), { s: 'licht', c: '#8af0ff', c2: '#3a8aff' }); }
        // das große Glühwürmchen schwebt darüber
        const um = { art: 'schweb', t: 1.3, amp: 0.07 } as const, e = stell(b, 0.15, 1.12, v3(0, 0.36, 0)), D = { s: 'glanz', c: '#3a2a8a', c2: '#8a7aff', um } as const;
        e.teil(wurst([v3(0, -0.02, 0.05), v3(0, -0.14, -0.25), v3(0, -0.34, -0.5), v3(0, -0.6, -0.62)], (t) => 0.36 * Math.sin(0.5 + t * 2.3) ** 0.8 * (1 + 0.045 * Math.sin(t * 40)), b.n(34, 15), b.n(24, 11)), { s: 'licht', c: '#c8f02a', c2: '#3ad84a', um });
        e.teil(F.kugel(0.3, b.n(9, 4)).scale(1.05, 0.95, 1).translate(0, 0.06, 0.14), D).teil(F.kugel(0.33, b.n(10, 4)).scale(1.08, 0.98, 0.95).translate(0, 0.26, 0.42), D); for (const x of [-1, 1]) { e.teil(F.kugel(0.13, b.n(6, 3)).scale(0.85, 1.15, 0.6).translate(x * 0.16, 0.3, 0.67), { s: 'glanz', c: '#fff8ff', c2: '#c8f0ff', um }).teil(F.kugel(0.085, b.n(5, 2)).scale(0.85, 1.15, 0.5).translate(x * 0.155, 0.29, 0.735), { s: 'glanz', c: '#1a0f3a', um }).teil(F.kugel(0.028, 1).translate(x * 0.155 - 0.03, 0.34, 0.785), { s: 'licht', c: '#ffffff', um }).teil(F.kugel(0.06, 2).scale(1, 0.6, 0.4).translate(x * 0.27, 0.17, 0.65), { s: 'licht', c: '#ff7ab0', c2: '#ff5a9a', um });
          e.teil(F.rohr([v3(x * 0.1, 0.52, 0.45), v3(x * 0.2, 0.78, 0.5), v3(x * 0.36, 0.88, 0.62)], 0.02, b.n(10, 5), 5), D).teil(F.kugel(0.06, 2).translate(x * 0.37, 0.89, 0.63), { s: 'licht', c: '#d8ff4a', c2: '#5ae84a', um });
          const fl = { art: 'wiege', t: 5, amp: 0.13, ph: x > 0 ? 0 : 3.14, piv: v3(x * 0.1, 0.63, 0), ax: v3(0, 0, 1) } as const; for (const [L, a, c, c2] of [[0.95, 0.85, '#8ae8ff', '#d89aff'], [0.7, 1.4, '#a8ffe0', '#8a9aff']] as const) e.teil(F.blatt(0.3, 0.1, b.n(6, 3)).scale(L, L, L).rotateX(-0.5).rotateZ(-x * a).translate(x * 0.1, 0.2, 0), { s: 'boden2', glow: FLUEGEL, c, c2, um: fl }); }
        e.teil(F.rohr([v3(-0.05, 0.14, 0.735), v3(0, 0.115, 0.74), v3(0.05, 0.14, 0.735)], 0.012, 6, 5), { s: 'licht', c: '#ffe08a', um });
        b.funken({ n: 40, c: '#d8ff5a', c2: '#8affd0', art: 'glueh', size: 2, r: 1.2 });
      },
    },
    traumfaenger: {
      f: ['#e8a0ff', '#6a3ad8', '#8af0ff', '#ffd88a'], v: 4, bau: (b0) => {
        b0.neig = 0; b0.tempo = 0.05; const R = 0.92, Y = 0.42, UM = { art: 'wiege', t: 0.7, amp: 0.3, piv: v3(0, 0, 0), ax: v3(0, 1, 0) } as const, b: Bauer = { n: (x, m) => b0.n(x, m), teil: (g, a = {}) => { b0.teil(g.clone().translate(0, a.s === 'boden' ? 0 : Y, 0), { ...a, um: a.um ?? UM }); return b; } };
        b.teil(F.reif(R, 0.075, b.n(90, 36)).rotateX(1.5708).translate(0, Y, 0), { s: 'boden' }); for (let i = 0; i < 9; i++) b.teil(F.reif(0.095, 0.028, b.n(14, 7)).rotateX(1.5708).rotateY(1.5708).translate(R, 0, 0).rotateZ(i * 0.698 + 0.2), GOLD);
        // gewebtes Netz: jede Runde hängt in den Bögen der vorigen
        const N = 9; let r0 = R - 0.05; for (let k = 0; k < 5; k++) { const r1 = r0 * 0.77, o = (k * Math.PI) / N; for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832 + o, p = v3(Math.cos(a) * r0, Math.sin(a) * r0, 0), q = v3(Math.cos(a + Math.PI / N) * r1, Math.sin(a + Math.PI / N) * r1, 0), s = v3(Math.cos(a + (2 * Math.PI) / N) * r0, Math.sin(a + (2 * Math.PI) / N) * r0, 0); b.teil(F.rohr([p, p.clone().lerp(q, 0.5).multiplyScalar(0.98), q, q.clone().lerp(s, 0.5).multiplyScalar(0.98), s], 0.011, b.n(8, 4), 4), { s: 'licht', c: '#a8d8ff', c2: '#8a7aff' }); if ((i + k) % 2 === 0) b.teil(F.kugel(0.034, b.n(2, 1)).translate(q.x, q.y, 0), { s: 'licht', c: k % 2 ? '#ffd84a' : '#5af0ff', c2: k % 2 ? '#ff9a3a' : '#3a8aff' }); } r0 = r1; }
        // Mond im Herzen des Netzes
        b.teil(sichel(b, 0.17, 0.07, 0), { s: 'licht', c: '#ffd84a', c2: '#ff9a3a' }).teil(stern(0.07, 0.5).translate(0.06, 0.02, 0), { s: 'licht', c: '#8af0ff', c2: '#5a8aff' });
        // Federn und Perlen
        const feder = (x: number, y: number, l: number, L: number, k: number, c: string, c2: string): void => { b.teil(F.zyl(0.012, 0.012, l, 4).translate(x, y - l, 0), GOLD); for (let i = 0; i < 3; i++) b.teil(F.kugel(0.055 - 0.008 * i, b.n(4, 2)).translate(x, y - l * (0.35 + 0.28 * i), 0), { s: i % 2 ? 'glanz' : 'licht', c: ['#5af0e0', '#ff7ac8', '#ffd84a'][i]!, c2: '#ffffff' }); b.teil(F.zyl(0.03, 0.045, 0.1, 7).translate(x, y - l - 0.06, 0), GOLD); for (const d of [0, 1]) b.teil(F.blatt(0.2, 0.18, b.n(9, 4)).scale(L, L, L).rotateZ(3.1416 + k + (d ? 0.12 : -0.1)).rotateY(d * 0.6).translate(x, y - l, 0.012 * d), { s: 'glanz', c, c2 }); };
        feder(0, -R, 0.3, 0.78, 0, '#7a5aff', '#8af0ff'); feder(-0.56, -0.73, 0.28, 0.66, -0.08, '#ff6ac0', '#ffd0a0'); feder(0.56, -0.73, 0.28, 0.66, 0.08, '#3ac8e0', '#c8a0ff');
        b.teil(F.rohr([v3(0, R, 0), v3(-0.07, R + 0.14, 0), v3(0, R + 0.26, 0), v3(0.07, R + 0.14, 0), v3(0, R, 0)], 0.022, b.n(20, 10), 5), { s: 'stoff', c: '#ffc84a', c2: '#ff7ac0' });
        b0.funken({ n: 36, c: '#8ae8ff', c2: '#ffb0f0', art: 'kreis', size: 1.2, r: 1.1 });
      },
    },
    daunenstern: {
      f: ['#6a7aff', '#2f2aa8', '#ffd86a', '#ffffff'], v: 5, bau: (b) => {
        b.neig = 0.06; b.kipp = 0.62; b.tempo = 0.18; const po = (x: number): number => Math.sign(x) * Math.abs(x) ** 0.62;
        // Kissen: aufgeplustertes Quadrat mit Paspel und Quasten
        const kis = (u: number, w: number): V => { const a = u * 6.2832, t = (w - 0.5) * 3.1416, c = Math.max(0, Math.cos(t)), q = 1.12 * c ** 0.75, zi = 1 + 0.13 * Math.abs(Math.sin(2 * a)) ** 3; return v3(po(Math.cos(a)) * q * zi, -0.42 + Math.sin(t) * 0.42 * (0.62 + 0.38 * Math.sin(t) ** 2) * 1.05, po(Math.sin(a)) * q * zi); }; b.teil(haut(b.n(80, 32), b.n(26, 11), kis), { s: 'boden' });
        b.teil(F.rohr(Array.from({ length: 40 }, (_, i) => kis(i / 40, 0.5)), 0.035, b.n(110, 44), 6, true), { s: 'glanz', c: '#ffd86a', c2: '#ff9a5a' }); for (let i = 0; i < 4; i++) { const p = kis(i / 4 + 0.125, 0.5), n = v3(p.x, 0, p.z).normalize(); b.teil(F.stelle(F.kugel(0.085, b.n(4, 2)), p.clone().addScaledVector(n, 0.05), n), GOLD).teil(F.stelle(F.dreh([[0, 0], [0.055, 0.03], [0.1, 0.24], [0, 0.25]], b.n(12, 6)), p.clone().addScaledVector(n, 0.1), n.clone().setY(-0.25)), { s: 'stoff', c: '#ff9ac8', c2: '#ffd86a' }); }
        // der schlafende Stern
        const um = { art: 'puls', t: 1.5, amp: 0.025, piv: v3(0, 0, 0) } as const, T = (g: G): G => g.rotateX(-1.12).translate(0, 0.3, -0.12);
        b.teil(T(haut(b.n(80, 40), b.n(18, 8), (u, w) => { const a = u * 6.2832, t = (w - 0.5) * 3.1416, z = 0.5 + 0.5 * Math.cos((a - 1.5708) * 5), r = (0.5 + 0.36 * z ** 1.5) * Math.max(0, Math.cos(t)) ** 0.8; return v3(Math.cos(a) * r, Math.sin(a) * r, -Math.sin(t) * 0.27); })), { s: 'glanz', c: '#ffc83a', c2: '#fff0a0', glow: 0.35, um });
        const g = { um } as Anstrich, h = (gg: G): G => T(gg.translate(0, 0.1, 0)); for (const x of [-1, 1]) b.teil(h(F.rohr([v3(x * 0.28, 0.06, 0.26), v3(x * 0.2, 0.0, 0.285), v3(x * 0.1, 0.05, 0.285)], 0.02, b.n(10, 5), 5)), { s: 'matt', c: '#7a2a5a', ...g }).teil(h(F.kugel(0.075, 2).scale(1, 0.65, 0.4).translate(x * 0.32, -0.08, 0.235)), { s: 'licht', c: '#ff7a8a', c2: '#ff5a7a', ...g }); b.teil(h(F.kugel(0.04, 2).scale(1, 1.2, 0.5).translate(0, -0.08, 0.28)), { s: 'glanz', c: '#a83a5a', ...g });
        // Decke aus Nachtstoff
        b.teil(doppelt(haut(b.n(40, 18), b.n(20, 9), (u, w) => { const x = (0.5 - u) * 1.9, z = 0.28 + w * 0.86, k = Math.cos(x * 1.35); return v3(x * (1 - 0.05 * w), 0.06 + 0.5 * Math.max(0, k) * (1 - w * w * 0.75) - 0.25 * w ** 3 + 0.03 * Math.sin(x * 9 + w * 5) - 0.12 * x * x, z); }, false)), { s: 'boden2', glow: STOFF, c: '#d84ab0', c2: '#ffe08a', um }).teil(F.rohr(Array.from({ length: 13 }, (_, i) => { const x = (0.5 - i / 12) * 1.92; return v3(x, 0.09 + 0.5 * Math.max(0, Math.cos(x * 1.35)) - 0.12 * x * x, 0.27); }), 0.06, b.n(36, 16), b.n(8, 5)), { s: 'laub', c: '#ffffff', c2: '#c8b0ff', um });
        for (let i = 0; i < 3; i++) b.teil(F.platte([[-0.5, 0.5], [0.5, 0.5], [0.5, 0.28], [-0.12, -0.28], [0.5, -0.28], [0.5, -0.5], [-0.5, -0.5], [-0.5, -0.28], [0.12, 0.28], [-0.5, 0.28]], 0.25).scale(0.14 + 0.06 * i, 0.14 + 0.06 * i, 0.3).rotateX(-0.5).translate(0.42 + 0.22 * i, 0.72 + 0.27 * i, -0.45 - 0.08 * i), { s: 'licht', c: ['#8af0ff', '#c8a0ff', '#ff9ad8'][i]!, c2: '#8a7aff', um: { art: 'schweb', t: 1.2, amp: 0.05, ph: i } });
        b.funken({ n: 30, c: '#ffe8a0', c2: '#c8b0ff', art: 'steig', size: 1.4, r: 1.15 });
      },
    },
    wunschritt: {
      f: ['#ffe04a', '#ff8a2a', '#fff4b0', '#ff6ad0'], v: 6, bau: (b0) => {
        b0.neig = 0; b0.kipp = 0.1; b0.tempo = 0.16; const b = stell(b0, 0, 1, v3(0, 0.04, 0)), K = v3(0.62, 0.42, 0), Q = [K, v3(0.05, 0.3, -0.28), v3(-0.5, -0.05, -0.12), v3(-1.0, -0.6, 0.3), v3(-1.3, -1.02, 0.42)], c = new THREE.CatmullRomCurve3(Q), um = { art: 'wiege', t: 1.2, amp: 0.1, piv: K, ax: v3(0, 0, 1) } as const;
        // dicker Stern mit wachem Gesicht
        const S = (g: G): G => g.rotateZ(-0.25).translate(K.x, K.y, K.z); b.teil(S(haut(b.n(90, 40), b.n(20, 9), (u, w) => { const a = u * 6.2832, t = (w - 0.5) * 3.1416, z = 0.5 + 0.5 * Math.cos((a - 1.5708) * 5), r = (0.42 + 0.32 * z ** 1.4) * Math.max(0, Math.cos(t)) ** 0.8; return v3(Math.cos(a) * r, Math.sin(a) * r, -Math.sin(t) * 0.33); })), { s: 'boden', um });
        for (const z of [-1, 1]) { for (const x of [-1, 1]) b.teil(S(F.kugel(0.07, b.n(5, 2)).scale(0.85, 1.35, 0.5).translate(x * 0.14, 0.06, z * 0.32)), { s: 'glanz', c: '#5a1a5a', um }).teil(S(F.kugel(0.024, 1).translate(x * 0.14 - 0.02, 0.1, z * 0.355)), { s: 'licht', c: '#ffffff', um }).teil(S(F.kugel(0.06, 2).scale(1, 0.6, 0.4).translate(x * 0.27, -0.05, z * 0.28)), { s: 'licht', c: '#ff6a8a', c2: '#ff4a7a', um }); b.teil(S(F.rohr([v3(-0.07, -0.07, z * 0.325), v3(0, -0.12, z * 0.33), v3(0.07, -0.07, z * 0.325)], 0.018, b.n(8, 4), 5)), { s: 'matt', c: '#5a1a5a', um }); }
        // Regenbogenschweif aus fünf Bändern
        const n = b.n(46, 20), fr = c.computeFrenetFrames(n), pt = c.getSpacedPoints(n); (['#ff4a7a', '#ff9a2a', '#5af08a', '#3ac8ff', '#a85aff'] as const).forEach((f, i) => { b.teil(doppelt(haut(b.n(5, 3), n, (u, w) => { const j = Math.round((0.1 + 0.9 * w) * n), k = (i - 2) * 0.17 * (1 + 0.8 * w) + (u - 0.5) * 0.15 * (1 + 0.8 * w), wo = 0.09 * Math.sin(w * 9 + i * 0.7) * w; return pt[j]!.clone().addScaledVector(v3(-0.45, 0.85, 0.15), k).addScaledVector(fr.binormals[j]!, wo).add(v3(0, 0, 0.1 * (1 - ((i - 2) / 2) ** 2))); }, false)), { s: 'boden2', c: f, c2: ['#ff8a9a', '#ffd03a', '#a0ff5a', '#5ae8ff', '#e07aff'][i]!, um: { art: 'wiege', t: 1.2, amp: 0.035, ph: 0.4 * i, piv: K, ax: v3(0, 0, 1) } }); });
        // Wunschbriefe und kleine Sterne reiten mit
        for (const [t, y, z, r] of [[0.36, 0.5, 0.25, 0.3], [0.58, 0.55, -0.2, -0.2], [0.55, -0.42, 0.3, 0.5], [0.8, 0.5, 0.1, 0.15], [0.84, -0.4, -0.15, -0.4]] as const) { const p = c.getPointAt(t).add(v3(0, y, z)), o = (g: G): G => g.rotateZ(r).rotateY(r * 2).translate(p.x, p.y, p.z), u = { art: 'schweb', t: 1.5, amp: 0.06, ph: t * 20 } as const; b.teil(o(F.platte([[-0.15, -0.1], [0.15, -0.1], [0.15, 0.1], [-0.15, 0.1]], 0.03)), { s: 'matt', c: '#fff8ea', c2: '#ffd0e0', um: u }).teil(o(F.platte([[-0.15, 0.1], [0, -0.03], [0.15, 0.1]], 0.05)), { s: 'matt', c: '#ffd8b8', c2: '#ff9ab0', um: u }).teil(o(F.zyl(0.034, 0.034, 0.075, b.n(12, 6)).translate(0, -0.0375, 0).rotateX(1.5708).translate(0, -0.02, 0)), { s: 'glanz', c: '#ff3a6a', c2: '#ffa0b8', um: u }); }
        for (let i = 0; i < 9; i++) { const p = c.getPointAt(0.22 + i * 0.085); b.teil(stern(0.05 + 0.025 * (i % 3), 0.5).rotateY(i).translate(p.x + 0.3 * Math.sin(i * 2.4), p.y + 0.42 * Math.cos(i * 2.4), p.z + 0.2 * Math.sin(i * 1.3)), { s: 'licht', c: ['#ffe07a', '#8af0ff', '#ff9ae0'][i % 3]!, c2: '#ff9a4a', um: { art: 'schweb', t: 1.3, amp: 0.07, ph: i } }); }
        b0.funken({ n: 50, c: '#ffe08a', c2: '#ffa0f0', art: 'fall', size: 1.5, r: 1.1 });
      },
    },
    mondreigen: {
      f: ['#fff0c0', '#e0a86a', '#2a3aa8', '#8a9aff'], v: 7, bau: (b) => {
        b.neig = 0.12; b.kipp = 0.5; b.tempo = 0.25; for (let i = 0; i < 8; i++) { const a = i * 0.7854; b.teil(F.kugel(0.29, b.n(9, 3)).translate(Math.cos(a) * 1.18, 0, Math.sin(a) * 1.18), { s: 'boden' }); }
        b.teil(F.reif(1.18, 0.035, b.n(80, 34)), GOLD).teil(F.reif(0.8, 0.028, b.n(60, 26)), GOLD); for (let i = 0; i < 16; i++) { const a = (i + 0.5) * 0.3927; b.teil(F.zyl(0.014, 0.014, 0.38, 5).rotateZ(-1.5708).translate(0.8, 0, 0).rotateY(-a), GOLD).teil(i % 2 ? stern(0.075, 0.5).rotateX(-1.1).translate(0, 0, 0.8).rotateY(1.5708 - a) : F.kugel(0.04, b.n(2, 1)).translate(Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8), STERN); }
        // die Nacht selbst in der Mitte
        b.teil(F.kugel(0.5, b.n(14, 6)), { s: 'boden2', glow: STOFF, c: '#4a2ac8', c2: '#ffe08a', um: { art: 'dreh', t: -0.3 } }).teil(F.reif(0.58, 0.022, b.n(50, 22)).rotateX(1.2), { ...GOLD, um: { art: 'dreh', t: 0.5, ax: v3(0.2, 1, 0) } }).teil(F.reif(0.62, 0.022, b.n(50, 22)).rotateZ(1.1), { ...GOLD, um: { art: 'dreh', t: -0.4, ax: v3(0, 1, 0.3) } });
        for (const s of [1, -1]) b.teil(F.gem(6, 0.34, 0.07).rotateX(s > 0 ? 0 : 3.1416).translate(0, s * 0.48, 0), { s: 'kristall', c: '#8af0ff', c2: '#3a4af0', glow: 0.2 });
        b.funken({ n: 34, c: '#ffe8b0', c2: '#8a9aff', art: 'kreis', size: 1.2, r: 1.3 });
      },
    },
    himmelsauge: {
      f: ['#4a9ab8', '#3a2a80', '#ffe07a', '#ffffff'], v: 8, bau: (b) => {
        b.neig = 0.04; b.kipp = 0.16; b.tempo = 0.18; const w = vnoise(23), n = b.n(48, 20);
        b.teil(F.knolle(b.n(22, 9), (v) => (v.y > 0 ? Math.min(1.08, 0.32 / v.y) : 1.08 + 0.3 * w(v.x * 3, v.y * 3, v.z * 3) * -v.y)).scale(1, 0.85, 1).translate(0, -0.86, 0), { s: 'boden' });
        // Rundbau mit Fenstern, Kuppel mit Spalt
        b.teil(F.dreh([[0.74, -0.62], [0.72, -0.56], [0.66, -0.54], [0.66, -0.08], [0.72, -0.06], [0.73, 0.0], [0.6, 0.02]], n), { s: 'matt', c: '#f0e0ff', c2: '#9a7ae0' }); for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.1; if (i !== 2) b.teil(F.platte([[-0.07, 0], [0.07, 0], [0.07, 0.17], [0, 0.25], [-0.07, 0.17]], 0.05).translate(0, -0.42, 0.66).rotateY(1.5708 - a), { s: 'licht', c: '#ffc03a', c2: '#ff8a2a' }); }
        b.teil(F.platte([[-0.12, 0], [0.12, 0], [0.12, 0.24], [0, 0.36], [-0.12, 0.24]], 0.07).translate(0, -0.6, 0.66).rotateY(0.075), { s: 'holz', c: '#c85a8a', c2: '#6a2a6a' }); for (let i = 0; i < 3; i++) b.teil(F.box(0.34, 0.06, 0.12).translate(0, -0.62 - 0.045 * i, 0.74 + 0.1 * i).rotateY(0.075), { s: 'fels', c: '#c8b8ff', c2: '#6a5ac0' });
        const sp = 0.3, kup = (R: number, a0: number, a1: number, nn: number): G => haut(nn, b.n(14, 7), (u, t) => { const a = a0 + (a1 - a0) * u, th = 1.5708 * (1 - t); return v3(Math.sin(th) * Math.sin(a) * R, Math.cos(th) * R, Math.sin(th) * Math.cos(a) * R); }, false); b.teil(doppelt(kup(0.68, 6.2832 - sp, sp, b.n(44, 20))), { s: 'metall', c: '#8a7aff', c2: '#ff9ad8' }).teil(kup(0.55, 6.2832, 0, b.n(20, 10)), { s: 'licht', c: '#3a2a9a', c2: '#1a0f50' }); for (const s of [-1, 1]) b.teil(F.rohr(Array.from({ length: 9 }, (_, i) => { const th = 1.5 * (1 - i / 8); return v3(Math.sin(th) * Math.sin(s * sp) * 0.69, Math.cos(th) * 0.69, Math.sin(th) * Math.cos(sp) * 0.69); }), 0.03, b.n(20, 10), 5), GOLD); b.teil(F.reif(0.7, 0.045, n).translate(0, 0.02, 0), GOLD);
        // Fernrohr blickt durch den Spalt, vorne leuchtet die Linse
        const T = (g: G): G => g.rotateX(0.82).translate(0, 0.16, 0.08); b.teil(T(F.zyl(0.13, 0.17, 0.75, b.n(20, 10))), { s: 'metall', c: '#ffd87a', c2: '#ff9a7a' }).teil(T(F.zyl(0.185, 0.2, 0.5, b.n(20, 10)).translate(0, 0.7, 0)), { s: 'metall', c: '#ffe8a8', c2: '#c8703a' }).teil(T(F.reif(0.205, 0.035, b.n(24, 12)).translate(0, 1.2, 0)), GOLD).teil(T(F.reif(0.18, 0.03, b.n(24, 12)).translate(0, 0.72, 0)), GOLD).teil(T(F.kugel(0.18, b.n(6, 3)).scale(1, 0.35, 1).translate(0, 1.2, 0)), { s: 'licht', c: '#5af0ff', c2: '#3a6aff' });
        // Planetenmodell auf der Kuppel, Bäume
        b.teil(F.zyl(0.03, 0.02, 0.2, 6).translate(0, 0.66, -0.1), GOLD).teil(F.kugel(0.1, b.n(5, 2)).translate(0, 0.94, -0.1), STERN); for (const [r, t, c, c2] of [[0.24, 0.9, '#ff7ab0', '#c83af0'], [0.36, -0.6, '#6af0d0', '#2a8af0']] as const) { const um = { art: 'dreh', t, piv: v3(0, 0.94, -0.1), ax: v3(0.25, 1, 0.1) } as const; b.teil(F.reif(r, 0.012, b.n(36, 16)).translate(0, 0.94, -0.1), { ...GOLD, um }).teil(F.kugel(0.055, b.n(4, 2)).translate(r, 0.94, -0.1), { s: 'licht', c, c2, um }); }
        for (const [x, z, s] of [[-0.86, 0.35, 1.1], [0.88, 0.2, 1], [-0.75, -0.55, 1.2], [0.7, -0.62, 1.1], [0.0, -0.95, 1]] as const) for (let i = 0; i < 3; i++) b.teil(F.kegel(0.15 - 0.035 * i, 0.22, b.n(10, 6)).scale(s, s, s).translate(x, -0.62 + 0.13 * i * s, z), { s: 'laub', c: '#4ae0c0', c2: '#1a4a8a' });
        b.mond(F.kugel(1, b.n(5, 2)), { s: 'licht', c: '#ffd86a', c2: '#ff9a5a' }, { r: 1.45, size: 0.12, t: 0.35, ph: 2, neig: 0.45 }); b.mond(stern(1, 0.5), STERN, { r: 1.5, size: 0.08, t: 0.35, ph: 4, neig: 0.45 }); b.funken({ n: 40, c: '#ffe8a0', c2: '#8af0ff', art: 'glueh', size: 1.7, r: 1.3 });
      },
    },
    sternenfuhre: {
      f: ['#4a6aff', '#2a1a9a', '#c06aff', '#ffe8b0'], v: 9, bau: (b0) => {
        b0.neig = 0; b0.kipp = 0.2; b0.tempo = 0.14; const b = stell(b0, -0.5, 1, v3(-0.12, 0.02, 0));
        // Ladung: Sterne, Monde und ein kleiner Planet
        for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.155 * Math.sqrt(i), x = Math.cos(a) * r * 1.35 - 0.12, z = Math.sin(a) * r * 0.72, s = 0.2 + 0.06 * (i % 3), y = 0.42 - r * 0.42 + 0.04 * (i % 2); b.teil(stern(s, 0.5).rotateZ(i * 0.9).rotateX(-0.35 * Math.sign(z || 1)).rotateY(0.5 * Math.sin(i * 2.1)).translate(x, y, z), { s: 'glanz', glow: 0.35, c: ['#ffb82a', '#ff9a2a', '#ffd04a'][i % 3]!, c2: '#ff6a4a', um: { art: 'schweb', t: 1.6, amp: 0.02, ph: i } }); }
        b.teil(sichel(b, 0.3, 0.12, 0.6).translate(-0.32, 0.72, 0), { s: 'licht', c: '#ffd86a', c2: '#ff9ad0' }).teil(F.kugel(0.16, b.n(7, 3)).translate(0.26, 0.62, 0.08), { s: 'glanz', c: '#3ae0c8', c2: '#b0fff0' }).teil(F.reif(0.25, 0.022, b.n(30, 14)).rotateX(0.35).rotateZ(0.3).translate(0.26, 0.62, 0.08), { s: 'licht', c: '#ff9ad8', c2: '#c84af0' });
        // vier Räder aus Licht
        for (const x of [-0.62, 0.46]) for (const s of [-1, 1]) { const m = v3(x, -0.42, s * 0.58), um = { art: 'dreh', t: -0.9, piv: m, ax: v3(0, 0, 1) } as const, o = (g: G): G => g.translate(m.x, m.y, m.z); b.teil(o(F.reif(0.38, 0.042, b.n(40, 18)).rotateX(1.5708)), { ...GOLD, um }).teil(o(F.reif(0.3, 0.014, b.n(32, 14)).rotateX(1.5708)), { s: 'licht', c: '#8af0ff', c2: '#5a7aff', um }).teil(o(stern(0.15, 0.7)), { ...STERN, um }); for (let i = 0; i < 8; i++) b.teil(o(F.zyl(0.02, 0.012, 0.3, 5).translate(0, 0.08, 0).rotateZ(i * 0.785)), { ...GOLD, um }); b.teil(F.kugel(0.055, 1).translate(m.x, m.y, m.z + s * 0.09), { s: 'licht', c: '#8af0ff', c2: '#5a7aff' }); }
        for (const x of [-0.62, 0.46]) b.teil(F.zyl(0.035, 0.035, 1.16, 6).translate(0, -0.58, 0).rotateX(1.5708).translate(x, -0.42, 0), GOLD);
        // Deichsel mit drei großen Sternen, vier weitere an den Ecken: das Bild vom Großen Wagen
        const D = [v3(0.82, 0.0, 0), v3(1.1, 0.16, 0), v3(1.34, 0.46, 0), v3(1.62, 0.56, 0)]; b.teil(wurst(D, (t) => 0.045 - 0.015 * t, b.n(16, 8), 6), GOLD); for (const p of [D[1]!, D[2]!, D[3]!]) b.teil(stern(0.15, 0.55).translate(p.x, p.y, p.z), { s: 'licht', c: '#ffe88a', c2: '#ffb03a', um: { art: 'puls', t: 2, amp: 0.14, ph: p.x * 5, piv: p } });
        for (const x of [-0.98, 0.84]) for (const s of [-1, 1]) { const p = v3(x, 0.24, s * 0.52); b.teil(stern(0.12, 0.55).rotateY(0.4).translate(p.x, p.y, p.z), { s: 'licht', c: '#ffe88a', c2: '#ffb03a', um: { art: 'puls', t: 2, amp: 0.14, ph: x + s, piv: p } }); }
        // Lichtspur unter den Rädern
        for (const s of [-1, 1]) b.teil(doppelt(haut(3, b.n(24, 11), (u, t) => v3(1.0 - t * 2.35, -0.83 - 0.12 * Math.sin(t * 3.14) + 0.05 * Math.sin(t * 9), s * (0.58 + 0.12 * t) + (u - 0.5) * 0.18), false)), { s: 'boden2', c: '#3a6aff', c2: '#ff5ad8' });
        // Wagenkasten als Sternbild: geschliffene Nacht mit leuchtenden Kanten
        const wand = (x0: number, x1: number, z0: number, z1: number, y: number): V[] => [v3(x0, y, z0), v3(x1, y, z0), v3(x1, y, z1), v3(x0, y, z1)], ku = [...wand(-0.74, 0.58, -0.34, 0.34, -0.3), ...wand(-0.88, 0.74, -0.46, 0.46, -0.04), ...wand(-0.98, 0.84, -0.52, 0.52, 0.24)], pos = ku.flatMap((p) => [p.x, p.y, p.z]), ix: number[] = [0, 1, 2, 0, 2, 3]; for (const o of [0, 4]) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; ix.push(o + i, o + 4 + i, o + j, o + j, o + 4 + i, o + 4 + j); }
        const tub = new THREE.BufferGeometry(); tub.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tub.setIndex(ix); sternbild(b, [kanten(tub)]);
        b0.ring({ c: '#a8c0ff', c2: '#c06aff', art: 'staub', r0: 1.35, r1: 1.8, neig: 0.12, alpha: 0.65 }); b0.funken({ n: 60, c: '#ffe8a0', c2: '#8ab8ff', art: 'fall', size: 1.5, r: 1.2 });
      },
    },
    mondfalter: {
      f: ['#8affe0', '#4a3af0', '#ff6ad8', '#ffe88a'], v: 10, bau: (b) => {
        b.neig = 0.05; b.kipp = -0.08; b.tempo = 0.1;
        // Flügel als Fächer um die Schulter: vorn groß, hinten mit langem Schweif
        for (const s of [-1, 1]) { const um = { art: 'wiege', t: 1.6, amp: 0.26, ph: s > 0 ? 0 : 3.1416, piv: v3(s * 0.06, 0, 0), ax: v3(0, 1, 0) } as const;
          const fl = (nu: number, a0: number, a1: number, L: (k: number) => number, z: number, y: number): G => doppelt(haut(b.n(nu, 14), b.n(12, 5), (u, w) => { const k = s > 0 ? u : 1 - u, a = a0 + (a1 - a0) * k, r = w * L(k); return v3(s * (0.05 + Math.cos(a) * r), y + Math.sin(a) * r, z + 0.16 * (r / 1.4) ** 2 + 0.02 * Math.sin(k * 26) * w); }, false));
          b.teil(fl(44, -0.5, 1.12, (k) => 0.95 + 0.5 * Math.exp(-((k - 0.74) ** 2) * 13) + 0.02 * Math.sin(k * 40), 0.03, 0.12), { s: 'boden', um });
          b.teil(fl(56, -1.45, -0.18, (k) => 0.72 + 0.16 * Math.sin(k * 3.1416) + 0.88 * Math.exp(-((k - 0.2) ** 2) * 150) + 0.015 * Math.sin(k * 50), -0.03, -0.02), { s: 'boden', um });
          // gefiederte Fühler
          const fu = [v3(s * 0.05, 0.42, 0.12), v3(s * 0.16, 0.66, 0.24), v3(s * 0.36, 0.82, 0.34)], c = new THREE.CatmullRomCurve3(fu); b.teil(F.rohr(fu, 0.014, b.n(12, 6), 5), { s: 'licht', c: '#ffd86a', c2: '#ff9a5a' }); for (let i = 1; i < b.n(10, 6); i++) { const t = i / b.n(10, 6), p = c.getPointAt(t), l = 0.11 * Math.sin(0.4 + t * 2.5); for (const d of [-1, 1]) b.teil(F.stelle(F.kegel(0.009, l, 3), p, v3(s * 0.4 + d * 0.8, 0.5 - d * 0.7 * s, 0.1)), { s: 'licht', c: '#ffd86a', c2: '#ff9a5a' }); }
          b.teil(F.kugel(0.075, b.n(5, 2)).translate(s * 0.095, 0.36, 0.2), { s: 'glanz', c: '#2a0f5a', c2: '#ff6ad8' }).teil(F.kugel(0.024, 1).translate(s * 0.095 - 0.02, 0.4, 0.268), { s: 'licht', c: '#ffffff' }); }
        // flauschiger Leib
        b.teil(F.kugel(0.17, b.n(8, 3)).translate(0, 0.33, 0.1), { s: 'matt', c: '#ffffff', c2: '#c8a8ff' }).teil(F.kugel(0.2, b.n(9, 4)).scale(1, 1.15, 1).translate(0, 0.1, 0.04), { s: 'laub', c: '#fff8ff', c2: '#e0a0ff' }).teil(wurst([v3(0, 0.0, 0.03), v3(0, -0.28, 0.05), v3(0, -0.62, 0.0)], (t) => 0.15 * (1 - t * 0.75) * (1 + 0.09 * Math.sin(t * 34)) * Math.min(1, (1 - t) * 8 + 0.2), b.n(28, 12), b.n(16, 8)), { s: 'matt', c: '#f0e0ff', c2: '#a86af0' });
        // Mondperle auf der Brust, Mondsichel als Krone
        b.teil(F.kugel(0.075, b.n(5, 2)).translate(0, 0.14, 0.24), { s: 'licht', c: '#ffe07a', c2: '#ff9ad0', um: { art: 'puls', t: 2, amp: 0.15, piv: v3(0, 0.14, 0.24) } }).teil(sichel(b, 0.17, 0.055, 1.5708, 2.75 + 1).translate(0, 0.82, 0.1), { s: 'licht', c: '#ffe07a', c2: '#ffa04a', um: { art: 'schweb', t: 1.6, amp: 0.03 } }).teil(stern(0.07, 0.6).translate(0, 0.86, 0.1), { s: 'licht', c: '#8af0ff', c2: '#5a8aff', um: { art: 'schweb', t: 1.6, amp: 0.03 } });
        for (let i = 0; i < 7; i++) b.mond(i % 2 ? stern(1, 0.6) : F.kugel(0.7, 2), { s: 'licht', c: ['#ffe07a', '#8affe0', '#ff9ae0'][i % 3]!, c2: '#8a7aff' }, { r: 1.45, size: 0.05 + 0.02 * (i % 3), t: 0.4, ph: i * 0.9, neig: 0.3 });
        b.ring({ c: '#a8ffe8', c2: '#8a5aff', art: 'staub', r0: 1.35, r1: 1.8, neig: 0.25, alpha: 0.55 }); b.funken({ n: 80, c: '#a8ffe8', c2: '#ffb0f0', art: 'fall', size: 1.5, r: 1.1 });
      },
    },
    weltenwiege: {
      f: ['#8af0a0', '#3a9aff', '#5ac86a', '#c8a0ff'], v: 11, bau: (b0) => {
        b0.neig = 0; b0.kipp = 0.38; b0.tempo = 0.1; const W = { art: 'wiege', t: 1.1, amp: 0.13, piv: v3(0, -1.2, 0), ax: v3(1, 0, 0) } as const, b: Bauer = { n: (x, m) => b0.n(x, m), teil: (g, a = {}) => { b0.teil(g, { ...a, um: a.um ?? W }); return b; } }, H = { s: 'boden2', glow: STOFF, c: '#4a34d8', c2: '#ffe08a' } as const;
        // Wanne aus Nachtholz mit goldenem Rand
        const rand = (a: number, k: number, y: number): V => v3(Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8 * 1.02 * k, y + 0.16 * Math.abs(Math.cos(a)) ** 3 * (y > -0.5 ? 1 : 0), Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.8 * 0.66 * k); b.teil(haut(b.n(56, 24), b.n(14, 6), (u, t) => { const q = t * 1.5708; return rand(u * 6.2832, Math.sin(q) ** 0.6 * 0.98 + 0.02, -0.9 + 0.78 * (1 - Math.cos(q))); }), H).teil(haut(b.n(56, 24), b.n(6, 3), (u, t) => rand(u * 6.2832, 0.94 - 0.94 * t, -0.18 - 0.1 * t)), { s: 'matt', c: '#fff4ff', c2: '#b8a8ff' }).teil(F.rohr(Array.from({ length: 40 }, (_, i) => rand((i / 40) * 6.2832, 1, -0.12)), 0.05, b.n(80, 34), 7, true), GOLD);
        // Kopf- und Fußbrett als Mondsicheln, Kufen
        b.teil(sichel(b, 0.42, 0.15, 1.5708, 3.9, 0.7).rotateY(1.5708).translate(-1.04, 0.36, 0), STERN).teil(stern(0.17, 0.5).rotateY(1.5708).translate(-1.04, 0.44, 0), { s: 'licht', c: '#8af0ff', c2: '#5a8aff' }).teil(sichel(b, 0.26, 0.1, 1.5708, 3.9, 0.7).rotateY(1.5708).translate(1.04, 0.16, 0), STERN);
        for (const x of [-0.68, 0.68]) b.teil(wurst(Array.from({ length: 11 }, (_, i) => { const a = -1.5708 + (i / 10 - 0.5) * 1.75; return v3(x, 0.02 + Math.sin(a) * 1.2, Math.cos(a) * 1.2); }), (t) => 0.06 + 0.015 * Math.cos(t * 6.28), b.n(26, 12), b.n(10, 6)), GOLD).teil(F.zyl(0.06, 0.06, 0.34, 7).translate(x, -1.14, 0), GOLD);
        // Kissen und der ganz kleine Planet
        b.teil(F.kugel(1, b.n(10, 3)).scale(0.42, 0.2, 0.52).rotateZ(-0.25).translate(-0.56, -0.06, 0), { s: 'matt', c: '#ffd0ec', c2: '#ff8ac8' }); const M = v3(-0.34, 0.3, 0.02), T = (g: G): G => g.rotateX(-0.5).translate(M.x, M.y, M.z), at = { art: 'puls', t: 1.3, amp: 0.022, piv: M } as const; b.teil(F.kugel(0.47, b.n(16, 6)).translate(M.x, M.y, M.z), { s: 'boden', um: at });
        for (const x of [-1, 1]) b.teil(T(F.rohr([v3(x * 0.25, 0.06, 0.4), v3(x * 0.19, 0.005, 0.44), v3(x * 0.12, 0.005, 0.462), v3(x * 0.06, 0.05, 0.468)], 0.019, b.n(12, 6), 6)), { s: 'matt', c: '#3a1a6a', um: at }).teil(T(F.kugel(0.075, b.n(4, 2)).scale(1, 0.65, 0.45).translate(x * 0.27, -0.08, 0.38)), { s: 'licht', c: '#ff7a9a', c2: '#ff5a8a', um: at });
        b.teil(T(F.reif(0.055, 0.02, b.n(16, 8)).rotateX(1.5708).translate(0, -0.12, 0.485)), { ...GOLD, um: at }).teil(T(F.kugel(0.06, b.n(4, 2)).scale(1.2, 1, 0.5).translate(0, -0.1, 0.465)), { s: 'glanz', c: '#ff6ab0', c2: '#ffd0e8', um: at }); for (let i = 0; i < 5; i++) b.teil(F.kugel([0.09, 0.12, 0.1, 0.07, 0.06][i]!, b.n(4, 2)).scale(1, 0.75, 1).translate(M.x - 0.2 + 0.1 * i, M.y + 0.45 + 0.03 * (i % 2), 0.03), { s: 'matt', c: '#ffffff', c2: '#c0d0ff', um: at });
        // Decke
        b.teil(doppelt(haut(b.n(34, 15), b.n(22, 10), (u, t) => { const z = (0.5 - u) * 1.2, x = -0.2 + t * 1.02, k = Math.max(0, Math.cos(z * 2.1)); return v3(x, -0.12 + (0.62 * (1 - t) ** 1.1 + 0.17) * k ** 0.8 * (1 + 0.06 * Math.sin(t * 13 + z * 6)), z * (1 + 0.05 * t)); }, false)), { s: 'boden2', glow: STOFF, c: '#e04ab0', c2: '#fff0a0' }).teil(F.rohr(Array.from({ length: 13 }, (_, i) => { const z = (0.5 - i / 12) * 1.22; return v3(-0.21, -0.1 + 0.8 * Math.max(0, Math.cos(z * 2.1)) ** 0.8, z); }), 0.055, b.n(34, 15), b.n(8, 5)), { s: 'laub', c: '#ffffff', c2: '#c8b0ff' });
        // Mobile: Bogen über der Wiege, daran drehen sich Mond, Stern, Planet, Wolke und Komet
        b.teil(F.rohr([v3(-1.06, -0.1, -0.3), v3(-1.12, 0.8, -0.3), v3(-0.95, 1.35, -0.2), v3(-0.5, 1.52, -0.05), v3(-0.1, 1.42, 0)], 0.034, b.n(34, 15), 7), GOLD); const C = v3(-0.1, 1.2, 0), D = { art: 'dreh', t: 0.55, piv: C } as const; b.teil(F.zyl(0.01, 0.01, 0.2, 4).translate(-0.1, 1.2, 0), GOLD).teil(F.reif(0.46, 0.026, b.n(40, 18)).translate(C.x, C.y, C.z), { ...GOLD, um: D }); for (const r of [0, 1.5708]) b.teil(F.zyl(0.014, 0.014, 0.92, 5).translate(0, -0.46, 0).rotateZ(1.5708).rotateY(r).translate(C.x, C.y, C.z), { ...GOLD, um: D });
        for (let i = 0; i < 6; i++) { const a = i * 1.0472, l = 0.2 + 0.08 * (i % 2), x = C.x + Math.cos(a) * 0.46, z = Math.sin(a) * 0.46, y = C.y - l - 0.09, o = (g: G): G => g.rotateY(-a + 1.5708).translate(x, y, z); b.teil(F.zyl(0.007, 0.007, l, 4).translate(x, C.y - l, z), { ...GOLD, um: D });
          if (i % 3 === 0) b.teil(o(stern(0.13, 0.5)), { ...STERN, um: D }); else if (i === 1) b.teil(o(sichel(b, 0.09, 0.04, 0.4)), { s: 'licht', c: '#8af0ff', c2: '#5a7aff', um: D }); else if (i === 2) b.teil(o(F.kugel(0.085, b.n(5, 2))), { s: 'glanz', c: '#ff8a5a', c2: '#ffd0a0', um: D }).teil(o(F.reif(0.14, 0.014, b.n(24, 11)).rotateX(0.4)), { s: 'licht', c: '#ffd86a', c2: '#ff7ab0', um: D }); else if (i === 4) for (const [dx, r] of [[0, 0.08], [0.09, 0.055], [-0.09, 0.055]] as const) b.teil(o(F.kugel(r, b.n(4, 2)).translate(dx, 0, 0)), { s: 'matt', c: '#ffffff', c2: '#a8b8ff', um: D }); else b.teil(o(F.kugel(0.08, b.n(5, 2))), { s: 'licht', c: '#c86aff', c2: '#6a3af0', um: D }); }
        b0.ring({ c: '#c8b0ff', c2: '#5a6aff', art: 'staub', r0: 1.4, r1: 1.85, neig: 0.12, alpha: 0.6 }); b0.funken({ n: 80, c: '#ffe8a8', c2: '#a8b8ff', art: 'steig', size: 1.7, r: 1.3 });
      },
    },
  },
});
