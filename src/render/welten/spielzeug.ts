import * as THREE from 'three';
import { type Anstrich, type Bau, F, familie, type G, type Um, v3 } from './kit';

type P3 = [number, number, number];
/** Fläche aus zwei Laufzahlen 0..1; zu = schließt sich in dieser Richtung */
const flaeche = (nu: number, nv: number, f: (u: number, v: number) => P3, zuU = false, zuV = false): G => {
  const pos: number[] = [], idx: number[] = [], a = zuU ? nu : nu + 1, c = zuV ? nv : nv + 1; for (let i = 0; i < a; i++) for (let j = 0; j < c; j++) pos.push(...f(i / nu, j / nv));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const o = i * c + j, p = ((i + 1) % a) * c + j, k = (j + 1) % c - j; idx.push(o, o + k, p, o + k, p + k, p); } return F.netz(pos, idx);
};
/** Schlauch mit wechselndem Radius: Beine, Hälse, Schweife */
const schlauch = (p: P3[], r: (t: number) => number, n: number, k: number, hoch = 1): G => {
  const c = new THREE.CatmullRomCurve3(p.map((q) => v3(...q))), fr = c.computeFrenetFrames(n, false); return flaeche(n, k, (u, w) => { const i = Math.round(u * n), o = c.getPointAt(u), a = w * Math.PI * 2, q = Math.max(0.001, r(u)); return o.addScaledVector(fr.normals[i]!, Math.cos(a) * q).addScaledVector(fr.binormals[i]!, Math.sin(a) * q * hoch).toArray() as P3; }, false, true);
};
/** Ellipsoid aus Halbachsen, Ort und Drehung um z */
const ei = (r: P3, o: P3, d = 3, rz = 0): G => F.kugel(1, d).scale(...r).rotateZ(rz).translate(...o);
/** Radius je Richtung für einen Würfel mit runden Kanten */
const quader = (h: number, k = 7) => (v: THREE.Vector3): number => h / Math.pow(Math.abs(v.x) ** k + Math.abs(v.y) ** k + Math.abs(v.z) ** k, 1 / k);
const GOLD: Anstrich = { s: 'glanz', c: '#ffc83a', c2: '#ff7a2a' }, WARM: Anstrich = { s: 'licht', c: '#e0a030', c2: '#d8600a' };
const lack = (c: string, c2: string): Anstrich => ({ s: 'boden2', c, c2 }), ROT = lack('#ff3f4a', '#a01a5a'), BLAU = lack('#2f8aff', '#2a2ab0'), GELB = lack('#ffca2a', '#f0702a'), GRUEN = lack('#3ad86a', '#0a7a7a'), LILA = lack('#a05aff', '#4a1aa0'), WEISS = lack('#fff6e8', '#b8a0e0');
/** Pferd, Kopf nach +x, Rückenmitte im Ursprung; d = Feinheit der Rundungen */
const pferd = (b: Bau, m: THREE.Matrix4, d: number, a: { leib: Anstrich; haar: Anstrich; zeug: Anstrich }, um?: Um): void => {
  const an = (g: G, x: Anstrich): void => { b.teil(g.applyMatrix4(m), um ? { ...x, um } : x); }, n = 3 + d * 3, k = 4 + d * 2;
  an(ei([0.46, 0.27, 0.25], [0, 0, 0], d), a.leib); an(ei([0.28, 0.3, 0.255], [0.28, 0.04, 0], d), a.leib); an(ei([0.3, 0.3, 0.27], [-0.28, 0.03, 0], d), a.leib);
  an(schlauch([[0.3, 0.06, 0], [0.46, 0.34, 0], [0.56, 0.6, 0], [0.66, 0.74, 0]], (t) => 0.24 - 0.12 * t, n, k), a.leib); an(schlauch([[0.5, 0.74, 0], [0.62, 0.74, 0], [0.8, 0.62, 0], [0.98, 0.5, 0], [1.02, 0.47, 0]], (t) => 0.16 * Math.sqrt(Math.max(0, Math.min(1, t * 12))) * (1 - t * 0.35) * (t > 0.94 ? Math.sqrt(Math.max(0, (1 - t) / 0.06)) : 1), n + 4, k), a.leib);
  for (const s of [1, -1]) {
    an(F.kegel(0.055, 0.17, 5).rotateX(s * 0.25).translate(0.55, 0.83, s * 0.08), a.leib); an(F.kugel(0.036, d > 2 ? 2 : d > 0 ? 1 : 0).translate(0.72, 0.72, s * 0.115), { s: 'glanz', c: '#1a0a40', c2: '#5a3ae0' });
    an(schlauch([[0.3, -0.1, s * 0.15], [0.55, -0.34, s * 0.17], [0.6, -0.62, s * 0.18], [0.72, -0.84, s * 0.18]], (t) => 0.13 - 0.075 * t, n, k), a.leib); an(schlauch([[-0.34, -0.08, s * 0.16], [-0.42, -0.36, s * 0.18], [-0.66, -0.58, s * 0.18], [-0.66, -0.84, s * 0.18]], (t) => 0.16 - 0.1 * t, n, k), a.leib);
    an(F.zyl(0.075, 0.06, 0.1, 5 + d * 2).translate(0.73, -0.92, s * 0.18), a.zeug); an(F.zyl(0.075, 0.06, 0.1, 5 + d * 2).translate(-0.66, -0.92, s * 0.18), a.zeug);
  }
  an(schlauch([[-0.5, 0.14, 0], [-0.72, 0.26, 0], [-0.88, 0.02, 0], [-0.86, -0.32, 0], [-1.02, -0.5, 0]], (t) => 0.04 + 0.11 * Math.sin(Math.PI * Math.min(1, t * 1.05)), n + 2, k), a.haar);
  for (let i = 0; i < 6; i++) { const t = i / 5; an(schlauch([[0.6 - 0.34 * t, 0.86 - 0.6 * t, 0], [0.46 - 0.34 * t, 0.9 - 0.6 * t, 0.02], [0.3 - 0.3 * t, 0.7 - 0.55 * t, i % 2 ? 0.05 : -0.05]], (q) => 0.1 * Math.sin(Math.PI * (0.15 + 0.85 * q)), Math.max(2, n - 5), k), a.haar); }
  an(ei([0.2, 0.09, 0.27], [-0.02, 0.23, 0], d), a.zeug);
};

/** Spielzeug: lackiertes Holz, Glas, Blech und Plüsch */
export default familie({
  hoehe: `if(v<1.5) return 0.; if(v>4.5&&v<5.5) return .02*n3(p*26.); return 0.;`,
  boden: `vec3 o=n*vRot; if(v<1.5){ vec2 a=p.xz*3.2,i=floor(a),f=abs(fract(a)-.5); float z=mod(i.x+i.y,3.); base=z<.5?uA:z<1.5?uB:uC; base=mix(base,uD,step(.5,abs(o.y))*step(max(f.x,f.y),.30)*step(.24,max(f.x,f.y))*.55); base*=.6+.4*smoothstep(.5,.46,max(f.x,f.y)); gl=.25; }
    else if(v<2.5){ float w=n3(p*6.+vec3(uT*.2,0.,uT*.15)); base=mix(uB,uA,w); base=mix(base,vec3(1.),smoothstep(.62,.72,n3(p*12.+w*2.+uT*.1))*.7); gl=1.; em=uA*.1; }
    else if(v<3.5){ vec3 V=normalize(cameraPosition-vW)*vRot,k=p-V*.35*nv; float a=atan(k.z,k.x),w=n3(p*2.)*1.6; float s=.5+.5*sin(a*3.+k.y*4.6+w),t=.5+.5*sin(a*2.-k.y*6.+w*2.+2.); base=mix(uB*.35,uB,.3+.7*t*nv); base=mix(base,uA,smoothstep(.70,.80,s)); base=mix(base,uC,smoothstep(.93,.97,s)); base=mix(base,uD,smoothstep(.84,.9,t)*(1.-smoothstep(.6,.7,s))); em=base*.18+uD*pow(1.-nv,2.5)*.8+uA*smoothstep(.70,.80,s)*.12; gl=1.; }
    else if(v<4.5){ float a=atan(p.z,p.x)*2.54648,y=p.y; float zi=abs(fract(a)-.5)*2.; float b1=smoothstep(.0,.015,y-.10-.12*zi),b2=smoothstep(.0,.015,y+.12-.12*zi); base=mix(uB,uA,b2); base=mix(base,uC,b1); float l=min(abs(y-.10-.12*zi),abs(y+.12-.12*zi)); base=mix(base,vec3(1.,.97,.85),1.-smoothstep(.02,.03,l)); base=mix(base,uD,step(.36,y)); vec2 f=vec2(fract(a)-.5,(y-.02)*2.1); base=mix(base,uD,1.-smoothstep(.085,.10,length(f*vec2(1.,1.3)+vec2(0.,.02)))); base=mix(base,uD,step(y,-.42)); gl=1.; }
    else if(v<5.5){ vec3 w=vor(p*2.7); base=mix(uB,uA,w.z); base=mix(base,uC,step(.72,w.z)); base*=.82+.3*n3(p*24.); float r2=abs(fract((w.z>.5?p.x:p.z)*14.)-.5); base*=mix(1.,.82,step(.55,w.z)*smoothstep(.2,.3,r2)); base=mix(base,uD,(1.-smoothstep(.03,.06,w.y))*.85); gl=.05; }
    else if(v<7.5){ vec2 g=vec2(atan(p.z,p.x)*1.27324,p.y*3.4); g.x+=.5*mod(floor(g.y),2.); vec2 i=floor(g),f=fract(g)-.5; f.x*=1.15; float R=length(f),t=atan(f.y,f.x),z=h21(vec2(mod(i.x,8.),i.y)),bl=.27+.11*cos(t*5.+z*6.); base=mix(uB,uB*.62,smoothstep(-.2,-1.2,p.y)); vec2 l=abs(f-vec2(.34,-.3))*vec2(1.,2.2); base=mix(base,uD,1.-smoothstep(.13,.15,length(l))); base=mix(base,mix(uC,vec3(1.,.95,.9),step(.5,z)),1.-smoothstep(bl,bl+.03,R)); base=mix(base,uA,1.-smoothstep(.10,.13,R)); gl=.95; }
    else if(v<8.5){ vec3 m=abs(o); vec2 a=m.x>.5?p.zy:m.y>.5?p.xz:p.xy; a.y+=m.y>.5?0.:.62; float R=length(a),t=atan(a.y,a.x)+1.5708,st=.24*(.72+.28*cos(t*5.+3.14159)); base=mix(uB,uA,.5+.5*sin((a.x+a.y)*14.)*step(.0,1.)); base=mix(uB,uA,smoothstep(.45,.55,fract((a.x+a.y)*2.6))); base=mix(base,uC,1.-smoothstep(st,st+.012,R)); float e=max(abs(a.x),abs(a.y)); base=mix(base,uD,step(.41,e)); gl=.7; em=uC*(1.-smoothstep(st,st+.012,R))*.12; }
    else if(v<9.5){ base=mix(uB,uA,.5+.5*sin(p.y*30.)); gl=1.; }
    else if(v<10.5){ float w=f3(p*2.4+vec3(0.,uT*.05,0.)); float k=smoothstep(.36,.56,w+.26*(-p.x*.8-p.y*.2)); vec3 ga=mix(uC,uD,smoothstep(.45,.75,n3(p*4.+3.))); base=mix(mix(uB,uA,.55+.45*o.y),ga,k); vec3 g=p*13.,i=floor(g),f=fract(g)-.5; float z=h31(i); vec3 d=f-(h33(i)-.5)*.5; float st=step(.72,z)*(1.-smoothstep(.02,.10+.05*fract(z*17.),length(d))); em=mix(vec3(1.,.88,.5),vec3(.7,.95,1.),fract(z*9.))*st*k*(.75+.4*sin(uT*2.4+z*60.))+ga*k*.28+uC*pow(1.-nv,2.5)*.5; gl=.9; }
    else { vec3 m=abs(o); vec2 a=m.x>.5?p.zy:m.y>.5?p.xz:p.xy; float w=n3(p*5.),ri=.5+.5*sin(a.x*150.),h=n3(vec3((a.x+a.y)*46.,(a.x-a.y)*5.,1.)); base=mix(uB,uA,.55+.3*w+.15*ri*step(m.y,.5)); float y=a.y+.03*sin(a.x*22.); float r=smoothstep(.0,.02,y+.42)*(1.-smoothstep(-.22,-.20,y)),bv=smoothstep(.40,.42,y); base=mix(base,uC,r*smoothstep(.3,.5,h)*.9*step(m.y,.5)); base=mix(base,uD,bv*smoothstep(.3,.5,h)*.9*step(m.y,.5)); base*=.88+.12*smoothstep(.0,.03,.4-abs(a.x)); gl=.05; }`,
  // lackiertes Holz mit Maserung
  boden2: `float w=n3(vec3(p.x*5.,p.y*26.,p.z*5.)+n3(p*3.)*3.); base=mix(vC,vD,pow(1.-nv,1.6)*.55+.12*w); base*=.94+.12*w; gl=.6;`,
  welten: {
    kloetzchen: {
      f: ['#5ad86a', '#ffd04a', '#5ab8ff', '#ffffff'], v: 1, bau: (b) => {
        b.neig = 0.14; b.kipp = 0.34; b.tempo = 0.2; const q = (g: G, x: number, y: number, z: number, a: Anstrich, ry = 0): void => { b.teil(g.rotateY(ry).translate(x, y, z), a); }, n = b.n(20, 9), W = 0.36, Y = -0.82, T = [ROT, BLAU, GELB, GRUEN, LILA];
        b.teil(F.zyl(1.18, 1.18, 0.13, b.n(44, 18)).translate(0, Y - 0.13, 0), { s: 'boden' });
        const bogen = F.platte([[-0.44, 0], [-0.22, 0], ...Array.from({ length: 9 }, (_, i): [number, number] => [-0.22 * Math.cos((i / 8) * Math.PI), 0.12 + 0.22 * Math.sin((i / 8) * Math.PI)]), [0.22, 0], [0.44, 0], [0.44, 0.44], [-0.44, 0.44]], 0.34);
        // vier Ecktürme aus Würfel, Walze und Dach
        ([[1, 1], [1, -1], [-1, -1], [-1, 1]] as const).forEach(([sx, sz], i) => { const x = sx * 0.58, z = sz * 0.58; q(F.box(W, W, W), x, Y, z, T[i]!, 0.1 * sx); for (const s of [1, -1]) { b.teil(F.stern(5, 0.45, 0.02).scale(0.1, 0.1, 1).translate(x, Y + W / 2, z + s * (W / 2 + 0.015)), WEISS); } q(F.zyl(0.15, 0.15, 0.36, n), x, Y + W, z, T[(i + 2) % 5]!); q(F.zyl(0.2, 0.2, 0.05, n), x, Y + W + 0.36, z, WEISS); if (i % 2) q(F.kegel(0.21, 0.36, n), x, Y + W + 0.41, z, T[(i + 1) % 5]!); else q(new THREE.ConeGeometry(0.26, 0.34, 4).rotateY(Math.PI / 4).translate(0, 0.17, 0), x, Y + W + 0.41, z, T[(i + 3) % 5]!); });
        for (const s of [1, -1]) { q(bogen.clone().scale(0.8, 0.85, 0.6), 0, Y, s * 0.6, s > 0 ? GELB : LILA); q(bogen.clone().scale(0.8, 0.85, 0.6), s * 0.6, Y, 0, s > 0 ? BLAU : ROT, Math.PI / 2); }
        // Mittelturm, ein Klotz sitzt schief
        q(F.box(0.52, 0.5, 0.52), 0, Y, 0, GRUEN); q(F.box(0.66, 0.1, 0.66), 0, Y + 0.5, 0, WEISS, 0.2); for (const [x, z] of [[0.2, 0.2], [-0.2, 0.2], [0.2, -0.2], [-0.2, -0.2]] as const) q(F.zyl(0.085, 0.085, 0.36, b.n(14, 7)), x, Y + 0.6, z, ROT); q(F.box(0.62, 0.1, 0.62), 0, Y + 0.96, 0, GELB, 0.1); q(F.box(0.4, 0.38, 0.4), 0.02, Y + 1.06, 0, BLAU, 0.5);
        for (let k = 0; k < 4; k++) b.teil(F.kugel(0.09, 2).scale(1, 1, 0.25).translate(0, Y + 1.25, 0.2).rotateY(0.5 + k * 1.571).translate(0.02, 0, 0), GELB); q(F.platte([[-0.3, 0], [0.3, 0], [0, 0.34]], 0.34), 0, Y + 1.44, 0, ROT, 0.3); q(F.kugel(0.13, b.n(4, 2)).translate(0, 0.12, 0), 0, Y + 1.74, 0, { ...GELB, um: { art: 'schweb', t: 1.6, amp: 0.035 } });
        for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.5; q(i % 2 ? F.box(0.16, 0.16, 0.16) : F.kugel(0.1, 2).translate(0, 0.1, 0), Math.cos(a) * 1.0, Y, Math.sin(a) * 1.0, T[i % 5]!, i); }
      },
    },
    entenruh: {
      f: ['#6ae8ff', '#1a8ae8', '#ffffff', '#ffb0d8'], v: 2, bau: (b) => {
        b.neig = 0.12; b.kipp = 0.24; b.tempo = 0.2; const n = b.n(44, 18), GE: Anstrich = { s: 'glanz', c: '#ffd21a', c2: '#ff9a1a' }, w: Um = { art: 'wiege', t: 1.3, amp: 0.07, ax: v3(0.4, 0, 1), piv: v3(0, -0.4, 0) }, d = b.n(7, 3), an = (g: G, a: Anstrich): void => { b.teil(g, { ...a, um: w }); };
        // Zuber mit Schaum
        b.teil(F.dreh([[0, -1.1], [0.5, -1.08], [0.88, -0.86], [1.06, -0.5], [1.1, -0.24]], n), { s: 'glanz', c: '#ff7ab8', c2: '#a03ac0' }); b.teil(F.reif(1.1, 0.075, n).translate(0, -0.23, 0), { s: 'glanz', c: '#fff4fa', c2: '#ffb0d8' }); b.teil(F.zyl(1.06, 1.06, 0.02, n).translate(0, -0.38, 0), { s: 'boden' }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.8; b.teil(F.kugel(0.14, b.n(3, 2)).translate(Math.cos(a) * 0.6, -1.1, Math.sin(a) * 0.6), GOLD); }
        for (let i = 0; i < 30; i++) { const a = i * 2.4, r = 0.98 - 0.16 * ((i * 7) % 5) / 4, s = 0.09 + 0.09 * ((i * 11) % 7) / 6; b.teil(F.kugel(s, b.gross ? 2 : 0).translate(Math.cos(a) * r, -0.3 + s * 0.3, Math.sin(a) * r), { s: 'glanz', c: '#ffffff', c2: i % 3 ? '#b8e8ff' : '#ffc0ec', um: { art: 'schweb', t: 0.9, ph: i, amp: 0.015 } }); }
        // die Ente
        an(F.knolle(b.n(12, 5), (v) => { const h = Math.max(0, -v.x) * Math.max(0, v.y + 0.25); return 0.6 * (1 + 0.55 * h) * (v.y < -0.3 ? 0.94 : 1); }).scale(1.12, 0.78, 0.95).translate(-0.06, -0.1, 0), GE); an(ei([0.39, 0.38, 0.37], [0.36, 0.56, 0], d), GE);
        an(ei([0.2, 0.05, 0.2], [0.76, 0.55, 0], b.n(4, 2), 0.18), { s: 'glanz', c: '#ff7a1a', c2: '#d83a1a' }); an(ei([0.17, 0.045, 0.17], [0.73, 0.46, 0], b.n(4, 2), -0.12), { s: 'glanz', c: '#ff5a1a', c2: '#c02a1a' });
        for (const s of [1, -1]) { an(ei([0.085, 0.11, 0.05], [0.6, 0.68, s * 0.255], b.n(3, 2)), { s: 'glanz', c: '#1a1040', c2: '#4a3ac0' }); an(F.kugel(0.03, 1).translate(0.65, 0.73, s * 0.29), { s: 'glanz', c: '#ffffff' }); an(ei([0.06, 0.04, 0.03], [0.56, 0.5, s * 0.33], 2), { s: 'matt', c: '#ff8a5a' }); an(F.knolle(b.n(6, 3), (v) => 1 + 0.75 * Math.max(0, -v.x) * Math.max(0, v.y + 0.45)).scale(0.32, 0.21, 0.12).rotateY(s * 0.16).translate(-0.1, -0.02, s * 0.53), { s: 'glanz', c: '#ffb80a', c2: '#ff7a0a' }); }
        for (let i = 0; i < 3; i++) an(schlauch([[0.34, 0.9, 0], [0.28 - i * 0.05, 1.02 + 0.02 * i, 0], [0.12 - i * 0.06, 1.06 - i * 0.03, 0]], (t) => 0.045 * (1 - t * 0.7), 5, 5), GE);
        for (let i = 0; i < 9; i++) { const a = i * 2.1, r = 0.9 + 0.3 * ((i * 5) % 4) / 3; b.teil(F.kugel(0.05 + 0.035 * (i % 3), b.n(3, 2)).translate(Math.cos(a) * r, 0.1 + 0.16 * i * 0.7, Math.sin(a) * r), { s: 'glanz', c: ['#c8f4ff', '#ffd0f4', '#e0d0ff'][i % 3]!, c2: '#ffffff', um: { art: 'schweb', t: 0.8, ph: i * 1.3, amp: 0.08 } }); }
        for (const [r, ph] of [[0.84, 1], [0.84, 3.6]] as const) { const um: Um = { art: 'dreh', t: 0.25, ph }, x = r; b.teil(ei([0.11, 0.07, 0.09], [x, -0.31, 0], 2), { ...GE, um }); b.teil(F.kugel(0.06, 2).translate(x, -0.2, 0.06), { ...GE, um }); b.teil(F.kegel(0.03, 0.07, 5).rotateX(1.57).translate(x, -0.21, 0.11), { s: 'glanz', c: '#ff7a1a', um }); }
      },
    },
    murmelglanz: {
      f: ['#ffd04a', '#2a5aff', '#ffffff', '#ff4ab8'], v: 3, bau: (b) => {
        b.neig = 0.4; b.tempo = 0.3; b.luft = ['#7a9aff', 0.55]; b.teil(F.kugel(0.92, b.n(14, 6)), { s: 'boden' });
        // Rinne, in der kleine Murmeln im Kreis rollen
        const n = b.n(64, 26), um: Um = { art: 'dreh', t: 0.35 }; b.teil(F.reif(1.24, 0.03, n).translate(0, -0.06, 0), GOLD); b.teil(F.reif(1.44, 0.03, n).translate(0, -0.06, 0), GOLD); for (let i = 0; i < 12; i++) { const a = i * 0.5236; b.teil(F.stab(0.02, 0.2).rotateZ(1.571).translate(1.34, -0.08, 0).rotateY(a), GOLD); }
        const C: [string, string][] = [['#ff4a6a', '#ffd0a0'], ['#3ae08a', '#0a6ac0'], ['#ffc82a', '#ff5a2a'], ['#5ad8ff', '#5a2ae0'], ['#ff7ad8', '#7a1ac0'], ['#ffffff', '#5aa8ff'], ['#ff8a2a', '#c01a5a']]; for (let i = 0; i < 9; i++) { const a = i * 0.42, s = [0.155, 0.12, 0.14][i % 3]!; b.teil(F.kugel(s, b.n(5, 2)).translate(Math.cos(a) * 1.34, s * 0.7 - 0.02, Math.sin(a) * 1.34), { s: i % 3 === 1 ? 'streifen' : 'glanz', c: C[i % 7]![0], c2: C[i % 7]![1], um }); }
        b.mond(F.kugel(1, b.n(6, 3)), { s: 'kristall', c: '#c8fff0', c2: '#1ab8a0' }, { r: 1.5, size: 0.17, t: -0.4, neig: 1.1 }); b.funken({ n: 20, c: '#ffffff', c2: '#ffd8a0', art: 'glueh', size: 1.6, r: 1.1 });
      },
    },
    brummkreisel: {
      f: ['#ff4a5a', '#2a7aff', '#2ad0a8', '#ffcf3a'], v: 4, bau: (b) => {
        b.neig = 0.36; b.kipp = 0.2; b.tempo = 0.8; const n = b.n(52, 20);
        b.teil(F.dreh([[0.02, -1.02], [0.09, -0.92], [0.13, -0.8], [0.34, -0.62], [0.72, -0.36], [1.0, -0.12], [1.1, 0.04], [1.08, 0.16], [0.94, 0.3], [0.6, 0.44], [0.26, 0.54], [0.16, 0.62], [0.13, 0.72]], n), { s: 'boden' }); b.teil(F.reif(1.09, 0.05, n).translate(0, 0.08, 0), GOLD); b.teil(F.reif(0.24, 0.035, b.n(24, 12)).translate(0, 0.56, 0), { s: 'glanz', c: '#ffffff', c2: '#a0c0ff' });
        b.teil(F.zyl(0.06, 0.06, 0.5, b.n(12, 6)).translate(0, 0.7, 0), { s: 'streifen', c: '#ffffff', c2: '#ff4a6a' }); b.teil(F.dreh([[0.05, 0], [0.19, 0.05], [0.22, 0.13], [0.16, 0.22], [0, 0.26]], b.n(20, 10)).translate(0, 1.16, 0), GELB); b.teil(F.kegel(0.09, 0.2, b.n(12, 7)).rotateX(Math.PI).translate(0, -0.95, 0), GOLD);
        for (let i = 0; i < 8; i++) { const a = i * 0.785; b.teil(F.kugel(0.075, 2).translate(Math.cos(a) * 1.1, 0.08, Math.sin(a) * 1.1), i % 2 ? WARM : { s: 'licht', c: '#2ab8d8', c2: '#1a60d8' }); }
        // Schwung, der unter ihm im Kreis läuft
        [[0.5, -1.08, 0.032], [0.78, -1.02, 0.024], [1.02, -0.94, 0.018]].forEach(([r, y, d], i) => { for (let k = 0; k < 2; k++) b.teil(F.reif(r!, d!, b.n(24, 10), 2.1).rotateY(k * 3.14 + i).translate(0, y!, 0), { s: 'licht', c: ['#e0a030', '#d84a9a', '#2ab8d8'][i]!, c2: ['#d8600a', '#a01ac0', '#1a60d8'][i]!, um: { art: 'dreh', t: 0.8 } }); });
      },
    },
    kreisbahn: {
      f: ['#8ae85a', '#2ab86a', '#ffd86a', '#fff0c0'], v: 5, bau: (b) => {
        b.neig = 0.34; b.kipp = 0.24; b.tempo = 0.12; b.luft = ['#a8ffb0', 0.35]; b.koerper(() => 0.8, 18); const n = b.n(80, 32), um: Um = { art: 'dreh', t: -0.42, ph: 0.35 };
        // Holzschienen einmal um die Welt
        for (const s of [1, -1]) b.teil(F.reif(0.87, 0.025, n).translate(0, s * 0.15, 0), { s: 'glanz', c: '#e8f0ff', c2: '#7a8ad8' }); const sw = b.n(34, 20); for (let i = 0; i < sw; i++) b.teil(F.box(0.06, 0.44, 0.075).translate(0.82, -0.22, 0).rotateY((i / sw) * 6.283), { s: 'holz', c: '#e8985a', c2: '#8a4030' });
        const wag = (a: number, f: (an: (g: G, x: Anstrich) => void) => void): void => { const m = new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(0.87, 0, 0)).multiply(new THREE.Matrix4().makeRotationZ(-Math.PI / 2)).multiply(new THREE.Matrix4().makeScale(1.75, 1.75, 1.75)); f((g, x) => { b.teil(g.applyMatrix4(m), { ...x, um }); }); }, rad = (an: (g: G, x: Anstrich) => void, z: number, r: number): void => { for (const s of [1, -1]) an(F.zyl(r, r, 0.03, b.n(14, 7)).rotateZ(1.571).translate(s * 0.105, r * 0.85, z), GELB); };
        // Lok, dahinter drei Wagen; z = Fahrtrichtung
        wag(0, (an) => { an(F.box(0.2, 0.06, 0.4).translate(0, 0.05, 0), BLAU); an(F.zyl(0.095, 0.095, 0.25, b.n(16, 8)).rotateX(1.571).translate(0, 0.2, -0.04), ROT); an(F.zyl(0.1, 0.1, 0.03, b.n(16, 8)).rotateX(1.571).translate(0, 0.2, 0.19), GELB); an(F.box(0.21, 0.24, 0.15).translate(0, 0.1, -0.12), BLAU); an(F.box(0.26, 0.035, 0.2).translate(0, 0.34, -0.12), ROT); an(F.box(0.215, 0.09, 0.07).translate(0, 0.2, -0.12), WARM); an(F.zyl(0.03, 0.055, 0.14, 8).translate(0, 0.28, 0.12), GELB); an(F.kugel(0.035, 1).translate(0, 0.21, 0.235), WARM); for (const z of [-0.13, 0, 0.13]) rad(an, z, z < 0 ? 0.08 : 0.055); for (let i = 0; i < 3; i++) an(F.kugel(0.04 + i * 0.013, b.n(2, 1)).translate(0.015 * i, 0.45 + i * 0.03, 0.1 - i * 0.09), { s: 'matt', c: '#ffffff', c2: '#c0d0ff' }); });
        [GRUEN, GELB, LILA].forEach((f, i) => wag(0.78 + i * 0.62, (an) => { an(F.box(0.2, 0.12, 0.27).translate(0, 0.05, 0), f); rad(an, -0.08, 0.05); rad(an, 0.08, 0.05); an(F.box(0.04, 0.03, 0.12).translate(0, 0.06, 0.18), GELB); for (let k = 0; k < 4; k++) an(i === 1 ? F.box(0.08, 0.08, 0.1).translate((k % 2 - 0.5) * 0.09, 0.16, (k >> 1) * 0.12 - 0.06) : F.kugel(0.055, b.n(2, 1)).translate((k % 2 - 0.5) * 0.09, 0.2, (k >> 1) * 0.12 - 0.06), [ROT, BLAU, WEISS, GELB][(k + i) % 4]!); }));
        // Bäume und Häuschen aus Holz
        b.streu(26, (z, i) => i % 5 === 4 ? [{ g: F.box(0.17, 0.15, 0.17), a: WEISS }, { g: new THREE.ConeGeometry(0.16, 0.13, 4).rotateY(Math.PI / 4).translate(0, 0.21, 0), a: ROT }] : z.next() > 0.45 ? [{ g: F.kegel(0.1, 0.27, b.n(12, 6)).translate(0, 0.05, 0), a: GRUEN }, { g: F.zyl(0.025, 0.025, 0.07, 6), a: lack('#d88a5a', '#7a3a3a') }] : [{ g: F.kugel(0.09, b.n(3, 1)).translate(0, 0.17, 0), a: i % 2 ? GRUEN : lack('#ff9ac8', '#c83a9a') }, { g: F.zyl(0.022, 0.022, 0.1, 6), a: lack('#d88a5a', '#7a3a3a') }], { wo: (v) => Math.abs(v.y) > 0.46, size: [0.9, 1.25] });
      },
    },
    sechserpasch: {
      f: ['#ff3a5a', '#a01a6a', '#ffffff', '#ffd04a'], v: 6, bau: (b) => {
        b.neig = 0.2; b.kipp = 0.2; b.tempo = 0.26; const A: [number, number][][] = [[], [[0, 0]], [[-1, 1], [1, -1]], [[-1, 1], [0, 0], [1, -1]], [[-1, 1], [1, 1], [-1, -1], [1, -1]], [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]], [[-1, 1], [-1, 0], [-1, -1], [1, 1], [1, 0], [1, -1]]];
        // Würfel mit runden Kanten; Augen als glänzende Mulden
        const wu = (h: number, m: THREE.Matrix4, a: Anstrich, au: Anstrich, um: Um): void => { b.teil(F.knolle(b.n(7 + h * 8, 5), quader(h)).applyMatrix4(m), { ...a, um }); [6, 5, 3, 4, 2, 1].forEach((z, f) => { const q = new THREE.Matrix4().makeRotationFromEuler(f < 4 ? new THREE.Euler(0, f * 1.5708, 0) : new THREE.Euler(f === 4 ? 1.5708 : -1.5708, 0, 0)); for (const [x, y] of A[z]!) { const k = z === 1 ? 0.3 : 0.185; b.teil(F.kugel(h * k, b.n(h > 0.5 ? 4 : 2, 1)).scale(1, 1, 0.22).translate(x * h * 0.47, y * h * 0.47, h * (Math.abs(x) && Math.abs(y) ? 0.955 : 0.985)).applyMatrix4(q).applyMatrix4(m), { ...au, um }); } }); };
        const l = (x: number, y: number, z: number, rx: number, ry: number, rz: number): THREE.Matrix4 => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
        wu(0.68, l(-0.28, -0.24, 0, 0.45, 0.5, 0.3), { s: 'glanz', c: '#ff2f55', c2: '#8a10a0' }, { s: 'glanz', c: '#ffffff', c2: '#ffd0e8' }, { art: 'schweb', t: 0.9, amp: 0.05 }); wu(0.42, l(0.74, 0.62, 0.05, 0.5, -0.4, -0.5), { s: 'glanz', c: '#fff8ea', c2: '#a8b8ff' }, { s: 'glanz', c: '#2a4aff', c2: '#1a1a8a' }, { art: 'schweb', t: 0.9, amp: 0.07, ph: 1.5 }); wu(0.24, l(0.78, -0.62, 0.2, 0.2, 0.7, 0.6), { s: 'glanz', c: '#ffc81a', c2: '#ff6a1a' }, { s: 'glanz', c: '#7a1a8a', c2: '#3a0a5a' }, { art: 'schweb', t: 0.9, amp: 0.09, ph: 3 });
        for (let i = 0; i < 7; i++) { const a = i * 0.9; b.teil(F.stern(4, 0.35, 0.03).scale(0.07 + 0.03 * (i % 3), 0.07 + 0.03 * (i % 3), 1).rotateY(i).translate(Math.cos(a) * 1.3, 0.8 * Math.sin(i * 2.3), Math.sin(a) * 1.3), { ...WARM, um: { art: 'schweb', t: 1.3, ph: i, amp: 0.06 } }); }
        b.funken({ n: 18, c: '#ffd86a', c2: '#ff9ad0', art: 'glueh', size: 1.6, r: 1.25 });
      },
    },
    innendrin: {
      f: ['#ffd04a', '#c81a5a', '#ff6a8a', '#3ad0b0'], v: 7, bau: (b) => {
        b.neig = 0.12; b.kipp = 0.16; b.tempo = 0.26; const Q: [number, number][] = [[0, -1], [0.5, -0.98], [0.64, -0.86], [0.75, -0.55], [0.76, -0.28], [0.7, -0.08], [0.56, 0.14], [0.48, 0.28], [0.5, 0.42], [0.51, 0.58], [0.45, 0.78], [0.3, 0.93], [0.12, 0.99], [0, 1]];
        // Puppe aus zwei Hälften; s = Größe, u = Fuß der unteren, o = Hub der oberen Hälfte
        const puppe = (s: number, u: number, o: number, tuch: Anstrich, kleid: Anstrich, um?: Um): void => {
          const n = b.n(18 + 22 * s, 10), y = u + s, an = (g: G, h: number, x: Anstrich): void => { b.teil(g.scale(s, s, s).translate(0, y + h, 0), um ? { ...x, um } : x); }, d = b.n(1.6 + 3.5 * s, 1), p1 = b.gross ? 1 : 0;
          an(F.dreh(Q.slice(0, 6), n), 0, kleid); an(F.dreh(Q.slice(5), n), o, tuch); an(F.reif(0.71, 0.035, n).translate(0, -0.08, 0), 0, GOLD); an(F.reif(0.71, 0.035, n).translate(0, -0.08, 0), o, GOLD); if (o) { an(F.zyl(0.68, 0.68, 0.01, n).translate(0, -0.09, 0), 0, { s: 'matt', c: '#4a1a5a' }); }
          for (const v of [1, -1]) { const g = (q: G): G => (v > 0 ? q : q.rotateY(Math.PI));
            an(g(ei([0.35, 0.34, 0.2], [0, 0.52, 0.36], d)), o, { s: 'matt', c: '#ffe6cc', c2: '#ffb89a' }); an(g(ei([0.33, 0.13, 0.14], [0, 0.76, 0.36], d)), o, { s: 'glanz', c: '#7a3a2a', c2: '#c86a3a' });
            for (const x of [1, -1]) { an(g(ei([0.036, 0.055, 0.03], [x * 0.13, 0.54, 0.54], p1)), o, { s: 'glanz', c: '#1a1050', c2: '#4a3ad0' }); an(g(ei([0.06, 0.04, 0.03], [x * 0.2, 0.43, 0.505], p1)), o, { s: 'matt', c: '#ff7a9a' }); an(g(ei([0.15, 0.085, 0.07], [x * 0.14, 0.11, 0.56], b.gross ? d : 0, x * 0.45)), o, GELB); }
            an(g(F.rohr([v3(-0.07, 0.41, 0.545), v3(0, 0.375, 0.555), v3(0.07, 0.41, 0.545)], 0.018, 5, 4)), o, { s: 'glanz', c: '#d02a4a' }); an(g(F.kugel(0.065, p1).translate(0, 0.13, 0.61)), o, { s: 'glanz', c: '#ff8a3a' }); }
        }, KL: Anstrich = { s: 'boden' };
        puppe(0.82, -1.36, 0.86, { s: 'glanz', c: '#ff3a5a', c2: '#a01a7a' }, KL, { art: 'schweb', t: 0.0, amp: 0 }); puppe(0.6, -1.3, 0, { s: 'glanz', c: '#2ab8e8', c2: '#3a2ac0' }, KL);
        // die Kleinen tanzen außen herum
        ([['#ffc02a', '#ff6a2a', 0.36], ['#5ad86a', '#0a7a8a', 0.3], ['#b06aff', '#5a1ac0', 0.24], ['#ff8ac8', '#c02a8a', 0.18]] as const).forEach(([c, c2, s], i) => { const um: Um = { art: 'dreh', t: 0.3, ph: i * 1.15 - 0.4 }; const vor = b.teil.bind(b); b.teil = ((g: G, x: Anstrich) => vor(g.translate(0, 0, 1.12), x)) as typeof b.teil; puppe(s, -0.62 - s, 0, { s: 'glanz', c, c2 }, { s: 'glanz', c: c2, c2: c }, um); b.teil = vor; });
        for (let i = 0; i < 10; i++) { const a = i * 2.4; b.teil(F.stern(4, 0.35, 0.03).scale(0.05 + 0.02 * (i % 3), 0.05 + 0.02 * (i % 3), 1).rotateY(1.2 - a).translate(Math.cos(a) * 0.86, -0.4 + 0.1 * i, Math.sin(a) * 0.86), { ...WARM, um: { art: 'schweb', t: 1.3, ph: i, amp: 0.05 } }); }
      },
    },
    springinsfeld: {
      f: ['#2f8aff', '#1fc0d8', '#ffd02a', '#ff4a6a'], v: 8, bau: (b) => {
        b.neig = 0.16; b.kipp = 0.26; b.tempo = 0.22; const H = 0.46, Y = -1.08; b.teil(F.box(2 * H, 2 * H, 2 * H).translate(0, Y, 0), { s: 'boden' }); for (const x of [1, -1]) for (const z of [1, -1]) for (const y of [0, 1]) b.teil(F.kugel(0.075, 2).translate(x * H, Y + y * 2 * H, z * H), GOLD);
        b.teil(F.box(2 * H, 0.05, 2 * H).translate(0, 0, H).rotateX(-2.0).translate(0, Y + 2 * H, -H), { s: 'glanz', c: '#ff4a6a', c2: '#a01a8a' }); b.teil(F.zyl(0.36, 0.36, 0.02, b.n(24, 10)).translate(0, Y + 2 * H, 0), { s: 'matt', c: '#3a1a7a' }); b.teil(F.zyl(0.035, 0.035, 0.16, 7).rotateZ(-1.571).translate(H, Y + 0.42, 0), GOLD); b.teil(F.zyl(0.03, 0.03, 0.2, 7).translate(H + 0.17, Y + 0.42, 0), GOLD); b.teil(F.kugel(0.065, 2).translate(H + 0.17, Y + 0.64, 0), ROT);
        // Feder und Kopf wippen gemeinsam
        const um: Um = { art: 'wiege', t: 2.1, amp: 0.16, ax: v3(0, 0, 1), piv: v3(0, Y + 0.9, 0) }, an = (g: G, a: Anstrich): void => { b.teil(g, { ...a, um }); }, y0 = Y + 0.8, y1 = 0.42;
        an(F.rohr(Array.from({ length: 41 }, (_, i) => { const t = i / 40, a = t * 6.283 * 5; return v3(Math.cos(a) * (0.27 - 0.05 * t), y0 + (y1 - y0) * t, Math.sin(a) * (0.27 - 0.05 * t)); }), 0.034, b.n(130, 46), b.n(7, 4)), { s: 'glanz', c: '#e8f0ff', c2: '#5a7aff' });
        for (let i = 0; i < 10; i++) an(F.kegel(0.13, 0.34, b.n(8, 5)).scale(1, 1, 0.45).rotateX(1.75).translate(0, 0.44, 0.1).rotateY(i * 0.6283), i % 2 ? { s: 'glanz', c: '#ffd02a', c2: '#ff7a2a' } : { s: 'glanz', c: '#2ad8b0', c2: '#0a6ab0' }); const k = 0.82;
        an(F.kugel(0.4, b.n(8, 3)).translate(0, k, 0), { s: 'matt', c: '#ffe2c4', c2: '#ffb090' });
        // zwei Gesichter, damit immer eins lacht
        for (const s of [1, -1]) { const g = (q: G): G => (s > 0 ? q : q.rotateY(Math.PI)); for (const x of [1, -1]) { an(g(ei([0.055, 0.085, 0.04], [x * 0.14, k + 0.09, 0.365], b.n(3, 2))), { s: 'glanz', c: '#1a1050', c2: '#4a3ad0' }); an(g(F.kugel(0.02, 1).translate(x * 0.14 + 0.02, k + 0.125, 0.402)), { s: 'glanz', c: '#ffffff' }); an(g(ei([0.075, 0.05, 0.03], [x * 0.24, k - 0.06, 0.315], 2)), { s: 'matt', c: '#ff7a9a' }); } an(g(F.kugel(0.075, b.n(3, 2)).translate(0, k, 0.42)), { s: 'glanz', c: '#ff2a4a', c2: '#ff9a9a' }); an(g(F.rohr([v3(-0.19, k - 0.08, 0.35), v3(-0.1, k - 0.17, 0.365), v3(0, k - 0.2, 0.365), v3(0.1, k - 0.17, 0.365), v3(0.19, k - 0.08, 0.35)], 0.026, b.n(12, 6), 5)), { s: 'glanz', c: '#c01a4a' }); }
        // Schellenkappe
        [[-1, '#ff3f5a', '#a01a6a'], [0, '#ffd02a', '#ff7a2a'], [1, '#8a4aff', '#3a1a9a']].forEach(([x, c, c2]) => { const q = x as number, e: P3 = [q * 0.62, k + (q ? 0.3 : 0.86), 0]; an(schlauch([[q * 0.06, k + 0.12, 0], [q * 0.22, k + 0.34, 0], q ? [q * 0.48, k + 0.54, 0] : [0.02, k + 0.62, 0], e], (t) => 0.3 * (1 - t) ** 0.8 + 0.025, b.n(16, 7), b.n(14, 7), 1.15), { s: 'glanz', c: c as string, c2: c2 as string }); an(F.kugel(0.08, b.n(3, 2)).translate(...e), GOLD); });
        an(F.reif(0.385, 0.06, b.n(28, 12)).rotateX(0.05).translate(0, k + 0.17, 0), { s: 'glanz', c: '#ffffff', c2: '#c0b0ff' });
        for (let i = 0; i < 16; i++) { const a = i * 2.4; b.teil((i % 2 ? F.box(0.05, 0.05, 0.012) : F.stab(0.014, 0.06)).rotateX(i).rotateY(i * 2).translate(Math.cos(a) * (0.62 + 0.4 * ((i * 7) % 5) / 4), 0.05 + 0.075 * i, Math.sin(a) * (0.62 + 0.4 * ((i * 7) % 5) / 4)), { s: 'glanz', c: ['#ff4a6a', '#ffd02a', '#2ad8ff', '#7ae85a', '#b06aff'][i % 5]!, um: { art: 'schweb', t: 1.1, ph: i, amp: 0.07 } }); }
      },
    },
    blechfreund: {
      f: ['#5af0e0', '#1a9ac8', '#ff5a5a', '#ffd86a'], v: 9, bau: (b) => {
        b.neig = 0.08; b.kipp = 0.12; b.tempo = 0.24; const d = b.n(8, 4), TU: Anstrich = { s: 'glanz', c: '#2ad8c8', c2: '#0a5ab0' }, OR: Anstrich = { s: 'glanz', c: '#ff6a4a', c2: '#a01a6a' }, SI: Anstrich = { s: 'kristall', c: '#e8f4ff', c2: '#7a8ae0' };
        const kiste = (x: number, y: number, z: number, o: P3, a: Anstrich, um?: Um): void => { b.teil(F.knolle(d, quader(1, 9)).scale(x, y, z).translate(...o), um ? { ...a, um } : a); }, W: Um = { art: 'wiege', t: 1.2, amp: 0.09, ax: v3(0, 0, 1), piv: v3(0, 0.2, 0) }, kp = (g: G, a: Anstrich): void => { b.teil(g, { ...a, um: W }); };
        // Kopf mit Lampenaugen vorn und hinten
        kiste(0.46, 0.34, 0.36, [0, 0.56, 0], TU, W); for (const s of [1, -1]) { for (const x of [1, -1]) { kp(F.zyl(0.125, 0.125, 0.06, b.n(20, 10)).rotateX(1.571).translate(x * 0.19, 0.6, s > 0 ? 0.33 : -0.39), GOLD); kp(ei([0.1, 0.1, 0.05], [x * 0.19, 0.6, s * 0.39], b.n(3, 2)), { s: 'licht', c: '#e0a83a', c2: '#e0700a' }); } kp(F.box(0.3, 0.07, 0.03).translate(0, 0.32, s * 0.36), { s: 'matt', c: '#0a2a6a' }); for (let i = 0; i < 4; i++) kp(F.box(0.045, 0.06, 0.035).translate(-0.105 + i * 0.07, 0.325, s * 0.365), { s: 'glanz', c: '#ffffff', c2: '#c0d8ff' }); }
        for (const x of [1, -1]) { kp(F.zyl(0.13, 0.13, 0.1, b.n(16, 8)).rotateZ(-x * 1.571).translate(x * 0.44, 0.58, 0), OR); kp(F.kugel(0.07, 2).translate(x * 0.55, 0.58, 0), GOLD); } kp(F.zyl(0.025, 0.02, 0.22, 6).translate(0, 0.88, 0), SI); kp(F.kugel(0.085, b.n(3, 2)).translate(0, 1.14, 0), { s: 'licht', c: '#e03a4a', c2: '#c01040' });
        b.teil(F.zyl(0.16, 0.16, 0.14, b.n(16, 8)).translate(0, 0.12, 0), SI);
        // Rumpf mit Herz im Fenster
        kiste(0.5, 0.44, 0.36, [0, -0.3, 0], TU); for (const s of [1, -1]) { b.teil(F.zyl(0.25, 0.25, 0.05, b.n(28, 12)).rotateX(1.571).translate(0, -0.26, s > 0 ? 0.34 : -0.39), GOLD); b.teil(F.zyl(0.2, 0.2, 0.02, b.n(24, 12)).rotateX(1.571).translate(0, -0.26, s > 0 ? 0.385 : -0.405), { s: 'glanz', c: '#1a1060', c2: '#4a2ab0' }); const hz: [number, number][] = Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * 6.283; return [0.0085 * 16 * Math.sin(t) ** 3, 0.0085 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; }); b.teil(F.platte(hz, 0.04).translate(0, -0.25, s * 0.42), { s: 'licht', c: '#e03a5a', c2: '#d01a4a', um: { art: 'puls', t: 3.2, amp: 0.13, piv: v3(0, -0.26, s * 0.42) } }); for (let i = 0; i < 3; i++) b.teil(F.kugel(0.036, 1).translate(-0.12 + i * 0.12, -0.6, s * 0.35), [OR, GOLD, { s: 'glanz', c: '#ffffff' } as Anstrich][i]!); }
        for (const x of [1, -1]) {
          for (let i = 0; i < 3; i++) b.teil(F.zyl(0.115 - i * 0.004, 0.115, 0.075, b.n(14, 7)).translate(x * 0.24, -0.84 - i * 0.09, 0), i % 2 ? OR : SI); b.teil(F.knolle(b.n(5, 3), quader(1, 6)).scale(0.19, 0.11, 0.27).translate(x * 0.24, -1.13, 0.05), OR);
          // Arme nach oben, er jongliert
          b.teil(F.kugel(0.13, b.n(4, 2)).translate(x * 0.56, -0.06, 0), GOLD); b.teil(F.rohr([v3(x * 0.56, -0.06, 0), v3(x * 0.82, -0.12, 0.04), v3(x * 0.96, 0.1, 0.06), v3(x * 0.98, 0.3, 0.06)], 0.07, b.n(14, 6), b.n(9, 5)), SI); b.teil(F.zyl(0.1, 0.12, 0.09, b.n(12, 7)).translate(x * 0.98, 0.3, 0.06), OR); b.teil(F.reif(0.12, 0.04, b.n(16, 8), 4.4).rotateX(1.571).rotateZ(3.77).translate(x * 0.98, 0.5, 0.06), OR);
        }
        const o = v3(0, 0.52, 0.06); [[TU, '#ff8a3a', '#c01a5a'], [TU, '#5ab8ff', '#3a1ad0'], [TU, '#a8f05a', '#0a8a6a'], [TU, '#ffd86a', '#e05a1a']].forEach(([, c, c2], i) => { const um: Um = { art: 'dreh', t: 0.7, ph: i * 1.571, ax: v3(0, 0, 1), piv: o }; b.teil(F.kugel(0.145, b.n(5, 2)).translate(0.96, 0.52, 0.06), { s: i % 2 ? 'streifen' : 'glanz', c: c as string, c2: c2 as string, um }); if (!(i % 2)) b.teil(F.reif(0.23, 0.02, b.n(24, 10)).rotateX(0.5).translate(0.96, 0.52, 0.06), { ...GOLD, um }); });
        b.funken({ n: 26, c: '#ffd86a', c2: '#8af0ff', art: 'steig', size: 1.1, r: 1.25 });
      },
    },
    sternschimmel: {
      f: ['#ffffff', '#b8a0ff', '#5a2ae0', '#ff4ac0'], v: 10, bau: (b) => {
        b.neig = 0.04; b.kipp = 0.14; b.tempo = 0.2; const um: Um = { art: 'wiege', t: 1.3, amp: 0.13, ax: v3(0, 0, 1), piv: v3(0, 0.6, 0) }, m = new THREE.Matrix4().makeTranslation(-0.02, 0.04, 0), an = (g: G, a: Anstrich): void => { b.teil(g, { ...a, um }); };
        pferd(b, m, b.gross ? 5 : 2, { leib: { s: 'boden' }, haar: { s: 'licht', c: '#e0a030', c2: '#e0407a' }, zeug: GOLD }, um);
        // Kufen in Regenbogenfarben
        for (const s of [1, -1]) ['#ff4a6a', '#ffb02a', '#3ad88a', '#3a9aff', '#a04aff'].forEach((c, i) => an(F.rohr(Array.from({ length: 13 }, (_, k) => { const a = -0.95 + (k / 12) * 1.9, r = 1.62 - i * 0.036; return v3(Math.sin(a) * r, 0.6 - Math.cos(a) * r + (Math.abs(a) > 0.8 ? (Math.abs(a) - 0.8) * 0.5 : 0), s * 0.3); }), 0.026, b.n(36, 14), b.n(7, 4)).scale(1, 1, 1), { s: 'glanz', c, c2: '#5a1ac0' })); for (const x of [-0.72, 0.72]) an(F.stab(0.035, 0.6).rotateX(1.571).translate(x, -0.8, 0), GOLD);
        // Horn aus Licht und Flügel
        an(schlauch([[0.66, 0.86, 0], [0.76, 1.02, 0], [0.88, 1.24, 0]], (t) => 0.05 * (1 - t), b.n(10, 5), b.n(8, 5)), WARM);
        for (const s of [1, -1]) { const w: Um = { art: 'wiege', t: 1.3, amp: 0.2, ph: 0.8, ax: v3(1, 0, 0), piv: v3(0, 0.2, s * 0.2) }; for (let i = 0; i < 7; i++) b.teil(F.blatt(0.16, 0.12, b.n(4, 2)).scale(1, 1.05 - i * 0.09, 1).rotateZ(0.05 + i * 0.23).rotateX(s * (0.62 + i * 0.05)).translate(0.12 - i * 0.03, 0.2, s * 0.2), { s: 'glanz', c: ['#ffffff', '#f0e0ff', '#d8c0ff', '#ffb0e8'][i % 4]!, c2: i % 2 ? '#a05aff' : '#ff6ad0', glow: 0.42, um: s > 0 ? w : { ...w, amp: -0.2 } }); }
        an(F.rohr([v3(0.98, 0.56, 0.12), v3(0.7, 0.42, 0.22), v3(0.3, 0.3, 0.26), v3(0.06, 0.3, 0.12)], 0.016, b.n(16, 7), 5), GOLD); an(F.rohr([v3(0.98, 0.56, -0.12), v3(0.7, 0.42, -0.22), v3(0.3, 0.3, -0.26), v3(0.06, 0.3, -0.12)], 0.016, b.n(16, 7), 5), GOLD);
        for (let i = 0; i < 9; i++) { const a = i * 0.698; b.teil(F.stern(5, 0.42, 0.04).scale(0.075 + 0.03 * (i % 3), 0.075 + 0.03 * (i % 3), 1).rotateY(1.57).translate(1.45, 0.25 * Math.sin(i * 2.1), 0).rotateY(a), { ...WARM, um: { art: 'dreh', t: 0.3 } }); }
        b.ring({ c: '#ffd86a', c2: '#c84aff', art: 'staub', r0: 1.35, r1: 1.62, neig: 0.12, alpha: 0.9 }); b.funken({ n: 60, c: '#ffe08a', c2: '#ff9af0', art: 'kreis', size: 1.5, r: 1.3 });
      },
    },
    pappkapitaen: {
      f: ['#e8a868', '#b87040', '#ff4a4a', '#3a8aff'], v: 11, bau: (b) => {
        b.neig = 0.3; b.kipp = 0.16; b.tempo = 0.26; const PA: Anstrich = { s: 'boden' }, W = 0.4, an = (g: G, a: Anstrich): void => { b.teil(g.translate(0, 0.12, 0), a); }, KL: Anstrich = { s: 'glanz', c: '#fff0c0', c2: '#e8c890' };
        // Karton als Rumpf, die Spitze aus Pappe gefaltet
        an(F.box(2 * W, 1.05, 2 * W).translate(0, -0.6, 0), PA); an(new THREE.ConeGeometry(W * 1.52, 0.62, 4).rotateY(Math.PI / 4).translate(0, 0.76, 0), { s: 'matt', c: '#ff4a4a', c2: '#c01a4a' }); an(F.box(2 * W + 0.05, 0.09, 2 * W + 0.05).translate(0, 0.38, 0), KL); an(F.zyl(0.012, 0.012, 0.3, 5).translate(0, 1.02, 0), { s: 'matt', c: '#5a4ae0' }); an(F.kugel(0.075, 2).translate(0, 1.34, 0), { s: 'licht', c: '#e0a030', c2: '#d8600a' });
        for (let i = 0; i < 4; i++) {
          const q = (g: G): G => g.rotateY(i * Math.PI / 2);
          an(q(F.box(2 * W - 0.03, 0.025, 0.3).translate(0, 0, 0.15).rotateX(0.75).translate(0, -0.6, W)), PA);
          // Bullauge aus einem Pappteller, innen brennt Licht
          an(q(F.zyl(0.235, 0.235, 0.035, b.n(28, 12)).rotateX(1.571).translate(0, 0.12, W)), { s: 'matt', c: '#ffffff', c2: '#ffd8e8' }); an(q(F.reif(0.225, 0.028, b.n(28, 12)).rotateX(1.571).translate(0, 0.12, W + 0.035)), { s: 'matt', c: i % 2 ? '#3a8aff' : '#ffb82a', c2: '#ff6a4a' }); an(q(F.zyl(0.17, 0.17, 0.02, b.n(24, 10)).rotateX(1.571).translate(0, 0.12, W + 0.03)), { s: 'licht', c: '#e0a030', c2: '#d8700a' }); an(q(F.box(0.34, 0.025, 0.012).translate(0, 0.108, W + 0.052)), KL); an(q(F.box(0.025, 0.34, 0.012).translate(0, -0.05, W + 0.052)), KL);
          an(q(F.box(0.42, 0.07, 0.008).rotateZ(0.5).translate(0.16, -0.42, W + 0.004)), KL); an(q(F.box(0.42, 0.07, 0.008).rotateZ(-0.5).translate(0.16, -0.42, W + 0.006)), KL); an(q(F.stern(5, 0.45, 0.02).scale(0.12, 0.12, 1).rotateZ(0.2).translate(-0.2, -0.4, W + 0.01)), { s: 'matt', c: '#ffd02a', c2: '#ff9a2a' });
          // Flossen und Röhren an den Ecken
          an(F.platte([[0, 0.55], [0.12, 0.42], [0.58, -0.28], [0.56, -0.5], [0, -0.12]], 0.05).translate(W * 1.3, -0.42, 0).rotateY(i * Math.PI / 2 + Math.PI / 4), { s: 'matt', c: i % 2 ? '#2ac8b0' : '#ffb82a', c2: i % 2 ? '#0a6ab0' : '#ff5a2a' });
          if (i % 2) continue; const r = W + 0.17, t = (g: G): G => q(g.translate(r, -0.4, 0)); an(t(F.zyl(0.14, 0.14, 0.5, b.n(18, 8))), { s: 'streifen', c: '#fff0d0', c2: i ? '#ff5a7a' : '#5aa8ff' }); an(t(F.kegel(0.17, 0.24, b.n(18, 8)).translate(0, 0.5, 0)), { s: 'matt', c: '#5a4ae0', c2: '#2a1a9a' });
          for (let k = 0; k < 4; k++) an(t(F.blatt(0.28, 0.12, 2).scale(0.42, 0.34 + 0.08 * (k % 2), 0.42).rotateX(Math.PI - 0.18).rotateY(k * 1.571).translate(0, 0.03, 0)), { s: 'licht', c: k % 2 ? '#e0a030' : '#e0501a', c2: '#d8300a', um: { art: 'puls', t: 5, ph: i + k, amp: 0.05, piv: v3(0, -0.3, 0) } });
        }
        // Feuer aus Seidenpapier
        for (let i = 0; i < 16; i++) { const k = i % 2, a = i * 0.3927; an(F.blatt(0.24, 0.16, b.n(4, 2)).scale(0.85, k ? 0.62 : 0.88, 0.85).rotateX(Math.PI - (k ? 0.12 : 0.34)).translate(0, 0, k ? 0.08 : 0.2).rotateY(a).translate(0, -0.52, 0), { s: 'licht', c: k ? '#ffd04a' : i % 4 ? '#e0701a' : '#e0301a', c2: k ? '#e0901a' : '#c8201a', um: { art: 'puls', t: 4.2, ph: i * 0.8, amp: 0.05, piv: v3(0, -0.4, 0) } }); }
        // Wachsmalspur im Kringel und selbst gebastelte Planeten
        ['#e0304a', '#e0901a', '#38b850', '#2a80e0', '#9a3ae0'].forEach((c, i) => b.teil(F.rohr(Array.from({ length: 25 }, (_, k) => { const t = k / 24, a = 0.6 + t * 8.2, r = 0.55 + 0.78 * Math.sin(Math.min(1, t * 1.7) * 1.571) + i * 0.045 + 0.02 * Math.sin(k * 2.1 + i); return v3(Math.cos(a) * r, -1.25 + 1.95 * t + i * 0.012, Math.sin(a) * r); }), 0.021, b.n(110, 36), b.n(5, 3)), { s: 'licht', c, c2: c })); 
        ([[1.3, 0.95, 0.17, '#ff8a4a', '#ffd86a', 0.4], [1.42, -0.5, 0.14, '#6ae0ff', '#3a5af0', 2.6], [1.36, 0.25, 0.11, '#ff8ad0', '#fff0c0', 4.4]] as const).forEach(([r, y, s, c, c2, ph], i) => { const um: Um = { art: 'dreh', t: 0.22, ph }; b.teil(F.kugel(s, b.n(5, 2)).translate(r, y, 0), { s: i === 1 ? 'fels' : 'streifen', c, c2, um }); if (!i) b.teil(F.platte([...Array(24)].map((_, k): [number, number] => [Math.cos(k * 0.2618) * 0.31, Math.sin(k * 0.2618) * 0.31]), 0.015, [...Array(24)].map((_, k): [number, number] => [Math.cos(k * 0.2618) * 0.2, Math.sin(k * 0.2618) * 0.2])).rotateX(1.2).translate(r, y, 0), { s: 'matt', c: '#fff0c0', c2: '#ff9a5a', um }); });
        for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 1.15 + 0.3 * ((i * 5) % 4) / 3, z = 0.06 + 0.03 * (i % 3); b.teil(F.stern(5, 0.45, 0.025).scale(z, z, 1).rotateZ(i).rotateY(1.57 - a).translate(Math.cos(a) * r, -0.7 + 0.16 * i, Math.sin(a) * r), { s: 'licht', c: i % 3 ? '#e0a830' : '#e0509a', c2: i % 3 ? '#d8700a' : '#c01a7a', um: { art: 'schweb', t: 1.1, ph: i, amp: 0.05 } }); }
        b.funken({ n: 50, c: '#ffd86a', c2: '#ff9ad8', art: 'glueh', size: 1.5, r: 1.35 });
      },
    },
  },
});
