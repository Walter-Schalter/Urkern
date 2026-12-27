import * as THREE from 'three';
import { F, familie, fuege, type G, v3, vnoise } from './kit';

type V = THREE.Vector3;
const PI2 = Math.PI * 2;
/** Fläche aus zwei Laufzahlen 0..1 mit weichen Normalen; u = um y herum und w = hinauf zeigt nach außen. beid = von beiden Seiten sichtbar */
export function flaeche(nu: number, nw: number, f: (u: number, w: number) => V, beid = false): G {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], e = 0.004, k = (x: number): number => Math.min(1 - e, Math.max(e, x));
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nw; j++) {
    const u = i / nu, w = j / nw, a = k(u), b = k(w), n = f(a, b + e).sub(f(a, b - e)).cross(f(a + e, b).sub(f(a - e, b))).normalize(); pos.push(...f(u, w).toArray()); nor.push(n.x, n.y, n.z);
    if (i < nu && j < nw) { const o = i * (nw + 1) + j; idx.push(o, o + 1, o + nw + 1, o + 1, o + nw + 2, o + nw + 1); }
  }
  const netz = (s: number): G => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor.map((x) => x * s), 3)); g.setIndex(s > 0 ? idx : [...idx].reverse()); return g; };
  return beid ? fuege(netz(1), netz(-1)) : netz(1);
}
/** Ast, Hals, Schwanz: Schlauch entlang von Punkten, r = Dicke je Weg 0..1 */
export function ast(p: V[], r: number | ((t: number) => number), n = 14, k = 7, zu = false): G {
  const c = new THREE.CatmullRomCurve3(p, zu), fr = c.computeFrenetFrames(n, zu), len = c.getLength(), R = typeof r === 'number' ? (): number => r : r, pos: number[] = [], nor: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, o = c.getPointAt(t), q = R(t), st = (R(Math.min(1, t + 0.02)) - R(Math.max(0, t - 0.02))) / (0.04 * len);
    for (let j = 0; j <= k; j++) { const a = (j / k) * PI2, d = fr.normals[i]!.clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i]!, Math.sin(a)), m = d.clone().addScaledVector(fr.tangents[i]!, -st).normalize(); pos.push(o.x + d.x * q, o.y + d.y * q, o.z + d.z * q); nor.push(m.x, m.y, m.z); if (i < n && j < k) { const x = i * (k + 1) + j; idx.push(x, x + 1, x + k + 1, x + 1, x + k + 2, x + k + 1); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
/** Umriss für Drehkörper weich ziehen, m = Zahl der Stützstellen */
export const glatt = (p: [number, number][], m: number): [number, number][] => new THREE.CatmullRomCurve3(p.map(([x, y]) => v3(x, y, 0)), false, 'catmullrom', 0.4).getPoints(m).map((q) => [Math.max(0, q.x), q.y]);
/** Form drehen (x, dann z, dann y) und hinstellen */
export const hin = (g: G, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): G => g.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z);
export const krone = (d: number, seed: number): G => { const n = vnoise(seed); return F.knolle(d, (v) => 0.86 + 0.24 * n(v.x * 2.4, v.y * 2.4, v.z * 2.4)); };
/** Punkt auf einem Kreis in der x-z-Ebene */
export const rund = (a: number, r: number, y = 0): V => v3(Math.cos(a) * r, y, Math.sin(a) * r);

const RINDE = { s: 'boden2', c: '#b07850', c2: '#4a2438' } as const, BUNT = ['#ffe05a', '#ff6a8a', '#6af0ff', '#ffffff'];
/** Wald: Land mit Seen, dazu je Welt Jahresringe, Eichelschale, Blattadern, Fell oder Spiegelwasser. boden2 = Rinde mit Moos */
export default familie({
  hoehe: `if(v<2.5){ float h=f3(p*1.7+v*7.); return smoothstep(.45,.62,h)*.12+.03*n3(p*13.); }
    if(v<3.5) return .012*sin((length(p.xz)+.05*n3(p*3.))*52.); if(v<4.5) return .02*n3(p*vec3(17.,1.3,17.)); if(v<5.5) return .03*smoothstep(0.,.12,abs(p.x))+.02*smoothstep(0.,.14,abs(fract((p.z-abs(p.x)*.9)*3.)-.5));
    if(v<6.5) return .012*n3(p*9.); if(v<7.5) return .05*f3(p*6.); if(v<8.5||v>9.5) return .02*n3(p*vec3(11.,22.,11.)); return .03*sin(length(p.xz)*34.-uT*1.6)*smoothstep(.1,.5,length(p.xz));`,
  boden: `if(v<2.5){ float h=f3(p*1.7+v*7.),d=f3(p*6.+3.); float l=smoothstep(.445,.46,h); vec3 see=mix(uC*.35,uC*1.05,smoothstep(.3,.45,h)); vec3 gr=mix(uB,uA,smoothstep(.35,.65,d)); gr=mix(gr,uD,smoothstep(.6,.72,n3(p*3.4+9.))*.6); vec3 san=vec3(1.,.9,.62); vec3 la=mix(san,gr,smoothstep(.462,.482,h+.02*(d-.5))); base=mix(see,la,l);
      float sch=1.-smoothstep(.0,.02,abs(h-.448)); base+=sch*.25; base=mix(base,mix(vec3(1.,.8,.95),vec3(1.,.95,.5),n3(p*30.)),step(.83,n3(p*26.))*l*.7); gl=(1.-l)*.9+.05; }
    else if(v<3.5){ float d=length(p.xz)+.05*n3(p*3.),w=.5+.5*sin(d*52.); base=mix(uB,uA,smoothstep(.1,.8,w)*.75+.25*n3(p*20.)); float a=atan(p.z,p.x),ri=1.-smoothstep(.01,.05,abs(sin(a*2.5+n3(p*5.)*1.2))*d); base=mix(base,uB*.45,ri*smoothstep(.2,.5,d)); base=mix(base,uD,smoothstep(.62,.8,d)*.45*n3(p*7.)); em=uC*smoothstep(.55,1.,w)*pow(.5+.5*sin(d*5.-uT*1.3),5.)*.75; }
    else if(v<4.5){ float w=n3(p*vec3(17.,1.3,17.)); base=mix(uB,uA,smoothstep(.2,.8,w)*.6+smoothstep(-.9,.4,p.y)*.4); base=mix(base,uD,(1.-smoothstep(-1.1,-.6,p.y))*.8); gl=.85; }
    else if(v<5.5){ float x=abs(p.x),m=1.-smoothstep(.02,.05,x),s=1.-smoothstep(.03,.09,abs(fract((p.z-x*.9)*3.)-.5)); float w=f3(p*2.6+4.); base=mix(uB,uA,smoothstep(.3,.62,w+.25*(.5-x))); base=mix(base,uD,smoothstep(.56,.7,f3(p*2.+9.))*.7); float a=max(m,s*.8); base=mix(base,uC,a*.8); em=uC*a*(.25+.15*sin(uT*1.5-p.z*3.)); gl=.4; }
    else if(v<6.5){ float s=smoothstep(.62,.68,n3(p*11.+vC*9.)),t=smoothstep(.7,.76,n3(p*25.)); base=mix(vC,vD,clamp(s*.75+t*.6,0.,1.)); base*=.86+.2*n3(p*3.); gl=.5; }
    else if(v<7.5){ float d=f3(p*5.); base=mix(uB,uA,smoothstep(.3,.68,d)); base=mix(base,uD,smoothstep(.62,.75,n3(p*4.+3.))*.7); base=mix(base,vec3(1.,.95,.7),step(.84,n3(p*24.))*.8); gl=.08; }
    else if(v<8.5){ float d=length(p.xz),a=atan(p.z,p.x),w=n2(vec2(d*6.-uT*.4,sin(a+d*5.-uT*.5)*1.6))*.6+.5+.5*sin(a*3.+d*11.-uT*1.1)-.35; base=mix(uB*.5,uA,smoothstep(.2,.95,w)); em=mix(uC,uD,w)*(.25+.75*pow(1.-clamp(d,0.,1.),2.)+.45*smoothstep(.7,1.1,w)); em+=vec3(1.)*smoothstep(.84,.9,n3(p*19.+uT*.15))*.6; gl=.6; }
    else if(v<9.5){ float d=length(p.xz),w=.5+.5*sin(d*34.-uT*1.6+n3(p*4.)*2.); base=mix(uC*.35,uC,w*.5+.4*smoothstep(.2,1.,d)); em=mix(uD,uC,d)*(.18+.5*smoothstep(.8,1.,w)*(1.-d*.6)); gl=1.; me=.25; }
    else { float w=n3(p*vec3(9.,20.,9.)); base=mix(vD,vC,smoothstep(.15,.7,w*.6+.5*n3(p*3.))); base=mix(base,vec3(1.,.93,.7),smoothstep(.8,.9,n3(p*16.))*.25); gl=.08; }`,
  boden2: `float w=n3(p*vec3(10.,2.4,10.)+n3(p*4.)*1.6); base=mix(vD,vC,smoothstep(.18,.78,w)); float mo=smoothstep(.18,.4,vN.y*.45+n3(p*4.6)*.7-.32); base=mix(base,mix(uB,uA,n3(p*15.)),mo*.85); gl=.1;
    vec3 dx=dFdx(vW),dy=dFdy(vW),r1=cross(dy,n),r2=cross(n,dx); float d0=dot(dx,r1),h=w*.045; n=normalize(abs(d0)*n-sign(d0)*(dFdx(h)*r1+dFdy(h)*r2));`,
  welten: {
    moosherz: {
      f: ['#9af05a', '#1f8a4a', '#2ab8e8', '#4ad89a'], v: 2, bau: (b) => {
        const n = vnoise(5); b.neig = 0.25; b.luft = ['#a8ffd0', 0.55]; b.koerper((v) => 0.9 + 0.07 * n(v.x * 1.8, v.y * 1.8, v.z * 1.8), 22);
        // Weltenbaum: verzweigter Stamm mit Wurzeln und Laubwolken
        const st = '#8a5a3a', st2 = '#4a2a2a', w: [number, number, number, number][] = [[0, 0.72, 0, 0.36], [0.3, 0.6, 0.08, 0.23], [-0.27, 0.62, 0.12, 0.25], [0.06, 0.58, -0.3, 0.24], [0.04, 0.5, 0.32, 0.2]];
        const up = (g: G): G => b.auf(g, v3(0, 1, 0), 1, 0.04);
        b.teil(up(F.dreh([[0.2, 0], [0.12, 0.08], [0.085, 0.25], [0.08, 0.5]], b.n(10))), { s: 'holz', c: st, c2: st2 });
        for (let i = 0; i < 6; i++) { const a = i * 1.05; b.teil(up(F.rohr([v3(0, 0.12, 0), v3(Math.cos(a) * 0.16, 0.05, Math.sin(a) * 0.16), v3(Math.cos(a) * 0.32, -0.04, Math.sin(a) * 0.32)], 0.035, b.n(8), 5)), { s: 'holz', c: st, c2: st2 }); }
        w.forEach(([x, y, z, r], i) => { if (i) b.teil(up(F.rohr([v3(0, 0.3, 0), v3(x * 0.6, y - 0.15, z * 0.6), v3(x, y, z)], 0.03, b.n(8), 5)), { s: 'holz', c: st, c2: st2 }); b.teil(up(krone(b.n(6, 3), 40 + i).scale(r, r * 0.8, r).translate(x, y, z)), { s: 'laub', c: i % 2 ? '#ffd0ee' : '#ffb0dc', c2: '#c84a9a' }); });
        b.streu(46, (z, i) => i % 3 ? [{ g: fuege(F.kegel(0.075, 0.13, 7).translate(0, 0.04, 0), F.kegel(0.056, 0.11, 7).translate(0, 0.11, 0), F.kegel(0.036, 0.09, 7).translate(0, 0.17, 0)), a: { s: 'laub', c: '#4ae08a', c2: '#0f5a48' } }, { g: F.zyl(0.014, 0.012, 0.06, 5), a: { s: 'holz', c: st, c2: st2 } }]
          : [{ g: krone(b.n(4, 2), 7 + (i % 3)).scale(0.085, 0.075, 0.085).translate(0, 0.13, 0), a: { s: 'laub', c: z.next() > 0.5 ? '#c8f06a' : '#8ae85a', c2: '#2a7a3a' } }, { g: F.zyl(0.016, 0.012, 0.1, 5), a: { s: 'holz', c: st, c2: st2 } }], { wo: (v) => v.y < 0.82, tief: 0.015, size: [0.9, 1.5] });
        b.wolken({ c: '#ffffff', dichte: 0.35, hoehe: 1.14 }); b.funken({ n: 26, c: '#fff6a0', c2: '#a8ffb0', art: 'glueh', size: 1.1, r: 1.12 });
      },
    },
    eichelhaus: {
      f: ['#ffb45a', '#b8602a', '#ffe87a', '#ffe0a0'], v: 4, bau: (b) => {
        b.neig = 0.24; b.kipp = 0.1; b.tempo = 0.22; const h = b.n(24, 9), r = b.n(40, 14);
        b.teil(F.dreh(glatt([[0, -1.2], [0.05, -1.1], [0.14, -1.0], [0.48, -0.78], [0.74, -0.38], [0.82, 0.02], [0.78, 0.4]], h), r), { s: 'boden' });
        b.teil(F.dreh(glatt([[0.7, 0.2], [0.93, 0.16], [0.97, 0.32], [0.84, 0.62], [0.5, 0.86], [0, 0.96]], h), r), { s: 'matt', c: '#7a9a3a', c2: '#3a5a2a' });
        // Schuppen auf dem Hut in Sonnenblumenfolge
        const N = b.n(150, 60); for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, a = i * 2.39996, w = Math.acos(1 - t * 0.98), rr = Math.sin(w) * 0.95, y = 0.24 + Math.cos(w) * 0.72, s = 0.08 + 0.055 * t; b.teil(F.stelle(F.kugel(1, b.gross ? 1 : 0).scale(s, 0.05, s * 1.15), v3(Math.cos(a) * rr, y, Math.sin(a) * rr), v3(Math.cos(a) * rr, 0.35 + (y - 0.2) * 1.3, Math.sin(a) * rr)), { s: 'matt', c: ['#c8d85a', '#a8c04a', '#e0e87a'][i % 3]!, c2: '#5a7a2a' }); }
        b.teil(ast([v3(0, 0.9, 0), v3(0.02, 1.12, 0), v3(0.12, 1.3, 0.02), v3(0.28, 1.4, 0.03)], (t) => 0.1 - 0.035 * t + (t > 0.9 ? 0.03 : 0), b.n(10, 4), b.n(9, 5)), RINDE);
        for (const [a, l] of [[0.5, 0.75], [2.4, 0.62]] as const) b.teil(hin(eichblatt(b.n(18, 8)).scale(l, l, l), 0, 1.02, 0, 1.15, a, 0), { s: 'laub', c: '#b8f05a', c2: '#3a9a3a' });
        // Tür, runde Fenster und Schornstein
        const um = (g: G, a: number): G => g.rotateY(a);
        for (const a of [0, Math.PI]) {
          b.teil(um(hin(F.kugel(1, b.n(3, 1)).scale(0.17, 0.27, 0.05), 0, -0.2, 0.775, 0.06), a), { s: 'holz', c: '#e86a4a', c2: '#8a2a3a' }); b.teil(um(hin(F.reif(0.2, 0.035, b.n(20, 9)).rotateX(Math.PI / 2).scale(0.98, 1.45, 1), 0, -0.2, 0.775, 0.06), a), { s: 'holz', c: '#ffe0a0', c2: '#b87a3a' }); b.teil(um(hin(F.kugel(0.03, 1), 0.09, -0.2, 0.84, 0), a), { s: 'licht', c: '#fff0a0' });
        }
        for (const a of [-0.72, 0.72, 1.57, 2.42, 3.86, 4.71]) { b.teil(um(hin(F.kugel(1, b.n(3, 1)).scale(0.13, 0.13, 0.04), 0, -0.05, 0.79, 0.02), a), { s: 'licht', c: '#fff6a0', c2: '#ffb03a' }); b.teil(um(hin(F.reif(0.14, 0.028, b.n(18, 8)).rotateX(Math.PI / 2), 0, -0.05, 0.795, 0.02), a), { s: 'holz', c: '#ffe0a0', c2: '#b87a3a' }); for (const d of [0, 1.571]) b.teil(um(hin(F.box(0.02, 0.26, 0.02).translate(0, -0.13, 0).rotateZ(d), 0, -0.05, 0.825, 0.02), a), { s: 'holz', c: '#ffe0a0', c2: '#b87a3a' }); }
        b.mond(fuege(F.kugel(0.8, 2).scale(1, 1.25, 1), F.kugel(0.95, 2).scale(1, 0.6, 1).translate(0, 0.7, 0), F.zyl(0.12, 0.1, 0.5, 5).translate(0, 1.1, 0)), { s: 'glanz', c: '#b8e85a', c2: '#5a9a3a' }, { r: 1.45, size: 0.12, t: 0.5, neig: 0.3 });
        b.funken({ n: 20, c: '#fff0a0', c2: '#c8ff8a', art: 'glueh', size: 1.2, r: 1.25 });
      },
    },
    jahresring: {
      f: ['#ffe0a0', '#d8904a', '#ffc83a', '#8ae06a'], v: 3, bau: (b) => {
        b.neig = 0.2; b.kipp = 0.6; b.tempo = 0.16; const nu = b.n(64, 24), n = vnoise(9), rand = (u: number): number => 1 + 0.05 * Math.sin(u * PI2 * 5) + 0.05 * n(Math.cos(u * PI2) * 2, 0, Math.sin(u * PI2) * 2), up = (g: G): G => g.translate(0, 0.28, 0);
        b.teil(flaeche(nu, b.n(16, 6), (u, w) => { const y = 0.26 - (1 - w) * 0.95, r = rand(u) * (w > 0.3 ? 1 + 0.22 * (1 - w) * (1 - w) * (1 + 0.5 * Math.sin(u * PI2 * 7)) : (w / 0.3) * (1.09 + 0.06 * Math.sin(u * PI2 * 7))); return rund(u * PI2, r, y); }), { ...RINDE, c: '#c08058' });
        b.teil(flaeche(nu, b.n(10, 4), (u, w) => rund(u * PI2, (1 - w) * rand(u) * 0.95, 0.29 + 0.012 * Math.cos(w * 6))), { s: 'boden' });
        b.teil(flaeche(nu, 3, (u, w) => { const a = w * Math.PI; return rund(u * PI2, rand(u) * 0.97 + 0.06 * Math.cos(a), 0.25 + 0.06 * Math.sin(a)); }), { ...RINDE, c: '#8a5038' });
        for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2 * Math.sin(i * 5), l = 0.55 + 0.25 * Math.sin(i * 3.1); b.teil(ast([rund(a, 0.92, -0.2), rund(a + 0.08, 1.16, -0.48), rund(a - 0.1, 1.06, -0.48 - l * 0.5), rund(a + 0.12, 0.8, -0.5 - l)], (t) => 0.17 * (1 - t) ** 0.8 + 0.012, b.n(12, 5), b.n(7, 4)), RINDE); }
        // Keimling
        b.teil(up(ast([v3(0, -0.05, 0), v3(0.03, 0.3, 0.02), v3(-0.03, 0.6, 0), v3(0.02, 0.85, 0)], (t) => 0.065 - 0.03 * t, b.n(10, 5), 7)), { s: 'matt', c: '#a8f05a', c2: '#4ab84a' });
        for (const [a, y, l] of [[0.2, 0.78, 0.62], [3.4, 0.74, 0.56], [1.8, 0.42, 0.32]] as const) b.teil(up(hin(F.blatt(0.34, 0.45, b.n(5, 2)).scale(l, l, l), 0, y, 0, 0.75, a)), { s: 'laub', c: '#c0ff6a', c2: '#3ac05a', um: { art: 'wiege', t: 1.2, amp: 0.08, ph: a, piv: v3(0, 0.28 + y, 0), ax: v3(Math.cos(a), 0, -Math.sin(a)) } });
        b.teil(F.kugel(0.075, b.n(3, 1)).translate(0.02, 1.17, 0), { s: 'licht', c: '#fff6a0', c2: '#ffc04a', um: { art: 'puls', t: 2, amp: 0.15, piv: v3(0.02, 1.17, 0) } });
        // Schnecke wandert im Kreis
        const um = { art: 'dreh', t: -0.22 } as const, sn = (g: G): G => g.scale(1.9, 1.9, 1.9).translate(0.66, 0.29, 0);
        b.teil(sn(ast([v3(0, 0.03, -0.2), v3(0, 0.04, 0), v3(0, 0.05, 0.14), v3(0, 0.15, 0.22), v3(0, 0.19, 0.25)], (t) => 0.02 + 0.05 * Math.sin(Math.min(1, t * 1.15) * 2.6), b.n(12, 6), 7)), { s: 'glanz', c: '#ffe8b0', c2: '#ffb07a', um }); b.teil(sn(fuege(...[-1, 1].flatMap((x) => [ast([v3(x * 0.02, 0.18, 0.24), v3(x * 0.05, 0.29, 0.29)], 0.01, 2, 4), F.kugel(0.02, 1).translate(x * 0.05, 0.3, 0.29)]))), { s: 'matt', c: '#ffb07a', c2: '#ffb07a', um });
        for (const [q, y, z, c] of [[0.13, 0.15, -0.05, '#ff6a9a'], [0.098, 0.255, -0.075, '#fff0c8'], [0.068, 0.335, -0.1, '#ff6a9a'], [0.04, 0.39, -0.12, '#fff0c8']] as const) b.teil(sn(F.kugel(q, b.n(4, 2)).scale(1.1, 0.72, 1.1).translate(0, y, z)), { s: 'glanz', c, c2: '#ffa0b8', um });
        for (let i = 0; i < b.n(30, 12); i++) { const a = b.z.next() * PI2, r = b.z.range(0.86, 0.98), s = b.z.range(0.05, 0.12); b.teil(F.kugel(1, b.gross ? 2 : 0).scale(s, s * 0.6, s).translate(Math.cos(a) * r, 0.3, Math.sin(a) * r), { s: 'laub', c: '#a8f05a', c2: '#2a8a4a' }); }
        b.funken({ n: 22, c: '#ffe07a', c2: '#b8ff8a', art: 'steig', size: 1, r: 1.2 });
      },
    },
    lichtertanne: {
      f: ['#8af07a', '#1a8a5a', '#2ab8e8', '#c8f05a'], v: 7, bau: (b) => {
        b.neig = 0.12; b.tempo = 0.3; const T: [number, number, number][] = [[-0.62, 1.06, 0.56], [-0.24, 0.9, 0.54], [0.13, 0.73, 0.5], [0.47, 0.54, 0.48], [0.79, 0.35, 0.5]];
        const n = vnoise(4); b.teil(F.knolle(b.n(12, 4), (v) => (v.y > 0 ? 0.72 / Math.sqrt(1 + v.y * v.y * 20) : 0.72 - 0.12 * v.y * v.y) * (1 + 0.14 * n(v.x * 3, v.y * 3, v.z * 3))).translate(0, -1.0, 0), { s: 'boden' });
        for (let i = 0; i < 6; i++) { const a = i * 1.05; b.teil(ast([rund(a, 0.12, -0.78), rund(a + 0.1, 0.42, -0.9), rund(a, 0.6, -1.15), rund(a + 0.25, 0.42, -1.55)], (t) => 0.09 * (1 - t) + 0.012, b.n(9, 4), 5), RINDE); }
        b.teil(F.zyl(0.16, 0.12, 0.5, b.n(10, 6)).translate(0, -0.95, 0), RINDE);
        T.forEach(([y, R, h], i) => {
          const z = 11 - i, tw = i * 0.37, C = ['#1fa870', '#28b874', '#38c87c', '#58d884', '#88e88a'][i]!, q = (u: number): number => 1 + 0.17 * Math.abs(Math.cos(u * Math.PI * z)) - 0.08;
          b.teil(flaeche(b.n(z * 6, z * 2), b.n(6, 3), (u, w) => rund(u * PI2 + tw, R * (1 - w) ** 1.15 * (1 + (q(u) - 1) * (1 - w)), y + h * w - 0.12 * (1 - w) ** 3 * (q(u) - 0.92) * 6)), { s: 'laub', c: C, c2: '#0a5a58' }); b.teil(flaeche(b.n(z * 6, z * 2), 2, (u, w) => { const x = w * 0.16; return rund(u * PI2 + tw, (R * (1 - x) ** 1.15 * (1 + (q(u) - 1) * (1 - x))) + 0.012 * Math.sin(w * 3.1), y + h * x + 0.012 - 0.12 * (1 - x) ** 3 * (q(u) - 0.92) * 6); }), { s: 'matt', c: '#e0ff9a', c2: '#a8f07a' });
          b.teil(flaeche(b.n(z * 4, z), 2, (u, w) => rund(u * PI2 + tw, R * w * (1 + (q(u) - 1) * w), y + 0.1 * (1 - w) - 0.12 * w ** 3 * (q(u) - 0.92) * 6)), { s: 'matt', c: '#0e6a5a', c2: '#0a3a4a' });
          for (let j = 0; j < z; j++) { const a = (j / z) * PI2 + tw; b.teil(F.kugel(0.042 + 0.008 * (4 - i) * 0.5, b.gross ? 2 : 0).translate(Math.cos(a) * R * 1.09, y - 0.1, Math.sin(a) * R * 1.09), { s: 'licht', c: BUNT[(j + i) % 4]!, c2: BUNT[(j + i) % 4]!, um: { art: 'puls', t: 1.6, amp: 0.22, ph: j * 1.9 + i, piv: v3(Math.cos(a) * R * 1.09, y - 0.1, Math.sin(a) * R * 1.09) } }); }
        });
        b.teil(F.stern(5, 0.45, 0.35).scale(0.2, 0.2, 0.2).translate(0, 1.42, 0), { s: 'licht', c: '#fff08a', c2: '#ffb02a', glow: 1, um: { art: 'dreh', t: 0.8 } });
        b.mond(F.kugel(1, 3), { s: 'glanz', c: '#ff6a7a', c2: '#ffd08a' }, { r: 1.3, size: 0.1, t: 0.6, neig: 0.25 }); b.mond(F.kugel(1, 3), { s: 'glanz', c: '#6ad8ff', c2: '#e0f8ff' }, { r: 1.42, size: 0.075, t: -0.45, ph: 2, neig: -0.2 });
        b.funken({ n: 30, c: '#ffffff', c2: '#c8f0ff', art: 'fall', size: 1, r: 1.25 });
      },
    },
    blattboot: {
      f: ['#ffb42a', '#e83a3a', '#fff08a', '#ff7a2a'], v: 5, bau: (b) => {
        b.neig = 0.08; b.kipp = 0.38; b.tempo = 0.2; const um = { art: 'wiege', t: 0.9, amp: 0.07, piv: v3(0, -0.3, 0), ax: v3(0.3, 0, 1) } as const;
        // Rumpf: ein gewölbtes Blatt mit Zacken am Rand
        const boot = (u: number, w: number): V => { const z = 2 * w - 1, W = 0.92 * Math.sin(Math.PI * Math.min(1, Math.max(0, w)) ** 0.85) ** 0.75 + 0.01, x = 2 * u - 1, zack = 1 + 0.07 * Math.abs(Math.sin(w * 24)) * Math.abs(x) ** 4; return v3(x * W * zack, 0.34 * Math.abs(x) ** 2.2 * (W / 0.92) + 0.5 * Math.abs(z) ** 2.6 * (z > 0 ? 1.1 : 0.7) - 0.12, z * 1.3); };
        b.teil(flaeche(b.n(20, 8), b.n(48, 18), boot, true), { s: 'boden', um });
        b.teil(ast([v3(0, 0.22, -1.24), v3(0, 0.42, -1.45), v3(0, 0.75, -1.5), v3(0.05, 0.95, -1.3)], (t) => 0.035 + 0.02 * (1 - t), b.n(12, 5), 6), { s: 'matt', c: '#ffd06a', c2: '#d8703a', um });
        // Mast und Segel
        b.teil(ast([v3(0, -0.12, 0.1), v3(0.02, 0.5, 0.08), v3(-0.01, 1.42, 0.1)], (t) => 0.04 - 0.015 * t, 6, 6), { ...RINDE, um });
        const segel = (s: number): G => flaeche(b.n(10, 5), b.n(16, 7), (u, w) => { const B = 0.42 * Math.sin(Math.PI * w ** 0.7) ** 0.8, x = 2 * u - 1; return v3(x * B, w * 1.1, s * 0.3 * (1 - x * x) * Math.sin(Math.PI * w)); }, true);
        b.teil(segel(1).translate(0, 0.28, 0.12), { s: 'laub', c: '#d0ff6a', c2: '#4ac05a', um }); b.teil(ast([v3(0, 0.28, 0.13), v3(0, 0.8, 0.44), v3(0, 1.38, 0.12)], 0.016, b.n(8, 4), 5), { s: 'matt', c: '#fff6b0', c2: '#fff6b0', um });
        // Laterne am Bug, Marienkäfer am Steuer
        b.teil(ast([v3(0, 0.36, 1.2), v3(0, 0.66, 1.32), v3(0, 0.72, 1.48)], 0.018, 6, 5), { s: 'matt', c: '#ffd06a', c2: '#d8703a', um }); b.teil(F.kugel(0.1, b.n(3, 1)).translate(0, 0.58, 1.48), { s: 'licht', c: '#fff6a0', c2: '#ffb03a', um });
        const kf = (g: G): G => g.scale(1.35, 1.35, 1.35).translate(0, 0.02, -0.72); b.teil(kf(F.kugel(0.2, b.n(4, 2)).scale(1, 0.8, 1.1).translate(0, 0.12, 0)), { s: 'glanz', c: '#ff3a4a', c2: '#ff9a7a', um }); b.teil(kf(F.kugel(0.11, b.n(3, 1)).translate(0, 0.15, 0.21)), { s: 'glanz', c: '#2a2448', c2: '#5a4a8a', um });
        b.teil(kf(fuege(...[[0.1, 0.22, 0.08], [-0.1, 0.22, 0.08], [0.13, 0.19, -0.08], [-0.13, 0.19, -0.08], [0, 0.27, -0.02]].map(([x, y, z]) => F.kugel(0.042, 1).translate(x!, y!, z!)))), { s: 'glanz', c: '#2a2448', c2: '#5a4a8a', um }); b.teil(kf(fuege(...[-1, 1].map((x) => F.kugel(0.036, 2).translate(x * 0.055, 0.2, 0.29)))), { s: 'licht', c: '#ffffff', um });
        // Wasserlinse mit Wellenringen
        b.teil(F.kugel(1.02, b.n(9, 4)).scale(1, 0.36, 1).translate(0, -0.5, 0), { s: 'wasser', c: '#6ae8ff', c2: '#1a6ad8' }); for (const [r, y] of [[0.86, -0.27], [0.66, -0.185]] as const) b.teil(F.reif(r, 0.022, b.n(44, 18)).translate(0, y, 0), { s: 'licht', c: '#d8faff', c2: '#7ae8ff', um: { art: 'schweb', t: 1.1, amp: 0.025, ph: r * 9 } });
        for (let i = 0; i < b.n(16, 7); i++) { const u = b.z.range(0.15, 0.85), w = b.z.range(0.2, 0.86), s = b.z.range(0.03, 0.065), o = boot(u, w); b.teil(F.kugel(s, b.gross ? 2 : 0).translate(o.x, o.y + s * 0.5, o.z), { s: 'wasser', c: '#e8fdff', c2: '#4ac8ff', um }); }
        b.mond(F.kugel(1, 3), { s: 'wasser', c: '#8af0ff', c2: '#2a7ae0' }, { r: 1.5, size: 0.1, t: 0.6, neig: 0.3 }); b.funken({ n: 24, c: '#fff0b0', c2: '#8af0ff', art: 'glueh', size: 1.3, r: 1.2 });
      },
    },
    moosigel: {
      f: ['#a8f05a', '#1f8a5a', '#ffe07a', '#ffd8a0'], v: 7, bau: (b) => {
        b.neig = 0.1; b.kipp = 0.12; b.tempo = 0.28; b.luft = ['#c8ff9a', 0.3]; const R = (v: V): number => 0.86 / Math.sqrt(v.x * v.x * 1.12 + v.y * v.y * 1.3 + v.z * v.z * 0.82); b.rad = R;
        b.teil(F.knolle(b.n(12, 5), R), { s: 'boden' });
        b.teil(F.kugel(0.56, b.n(7, 3)).scale(1, 0.98, 0.9).translate(0, -0.14, 0.56), { s: 'matt', c: '#ffe8c8', c2: '#e8a878' }); b.teil(F.kugel(0.7, b.n(6, 3)).scale(0.95, 0.72, 1.1).translate(0, -0.32, 0.12), { s: 'matt', c: '#ffe8c8', c2: '#e8a878' });
        b.teil(ast([v3(0, -0.2, 0.9), v3(0, -0.2, 1.16), v3(0, -0.12, 1.36)], (t) => 0.26 - 0.19 * t, b.n(8, 4), b.n(12, 7)), { s: 'matt', c: '#ffdcb0', c2: '#e89a70' }); b.teil(F.kugel(0.1, b.n(4, 2)).translate(0, -0.1, 1.39), { s: 'glanz', c: '#3a2440', c2: '#8a6aa0' });
        for (const x of [-1, 1]) {
          b.teil(F.kugel(0.085, b.n(4, 2)).translate(x * 0.25, 0.08, 1.0), { s: 'glanz', c: '#2a1c38', c2: '#6a4a8a' }); b.teil(F.kugel(0.028, 1).translate(x * 0.22, 0.12, 1.075), { s: 'licht', c: '#ffffff' }); b.teil(F.kugel(0.085, b.n(3, 1)).scale(1, 0.65, 0.4).translate(x * 0.36, -0.12, 0.985), { s: 'matt', c: '#ff9a9a', c2: '#ff8a8a' });
          b.teil(hin(F.kugel(0.17, b.n(4, 2)).scale(1, 1.05, 0.45), x * 0.42, 0.38, 0.72, -0.1, x * 0.3), { s: 'matt', c: '#f0b888', c2: '#d88a68' }); b.teil(hin(F.kugel(0.1, b.n(3, 1)).scale(1, 1.05, 0.45), x * 0.44, 0.38, 0.79, -0.1, x * 0.3), { s: 'matt', c: '#ffb0a8', c2: '#ff9a9a' });
          for (const z of [0.55, -0.4]) b.teil(F.kugel(0.17, b.n(4, 2)).scale(0.9, 0.75, 1.3).translate(x * 0.34, -0.75, z), { s: 'matt', c: '#f0b888', c2: '#c87a58' });
        }
        // Stacheln wie Grashalme, nach hinten gekämmt
        const N = b.n(330, 130); b.orte(N, (v) => v.y > -0.55 && !(v.z > 0.55 && v.y < 0.5) && !(v.z > 0.3 && v.y < -0.1), 0.3).forEach((d, i) => { const o = b.punkt(d, -0.06), n = v3(d.x, d.y + 0.12, d.z - 0.45), l = b.z.range(0.36, 0.52), k = b.gross ? 6 : 4; b.teil(F.stelle(F.kegel(0.075, l, k), o, n), { s: 'matt', c: ['#2ab868', '#1f9a68', '#3ac85a'][i % 3]!, c2: '#0f5a58' }); b.teil(F.stelle(F.kegel(0.042, l * 0.5, k).translate(0, l * 0.53, 0), o, n), { s: 'matt', c: i % 9 ? '#d8ff7a' : '#ffd0f0', c2: '#8ae05a', glow: 0.3 }); });
        // Beute: Apfel, Blatt und Blüten
        const oben = (g: G, x: number, y: number, z: number): G => g.translate(x, y, z); b.teil(oben(F.dreh(glatt([[0, -0.2], [0.14, -0.22], [0.27, -0.05], [0.25, 0.14], [0.12, 0.2], [0, 0.13]], b.n(16, 7)), b.n(20, 9)), 0.1, 1.12, -0.12), { s: 'glanz', c: '#ff3a4a', c2: '#ffb04a' }); b.teil(oben(ast([v3(0, 0.12, 0), v3(0.02, 0.26, 0), v3(0.08, 0.36, 0)], 0.022, 5, 5), 0.1, 1.12, -0.12), RINDE); b.teil(oben(hin(F.blatt(0.4, 0.3, 3).scale(0.26, 0.26, 0.26), 0.02, 0.24, 0, 1.1, 1.2), 0.1, 1.12, -0.12), { s: 'laub', c: '#b8ff6a', c2: '#4ac05a' });
        ([[v3(0.75, 0.6, 0.1), '#ffffff'], [v3(-0.7, 0.75, 0.25), '#ffb0e0'], [v3(-0.6, 0.45, -0.7), '#ffffff'], [v3(0.35, 0.6, -0.85), '#ffd86a']] as const).forEach(([d, c]) => { for (let i = 0; i < 5; i++) b.teil(b.auf(F.kugel(0.075, 1).scale(1, 0.5, 1).translate(Math.cos(i * 1.257) * 0.09, 0.45, Math.sin(i * 1.257) * 0.09), d), { s: 'matt', c, c2: '#ff9ac8' }); b.teil(b.auf(F.kugel(0.06, 1).translate(0, 0.47, 0), d), { s: 'licht', c: '#ffe05a', c2: '#ffb03a' }); });
        b.funken({ n: 20, c: '#fff6a0', c2: '#c8ff8a', art: 'glueh', size: 1.2, r: 1.25 });
      },
    },
    nestwaerme: {
      f: ['#a8f05a', '#3a9a4a', '#6ae0e8', '#ffb0a0'], v: 6, bau: (b) => {
        b.neig = 0.12; b.kipp = 0.42; b.tempo = 0.18;
        // Nest aus vielen Zweigen
        b.teil(F.dreh(glatt([[0, -0.72], [0.45, -0.66], [0.86, -0.36], [0.98, 0.02], [0.84, 0.06], [0.7, -0.2], [0.35, -0.38], [0, -0.42]], b.n(22, 9)), b.n(36, 14)), { s: 'holz', c: '#a86a40', c2: '#5a2c38' });
        const C = ['#d89a5a', '#b87848', '#8a5040', '#f0c07a', '#c88a50'], N = b.n(130, 46);
        for (let i = 0; i < N; i++) { const t = i / N, a = b.z.next() * PI2, y = -0.6 + 0.72 * t ** 0.8, r = (0.62 + 0.42 * Math.sin(Math.min(1, t * 1.15) * 1.5)) * b.z.range(0.94, 1.04), l = b.z.range(0.7, 1.4), k = b.z.range(-0.09, 0.09), h = b.z.range(0.02, 0.2); b.teil(ast([rund(a, r + h * 0.3, y - k), rund(a + l * 0.35, r + 0.02, y + k), rund(a + l * 0.7, r, y - k * 0.5), rund(a + l, r + h, y + k * 1.5)], (x) => 0.034 - 0.02 * x, b.n(8, 3), b.gross ? 5 : 3), { s: 'matt', c: C[i % 5]!, c2: '#5a2c38' }); }
        // drei Eier, aus einem schaut jemand heraus
        const ei = (r: number): G => F.knolle(b.n(10, 4), (v) => r * (1 + 0.24 * Math.max(0, v.y) + 0.1 * v.y)); b.teil(hin(ei(0.38), -0.38, 0.0, 0.12, 0.15, 0, 0.25), { s: 'boden', c: '#7af0e8', c2: '#2a8ab8' }); b.teil(hin(ei(0.36), 0.08, 0.0, -0.42, -0.25, 0, -0.1), { s: 'boden', c: '#ffc0d8', c2: '#d85a9a' });
        const sch = (von: number, bis: number, seite: number): G => flaeche(b.n(36, 18), b.n(8, 4), (u, w) => { const zz = 0.13 * Math.abs(((u * 9) % 1) * 2 - 1), a0 = von < 0 ? -Math.PI / 2 : von + zz, a1 = bis > 1.5 ? Math.PI / 2 : bis + zz, a = a0 + (a1 - a0) * w, r = 0.4 * (1 + 0.24 * Math.max(0, Math.sin(a)) + 0.1 * Math.sin(a)); return rund(u * PI2 + seite, Math.cos(a) * r, Math.sin(a) * r); }, true);
        const kk = (g: G): G => hin(g, 0.4, 0.0, 0.2, 0.18, 0, -0.18); b.teil(kk(sch(-1, 0.12, 0)), { s: 'boden', c: '#fff0b0', c2: '#e8a03a' }); b.teil(hin(sch(0.12, 2, 0), 0.4, 0.33, 0.12, -0.3, 0.3, -0.35), { s: 'boden', c: '#fff0b0', c2: '#e8a03a', um: { art: 'schweb', t: 1.6, amp: 0.035 } });
        b.teil(kk(F.kugel(0.31, b.n(7, 3)).translate(0, 0.14, 0)), { s: 'laub', c: '#ffe84a', c2: '#ff9a2a' }); for (const x of [-1, 1]) { b.teil(kk(F.kugel(0.052, b.n(3, 1)).translate(x * 0.12, 0.21, 0.275)), { s: 'glanz', c: '#2a1c38', c2: '#6a4a8a' }); b.teil(kk(F.kugel(0.018, 1).translate(x * 0.11 - 0.01, 0.235, 0.322)), { s: 'licht', c: '#ffffff' }); }
        b.teil(kk(F.kegel(0.062, 0.14, 7).rotateX(Math.PI / 2).translate(0, 0.14, 0.27)), { s: 'glanz', c: '#ff7a2a', c2: '#ffb03a' });
        // Astgabel, Blätter und Federn
        for (const [a, l] of [[0.4, 1], [2.5, 0.9], [4.5, 0.95]] as const) b.teil(ast([v3(0, -1.3, 0), rund(a, 0.35, -0.86), rund(a + 0.1, 0.85, -0.55), rund(a + 0.2, 1.18 * l, -0.05)], (t) => 0.13 - 0.085 * t, b.n(12, 5), b.n(8, 5)), RINDE); b.teil(ast([v3(0.12, -1.62, 0), v3(0.02, -1.4, 0), v3(0, -1.15, 0)], 0.135, 4, b.n(8, 5)), RINDE);
        for (let i = 0; i < 14; i++) { const a = [0.6, 2.7, 4.7][i % 3]! + b.z.range(-0.3, 0.3), l = b.z.range(0.28, 0.42); b.teil(hin(F.blatt(0.36, 0.3, b.n(4, 2)).scale(l, l, l), Math.cos(a) * 1.05, -0.12 + b.z.range(-0.15, 0.15), Math.sin(a) * 1.05, b.z.range(0.6, 1.6), 1.57 - a + b.z.range(-0.9, 0.9)), { s: 'laub', c: i % 2 ? '#a8f05a' : '#7ae06a', c2: '#2a8a4a' }); }
        b.funken({ n: 18, c: '#fff0b0', c2: '#ffd08a', art: 'glueh', size: 1.2, r: 1.15 });
      },
    },
    kronenhirsch: {
      f: ['#8af0a0', '#1a7a6a', '#ffd86a', '#c8ff8a'], v: 7, bau: (b) => {
        b.neig = 0.06; b.kipp = 0.12; b.tempo = 0.26; const Y = -0.36, S = 0.9, m = (g: G): G => g.scale(S, S, S).translate(0, Y, -0.1), HELL = { s: 'matt', c: '#fff4e0', c2: '#f0c0a0' } as const, k = b.n(14, 7);
        const n = vnoise(11); b.teil(F.knolle(b.n(12, 5), (v) => (v.y > 0 ? 0.92 / Math.sqrt(1 + v.y * v.y * 34) : 0.92 / Math.sqrt(1 + v.y * v.y * 1.6)) * (1 + 0.13 * n(v.x * 3, v.y * 3, v.z * 3))).scale(0.95, 0.8, 0.95).translate(0, -1.06, 0), { s: 'boden' });
        // Rumpf, Hals, Kopf
        b.teil(m(ast([v3(0, 0.12, -0.72), v3(0, 0.16, -0.4), v3(0, 0.12, 0), v3(0, 0.17, 0.42), v3(0, 0.22, 0.6)], (t) => 0.31 * Math.sin(Math.min(1, Math.max(0, 0.06 + t * 0.92)) * Math.PI) ** 0.42 + 0.02, b.n(18, 8), k)), { ...HELL, c: '#ffc890', c2: '#c86a58' });
        b.teil(m(ast([v3(0, 0.18, 0.36), v3(0, 0.5, 0.56), v3(0, 0.84, 0.62), v3(0, 0.98, 0.64)], (t) => 0.27 - 0.13 * t, b.n(12, 5), k)), { ...HELL, c: '#fff0d8', c2: '#e8a880' }); b.teil(m(ast([v3(0, 0.98, 0.5), v3(0, 1.0, 0.66), v3(0, 0.93, 0.88), v3(0, 0.84, 1.08)], (t) => 0.17 * Math.sin(Math.min(1, 0.22 + t * 0.62) * Math.PI) ** 0.7 + 0.0, b.n(12, 6), k)), { ...HELL, c: '#ffd0a0', c2: '#d07a60' }); b.teil(m(F.kugel(0.062, 2).translate(0, 0.88, 1.09)), { s: 'glanz', c: '#4a2a48', c2: '#a07ac0' });
        for (const x of [-1, 1]) {
          b.teil(m(F.kugel(0.037, 2).translate(x * 0.135, 1.04, 0.74)), { s: 'glanz', c: '#2a1c38', c2: '#8a6ad0' }); b.teil(m(hin(F.blatt(0.32, 0.15, 3).scale(0.3, 0.3, 0.3), x * 0.12, 1.08, 0.56, 0, 0, x * -1.25)), { ...HELL, c: '#ffd8b0' });
          for (const [z, v] of [[0.42, 0.05], [-0.52, -0.1]] as const) { b.teil(m(ast([v3(x * 0.16, 0.08, z), v3(x * 0.18, -0.24, z + v * 0.6), v3(x * 0.17, -0.5, z - v), v3(x * 0.17, -0.78, z)], (t) => 0.13 - 0.085 * Math.min(1, t * 1.6), b.n(10, 5), b.n(8, 5))), { ...HELL, c: '#ffc890', c2: '#b85a58' }); b.teil(m(F.zyl(0.065, 0.045, 0.1, 7).translate(x * 0.17, -0.83, z)), { s: 'glanz', c: '#6a3a4a', c2: '#c08a9a' }); }
          // Geweih mit leuchtenden Knospen und Blättern
          const st = [v3(x * 0.07, 1.12, 0.58), v3(x * 0.3, 1.32, 0.46), v3(x * 0.68, 1.42, 0.42), v3(x * 0.95, 1.62, 0.54), v3(x * 0.95, 1.95, 0.72)], c = new THREE.CatmullRomCurve3(st), H = { s: 'holz', c: '#ffe08a', c2: '#c87a3a', glow: 0.2 } as const; b.teil(m(ast(st, (t) => 0.072 - 0.045 * t, b.n(20, 8), b.n(7, 4))), H);
          ([[0.14, 0.05, 0.3, 0.34], [0.34, -0.05, 0.5, 0.06], [0.52, 0.12, 0.48, -0.16], [0.68, 0.32, 0.26, -0.05], [0.84, -0.22, 0.3, 0.02]] as const).forEach(([t, dx, dy, dz], i) => { const o = c.getPointAt(t), e = v3(o.x + x * dx, o.y + dy, o.z + dz); b.teil(m(ast([o, v3(o.x + x * dx * 0.65, o.y + dy * 0.4, o.z + dz * 0.7), e], (q) => 0.042 - 0.024 * q, b.n(8, 3), 5)), H); const p = e.clone().multiplyScalar(S).add(v3(0, Y, -0.1)); b.teil(F.kugel(0.066, b.n(3, 1)).translate(p.x, p.y, p.z), { s: 'licht', c: '#fff6a0', c2: '#ffb03a', um: { art: 'puls', t: 1.7, amp: 0.2, ph: i + x, piv: p } }); });
          for (let i = 0; i < 13; i++) { const o = c.getPointAt(0.2 + i * 0.062), l = b.z.range(0.2, 0.32); b.teil(m(hin(F.blatt(0.38, 0.3, b.n(4, 2)).scale(l, l, l), o.x, o.y, o.z, b.z.range(-1.6, 1.6), b.z.range(0, 6), b.z.range(-0.8, 0.8))), { s: 'laub', c: i % 3 ? '#6af0a0' : '#ffb0dc', c2: i % 3 ? '#1a9a7a' : '#d85aa8' }); }
        }
        // Wald auf dem Rücken
        const wa: [number, number, number, number][] = [[0, 0.44, -0.5, 0.2], [0.14, 0.42, -0.22, 0.17], [-0.15, 0.42, -0.28, 0.17], [0.02, 0.43, 0.05, 0.19], [-0.12, 0.4, 0.26, 0.13], [0.15, 0.36, 0.24, 0.12]]; wa.forEach(([x, y, z, r], i) => b.teil(m(krone(b.n(5, 2), 20 + i).scale(r, r * 0.75, r * 1.1).translate(x, y, z)), { s: 'laub', c: '#7af09a', c2: '#0f7a68' }));
        for (const [x, z, s] of [[0.02, -0.45, 1.5], [-0.14, -0.12, 1.1], [0.13, -0.05, 1.25], [0.02, 0.2, 0.9]] as const) b.teil(m(fuege(F.kegel(0.1, 0.17, 7), F.kegel(0.075, 0.15, 7).translate(0, 0.1, 0), F.kegel(0.048, 0.12, 7).translate(0, 0.2, 0)).scale(s, s, s).translate(x, 0.52, z)), { s: 'laub', c: '#3ae0a0', c2: '#0a5a68' });
        b.teil(m(krone(b.n(3, 1), 3).scale(0.09, 0.11, 0.09).translate(0, 0.24, -0.78)), { ...HELL });
        b.rad = (d) => 0.92 / Math.sqrt(1 + d.y * d.y * 34); for (let i = 0; i < b.n(26, 10); i++) { const a = b.z.next() * PI2, r = b.z.range(0.45, 0.85), g = b.z.next() > 0.6; b.teil(F.kegel(0.03, 0.15, 4).translate(Math.cos(a) * r, -0.94, Math.sin(a) * r), { s: 'matt', c: g ? '#ffb0e0' : '#a8ff8a', c2: '#2a9a6a', glow: 0.2 }); }
        for (let i = 0; i < 6; i++) { const a = i * 1.1; b.teil(ast([rund(a, 0.5, -1.25), rund(a + 0.1, 0.48, -1.45), rund(a - 0.1, 0.3, -1.6)], (t) => 0.07 * (1 - t) + 0.01, 5, 5), RINDE); }
        b.funken({ n: 34, c: '#fff0a0', c2: '#8affc0', art: 'steig', size: 1.2, r: 1.3 });
      },
    },
    rankentor: {
      f: ['#5af0e0', '#2a3ac8', '#3ac8ff', '#e8a0ff'], v: 8, bau: (b) => {
        b.neig = 0.12; b.kipp = 1.02; b.tempo = 0.2; b.luft = ['#6ae0ff', 0.5]; const moos = { s: 'boden2', c: '#c8905a', c2: '#5a2a48' } as const, um = { art: 'puls', t: 1.1, amp: 0.02 } as const;
        b.teil(F.kugel(0.98, b.n(16, 6)).scale(1, 0.05, 1), { s: 'boden', um });
        // drei Stämme, zum Ring geflochten
        for (let k = 0; k < 3; k++) b.teil(ast(Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * PI2, p = a * 5 + (k * PI2) / 3; return rund(a, 1.1 + 0.13 * Math.cos(p), 0.13 * Math.sin(p)); }), (t) => 0.115 + 0.02 * Math.sin(t * PI2 * 7 + k), b.n(100, 38), b.n(8, 5), true), moos);
        // Laub, Blüten und Wurzeln nach außen
        for (let i = 0; i < 13; i++) { const a = (i / 13) * PI2 + 0.2 * Math.sin(i * 3), r = 0.17 + 0.075 * Math.sin(i * 2.3 + 1), y = 0.1 * Math.sin(i * 4.1), R = 1.3; b.teil(krone(b.n(4, 1), 60 + i).scale(r * 1.15, r, r * 1.15).translate(Math.cos(a) * R, y, Math.sin(a) * R), { s: 'laub', c: ['#8af07a', '#4ae0a0', '#c8ff6a'][i % 3]!, c2: '#0a6a68' }); b.teil(krone(b.n(3, 1), 80 + i).scale(r * 0.7, r * 0.7, r * 0.7).translate(Math.cos(a + 0.17) * 1.24, y + 0.14, Math.sin(a + 0.17) * 1.24), { s: 'laub', c: '#b8ff8a', c2: '#1a8a6a' }); }
        for (let i = 0; i < 11; i++) { const a = i * 0.571 + 0.25, l = b.z.range(0.3, 0.5); b.teil(ast([rund(a, 1.18, 0), rund(a + 0.12, 1.4, 0.06), rund(a + 0.3, 1.34 + l * 0.5, -0.05), rund(a + 0.42, 1.28 + l * 0.6, 0.05)], (t) => 0.055 * (1 - t) + 0.01, b.n(10, 4), 5), moos); }
        for (let i = 0; i < 9; i++) { const o = rund(i * 0.698 + 0.1, 1.06, 0.24); for (let j = 0; j < 5; j++) b.teil(F.kugel(0.055, b.n(1, 0)).scale(1, 0.55, 1).translate(o.x + Math.cos(j * 1.257) * 0.062, o.y, o.z + Math.sin(j * 1.257) * 0.062), { s: 'matt', c: i % 2 ? '#ffc0f0' : '#ffffff', c2: '#d88aff' }); b.teil(F.kugel(0.04, b.n(1, 0)).translate(o.x, o.y + 0.03, o.z), { s: 'licht', c: '#fff08a', c2: '#ffc04a' }); }
        // Lichter, die aus dem Tor kommen
        for (let i = 0; i < 7; i++) b.teil(F.kugel(0.045 + 0.02 * (i % 3), b.n(3, 1)).translate(0.3 + 0.08 * i, 0.22 + 0.05 * (i % 4), 0), { s: 'licht', c: i % 2 ? '#e8ffff' : '#ffd8ff', c2: '#6ae8ff', um: { art: 'dreh', t: 0.9 - i * 0.09, ph: i * 2.4 } });
        b.funken({ n: 50, c: '#a8fff0', c2: '#e8a8ff', art: 'kreis', size: 1.1, r: 0.8 });
      },
    },
    zwillingsbaum: {
      f: ['#a8f08a', '#2a9a7a', '#3ac0ff', '#fff0c0'], v: 9, bau: (b) => {
        b.neig = 0.14; b.kipp = 0.2; b.tempo = 0.24; const k = b.n(8, 5);
        // Stamm aus drei gedrehten Strängen, unten so wie oben
        for (let i = 0; i < 3; i++) b.teil(ast(Array.from({ length: 13 }, (_, j) => { const y = -0.78 + j * 0.13, a = y * 4.2 + (i * PI2) / 3; return rund(a, 0.085 + 0.22 * y * y, y); }), (t) => 0.085 + 0.05 * Math.abs(t - 0.5), b.n(22, 10), k), { s: 'boden2', c: '#f0b880', c2: '#6a3a68' });
        for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const a = i * 0.698 + (s > 0 ? 0 : 0.35), r = 0.62 + 0.14 * Math.sin(i * 2.1); b.teil(ast([rund(a, 0.1, s * 0.5), rund(a + 0.15, r * 0.5, s * 0.78), rund(a + 0.1, r, s * 0.95)], (t) => 0.06 - 0.035 * t, b.n(8, 3), 5), { s: 'boden2', c: '#f0b880', c2: '#6a3a68' }); }
        // Tagkrone und Nachtkrone
        const wo: [number, number, number, number][] = [[0, 1.2, 0, 0.44]]; for (let i = 0; i < 6; i++) wo.push([Math.cos(i * 1.047) * 0.52, 1.02 + 0.07 * Math.sin(i * 2), Math.sin(i * 1.047) * 0.52, 0.34]); for (let i = 0; i < 9; i++) wo.push([Math.cos(i * 0.698 + 0.3) * 0.9, 0.86 + 0.07 * Math.sin(i * 3), Math.sin(i * 0.698 + 0.3) * 0.9, 0.235]);
        wo.forEach(([x, y, z, r], i) => { b.teil(krone(b.n(4, 1), 30 + i).scale(r, r * 0.78, r).translate(x, y, z), { s: 'laub', c: ['#ffd84a', '#ffb0a0', '#fff08a'][i % 3]!, c2: ['#f07a2a', '#e85a7a', '#e8a03a'][i % 3]! }); b.teil(krone(b.n(4, 1), 50 + i).scale(r, r * 0.78, r).translate(x, -y, z), { s: 'laub', c: ['#5a8aff', '#9a6aff', '#4ac8ff'][i % 3]!, c2: ['#2a2aa8', '#4a1a9a', '#1a4ab8'][i % 3]!, glow: 0.35 }); });
        for (let i = 0; i < 26; i++) { const [x, y, z, r] = wo[(i * 7) % wo.length]!, d = v3(b.z.range(-1, 1), b.z.range(-0.9, 0.5), b.z.range(-1, 1)).normalize(), o = v3(x + d.x * r, -y + d.y * r * 0.78, z + d.z * r); b.teil(F.kugel(0.035, b.n(1, 0)).translate(o.x, o.y, o.z), { s: 'licht', c: i % 2 ? '#c8f8ff' : '#ffe8ff', c2: '#8ab8ff', um: { art: 'puls', t: 2.2, amp: 0.4, ph: i * 1.3, piv: o } }); }
        for (let i = 0; i < 12; i++) { const [x, y, z, r] = wo[(i * 5 + 1) % wo.length]!, a = Math.atan2(z, x) + b.z.range(-0.6, 0.6); b.teil(F.kugel(0.055, b.gross ? 2 : 0).translate(x + Math.cos(a) * r * 0.8, y + 0.05 - r * 0.45, z + Math.sin(a) * r * 0.8), { s: 'glanz', c: '#ff4a6a', c2: '#ffd08a' }); }
        // Wasserspiegel in der Mitte
        b.teil(F.kugel(1.02, b.n(11, 5)).scale(1, 0.035, 1), { s: 'boden' }); b.teil(F.reif(1.03, 0.035, b.n(48, 24)), { s: 'metall', c: '#ffe8b0', c2: '#ffa86a' });
        // Sonne und Mond ziehen gemeinsam
        const um = { art: 'dreh', t: 0.45, ph: -2.4 } as const; b.teil(F.kugel(0.15, b.n(5, 2)).translate(1.34, 0.42, 0), { s: 'licht', c: '#fff08a', c2: '#ff9a2a', glow: 1, um }); b.teil(F.stern(10, 0.68, 0.02).scale(0.25, 0.25, 0.25).translate(1.34, 0.42, 0), { s: 'licht', c: '#ffd04a', c2: '#ff8a2a', um }); b.teil(F.stern(10, 0.68, 0.02).scale(0.25, 0.25, 0.25).rotateY(1.57).translate(1.34, 0.42, 0), { s: 'licht', c: '#ffd04a', c2: '#ff8a2a', um });
        b.teil(F.kugel(0.15, b.n(5, 2)).translate(-1.34, -0.42, 0), { s: 'fels', c: '#d8e4ff', c2: '#8a94f0', glow: 0.45, um }); b.teil(F.reif(0.23, 0.014, b.n(28, 12)).rotateX(0.5).translate(-1.34, -0.42, 0), { s: 'licht', c: '#c8d8ff', um }); b.ring({ c: '#ffe8a0', c2: '#7a8aff', art: 'fein', r0: 1.1, r1: 1.5, neig: 0, dreh: 0 });
        b.funken({ n: 60, c: '#ffe08a', c2: '#a8c8ff', art: 'fall', size: 1.2, r: 1.2 });
      },
    },
    daemmerfuchs: {
      f: ['#ffc83a', '#e85a2a', '#fff0a0', '#ff7a4a'], v: 10, bau: (b) => {
        b.neig = 0.06; b.kipp = 0.72; b.tempo = 0.12; b.luft = ['#ffa85a', 0.55]; const um = { art: 'puls', t: 1.1, amp: 0.022 } as const, fell = { s: 'boden', c: '#ff9a3a', c2: '#d8441a', um } as const, weiss = { s: 'boden', c: '#fffaf0', c2: '#ffc8a0', um } as const, dunkel = { s: 'matt', c: '#5a2a40', c2: '#3a1a38', um } as const, k = b.n(18, 8);
        const bogen = (von: number, bis: number, r: (t: number) => number, y: (t: number) => number, n = 9): V[] => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return rund(von + (bis - von) * t, r(t), y(t)); });
        // zusammengerollter Rumpf, Schulter und Hüfte
        b.teil(ast(bogen(2.75, 7.15, () => 0.66, (t) => 0.02 + 0.06 * Math.sin(t * Math.PI)), (t) => 0.43 * Math.sin(Math.min(1, 0.1 + t * 0.8) * Math.PI) ** 0.5, b.n(34, 14), k), fell); b.teil(F.kugel(0.42, b.n(7, 3)).scale(1.05, 0.95, 1).translate(-0.62, 0.02, 0.2), fell);
        b.teil(ast(bogen(3.1, 6.3, () => 0.36, () => -0.1), (t) => 0.32 * Math.sin((0.08 + t * 0.84) * Math.PI) ** 0.5, b.n(20, 8), b.n(12, 6)), weiss);
        // Schwanz legt sich nach vorn
        b.teil(ast(bogen(2.95, 1.55, (t) => 0.98 + 0.1 * Math.sin(t * 3), (t) => -0.12 - 0.04 * t), (t) => 0.1 + 0.24 * Math.sin(t * 2.35) ** 0.8, b.n(18, 8), k), fell); b.teil(ast(bogen(1.72, 0.55, (t) => 1.075 - 0.03 * t, (t) => -0.16 + 0.05 * t, 7), (t) => (0.27 + 0.065 * Math.min(1, t * 9)) * (1 - t ** 2) ** 0.8 + 0.004, b.n(16, 7), k), weiss);
        // Kopf ruht auf dem Schwanz, die Schnauze zeigt nach links
        const ko = (g: G): G => g.scale(1.12, 1.12, 1.12).rotateY(-0.95).rotateX(0.1).translate(0.4, 0.27, 0.72);
        b.teil(ko(F.knolle(b.n(9, 4), (v) => 0.33 * (1 + 0.1 * Math.abs(v.x) - 0.08 * v.y))), fell); b.teil(ko(ast([v3(0, -0.05, 0.12), v3(0, -0.08, 0.34), v3(0, -0.1, 0.58)], (t) => 0.23 - 0.155 * t, b.n(8, 4), b.n(12, 7))), fell);
        for (const x of [-1, 1]) {
          b.teil(ko(F.kugel(0.2, b.n(5, 2)).scale(0.7, 0.62, 1.25).translate(x * 0.17, -0.13, 0.16)), weiss); b.teil(ko(hin(F.kegel(0.23, 0.44, b.n(14, 6)).scale(1, 1, 0.4), x * 0.19, 0.2, -0.04, -0.12, x * 0.25, -x * 0.22)), fell); b.teil(ko(hin(F.blatt(0.42, 0, b.n(3, 2)).scale(0.27, 0.29, 0.1).rotateX(-0.22).translate(0, 0.05, 0.088), x * 0.19, 0.2, -0.04, -0.12, x * 0.25, -x * 0.22)), { s: 'matt', c: '#ffb898', c2: '#ff8a7a', um }); b.teil(ko(hin(F.kegel(0.092, 0.18, b.n(14, 6)).scale(1, 1, 0.44).translate(0, 0.275, 0), x * 0.19, 0.2, -0.04, -0.12, x * 0.25, -x * 0.22)), dunkel);
          b.teil(ko(ast([v3(x * 0.1, 0.07, 0.325), v3(x * 0.16, 0.035, 0.305), v3(x * 0.225, 0.075, 0.262)], 0.017, b.n(8, 4), 5)), dunkel);
        }
        b.teil(ko(F.kugel(0.072, b.n(3, 1)).translate(0, -0.07, 0.6)), { s: 'glanz', c: '#3a1a38', c2: '#a87ad0', um });
        // Pfoten
        b.teil(ast([rund(0.05, 0.75, -0.14), rund(0.12, 1.02, -0.24), rund(0.36, 1.18, -0.3), rund(0.55, 1.2, -0.31)], (t) => 0.17 - 0.05 * t, b.n(10, 5), b.n(10, 6)), fell); b.teil(F.kugel(0.15, b.n(5, 2)).scale(0.95, 0.75, 1.25).translate(0.98, -0.32, 0.69), dunkel);
        // Herbstwald auf dem Rücken, Licht in der Mulde
        const baum = (o: V, h: number, i: number): void => { const n = v3(o.x * 0.35, 1, o.z * 0.35); b.teil(F.stelle(F.zyl(0.028, 0.02, h * 0.6, 5), o, n), { s: 'holz', c: '#ffe8c8', c2: '#a86a58', um }); b.teil(F.stelle(krone(b.n(4, 2), 90 + i).scale(h * 0.34, h * 0.42, h * 0.34).translate(0, h * 0.72, 0), o, n), { s: 'laub', c: ['#ffe04a', '#ff8a3a', '#ff5a5a', '#fff08a'][i % 4]!, c2: ['#e89a2a', '#c83a2a', '#a82a5a', '#ffb03a'][i % 4]!, um }); };
        for (let i = 0; i < 15; i++) { const a = 3.15 + i * 0.205; baum(rund(a, 0.68 + 0.17 * Math.sin(i * 2.6), 0.4), 0.27 + 0.13 * Math.abs(Math.sin(i * 1.7)), i); }
        b.teil(krone(b.n(6, 2), 77).scale(0.42, 0.2, 0.42).translate(0, -0.16, 0), { s: 'laub', c: '#ffd04a', c2: '#d84a2a', um }); b.teil(F.kugel(0.16, b.n(5, 2)).translate(0, 0.22, 0), { s: 'licht', c: '#fff6b0', c2: '#ffb03a', glow: 1, um: { art: 'schweb', t: 1.1, amp: 0.05 } });
        for (let i = 0; i < 6; i++) b.teil(F.kugel(0.035 + 0.012 * (i % 3), 1).translate(0.28 + 0.05 * i, 0.5 + 0.09 * (i % 3), 0), { s: 'licht', c: '#fff0a0', c2: '#ffc04a', um: { art: 'dreh', t: 0.5 - 0.05 * i, ph: i * 1.9 } });
        b.funken({ n: 46, c: '#ffd04a', c2: '#ff7a3a', art: 'steig', size: 1.3, r: 1.3 });
      },
    },
  },
});
/** Eichenblatt: gebuchtet, liegt entlang +y */
function eichblatt(n: number): G { return flaeche(4, n, (u, w) => { const x = 2 * u - 1, B = 0.34 * Math.sin(Math.PI * Math.min(1, Math.max(0, w)) ** 0.8) * (0.62 + 0.38 * Math.abs(Math.sin(w * 11))); return v3(x * B, w, 0.25 * w * w + 0.12 * x * x); }, true); }
