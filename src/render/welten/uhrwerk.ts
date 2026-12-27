import * as THREE from 'three';
import { type Anstrich, type Bau, F, familie, fuege, type G, kreis, type Um, v3 } from './kit';

/** Fläche aus zwei Laufzahlen 0..1; zu = schließt sich in dieser Richtung */
const flaeche = (nu: number, nv: number, f: (u: number, v: number) => [number, number, number], zuU = false, zuV = false): G => {
  const pos: number[] = [], idx: number[] = [], a = zuU ? nu : nu + 1, c = zuV ? nv : nv + 1; for (let i = 0; i < a; i++) for (let j = 0; j < c; j++) pos.push(...f(i / nu, j / nv));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const o = i * c + j, p = ((i + 1) % a) * c + j, k = (j + 1) % c - j; idx.push(o, o + k, p, o + k, p + k, p); } return F.netz(pos, idx);
};
/** Schlauch mit wechselndem Radius: Tiere, Rohre, Hörner */
const schlauch = (p: THREE.Vector3[], r: (t: number) => number, n: number, k: number, hoch = 1): G => {
  const c = new THREE.CatmullRomCurve3(p), fr = c.computeFrenetFrames(n, false); return flaeche(n, k, (u, w) => { const i = Math.round(u * n), o = c.getPointAt(u), a = w * Math.PI * 2, q = Math.max(0.001, r(u)); return o.addScaledVector(fr.normals[i]!, Math.cos(a) * q).addScaledVector(fr.binormals[i]!, Math.sin(a) * q * hoch).toArray() as [number, number, number]; }, false, true);
};
/** flacher Reif mit eckigem Querschnitt um die y-Achse */
const band = (r: number, dick: number, h: number, n: number): G => fuege(...([[[r + dick, -h], [r + dick, h]], [[r + dick, h], [r - dick, h]], [[r - dick, h], [r - dick, -h]], [[r - dick, -h], [r + dick, -h]]] as [number, number][][]).map((p) => F.dreh(p, n)));
const lage = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): THREE.Matrix4 => new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), v3(1, 1, 1));
const GOLD: Anstrich = { s: 'boden2', c: '#ffc83a', c2: '#d0561a' }, SILBER: Anstrich = { s: 'boden2', c: '#dceeff', c2: '#6a74d8' }, KUPFER: Anstrich = { s: 'boden2', c: '#ff9468', c2: '#b02c50' };
/** Zifferblatt in der x-y-Ebene mit laufenden Zeigern, m stellt es an seinen Ort */
const ziffer = (b: Bau, m: THREE.Matrix4, r: number, f: { blatt: string; strich: string; zeiger: string }, t = 0.5): void => {
  const leg = (g: G): G => g.clone().applyMatrix4(m), piv = v3(0, 0, 0).applyMatrix4(m), ax = v3(0, 0, 1).transformDirection(m), um = (k: number): Um => ({ art: 'dreh', t: -t * k, ax, piv });
  b.teil(leg(F.zyl(r, r, 0.04, b.n(40, 16)).rotateX(Math.PI / 2)), { s: 'glanz', c: f.blatt, c2: f.blatt, glow: 0.12 });
  for (let i = 0; i < 12; i++) b.teil(leg(F.box(i % 3 ? r * 0.05 : r * 0.1, i % 3 ? r * 0.12 : r * 0.2, 0.03).translate(0, r * 0.7, 0.05).rotateZ(i * Math.PI / 6)), { s: 'glanz', c: f.strich });
  b.teil(leg(F.platte([[-r * 0.07, -r * 0.12], [r * 0.07, -r * 0.12], [r * 0.05, r * 0.4], [0, r * 0.52], [-r * 0.05, r * 0.4]], 0.03).translate(0, 0, 0.075)), { s: 'glanz', c: f.zeiger, um: { ...um(0.25), ph: -1.05 } });
  b.teil(leg(F.platte([[-r * 0.05, -r * 0.16], [r * 0.05, -r * 0.16], [r * 0.03, r * 0.66], [0, r * 0.78], [-r * 0.03, r * 0.66]], 0.03).translate(0, 0, 0.11)), { s: 'glanz', c: f.zeiger, um: { ...um(1), ph: 1.05 } });
  b.teil(leg(F.kugel(r * 0.09, 2).translate(0, 0, 0.11)), GOLD);
};
/** Aufziehschlüssel, steht auf y = 0 */
const schluessel = (b: Bau): G => fuege(F.zyl(0.07, 0.055, 0.3, 8), ...[-1, 1].map((x) => F.reif(0.13, 0.042, b.n(18, 10)).rotateX(Math.PI / 2).translate(x * 0.15, 0.4, 0)));
const PLATTEN = `vec2 a=vec2(atan(p.z,p.x)*2.546,p.y*5.); a.x+=.5*mod(floor(a.y),2.);`;

/** Uhrwerk: vernietete Platten, Email und poliertes Metall, dazwischen Licht aus dem Innern */
export default familie({
  hoehe: `if(v<4.5){ ${PLATTEN} vec2 g=abs(fract(a)-.5); float fu=smoothstep(.5,.455,max(g.x,g.y)); vec2 k=abs(fract(a)-.5)-.38; return .03*fu+.02*smoothstep(.05,.02,length(k)); }
    if(v<5.5){ float y=p.y*7.; return .03*fract(-y); } if(v>7.5&&v<8.5){ vec2 a=vec2(p.x*4.5,atan(p.y,p.z)*1.91); vec2 g=abs(fract(a)-.5); return .02*smoothstep(.5,.44,max(g.x,g.y)); } return 0.;`,
  boden: `if(v<4.5){ ${PLATTEN} vec2 id=floor(a),g=abs(fract(a)-.5); float fu=smoothstep(.5,.45,max(g.x,g.y)),ni=smoothstep(.05,.035,length(g-.38)); float z=h21(mod(id,vec2(16.,99.))+v); base=mix(uB,uA,.35+.65*z)*(.75+.35*f3(p*8.)); base=mix(base,uC,step(.82,z)*.7); base=mix(base,uA*1.1,ni); base*=.35+.65*fu; float pa=smoothstep(.55,.68,f3(p*3.+v))*fu; base=mix(base,vec3(.25,.6,.52),pa*(v<1.5?.55:.0));
      em=uD*(1.-fu)*(.7+.3*sin(uT*2.+id.y)); gl=mix(1.,.3,pa); me=.42*fu*(1.-pa); if(v>1.5) me=.12; }
    else if(v<5.5){ float y=p.y*7.,x=p.z*7.+.5*mod(floor(y),2.); vec2 f=vec2(fract(x)-.5,fract(y)); float z=h21(vec2(floor(x),floor(y))+3.); base=mix(uB,uA,z*.7+.3*f.y); base*=.45+.55*smoothstep(.5,.4,abs(f.x)); base=mix(base,uC,step(.86,z)); gl=.35; }
    else if(v<6.5){ float s=p.y>0.?smoothstep(.47,.45,p.y+.02*sin(p.x*5.+uT)):smoothstep(-.42,-.44,p.y-.05*sin(p.z*4.)); float k=h31(floor(p*34.)); vec3 g=mix(uC*.35,uB,.5+.5*p.y)+uB*pow(1.-nv,2.)*1.2; base=mix(g,mix(uA*.88,uA*1.12,n3(p*16.)),s); float st=step(.985,h31(floor(p*17.+7.)))*(1.-s); em=uD*st*(.5+.5*sin(uT*2.+k*30.))+uA*s*(.2+.9*step(.965,k)*(.5+.5*sin(uT*3.+k*99.))); gl=mix(1.,.3,s); }
    else if(v<7.5){ float R=length(p.xz),a=atan(p.z,p.x)/6.28318+.5; float s=fract(a*12.),st=floor(a*12.),w=fwidth(a*12.); w=min(w,.1); float str=abs(s-.5)*R; vec3 t=mix(uA,uB,step(.5,fract(st*.5))); float ri=smoothstep(.02,.012,abs(R-.86))+smoothstep(.02,.012,abs(R-.5)); base=t*(.8+.35*n3(p*9.)); float ster=smoothstep(.0,.05,abs(fract(a*8.)-.5)*2.*.62+.16-R*1.05+.1); base=mix(base,uC,ster); base=mix(base,uC*1.1,min(ri,1.)); base*=mix(1.,.55,smoothstep(.5-w,.5,abs(s-.5))*step(.5,R)); gl=.7; em=uC*(ster+ri)*.12; }
    else if(v<8.5){ vec2 a=vec2(p.x*4.5,atan(p.y,p.z)*1.91),id=floor(a),g=abs(fract(a)-.5); float fu=smoothstep(.5,.44,max(g.x,g.y)),ni=smoothstep(.07,.04,length(g-.37)),z=h21(id+2.); base=mix(uB,uA,.3+.7*z); base=mix(base,uC,step(.85,z)); float bu=(1.-smoothstep(-.04,.0,p.y-.14*p.x)); base=mix(base,uD*(.72+.28*smoothstep(.2,.35,abs(fract(p.z*7.)-.5))),bu); base=mix(base,vec3(1.,.9,.6),ni*(1.-bu)); base*=.6+.4*mix(fu,1.,bu); base+=uA*.18*max(n.y,0.); em=uD*vec3(.95,.9,1.)*bu*.3; gl=.95; me=.08; }
    else if(v<10.5){ float w=f3(p*3.5); base=mix(uB,uA,smoothstep(.25,.6,w+.25*p.y)); float ad=smoothstep(.035,.0,abs(n3(p*3.3+4.)-.5))*smoothstep(.35,.6,n3(p*2.+1.)); base=mix(base,uC,ad); em=uC*ad*(.5+.5*sin(uT*2.4-length(p)*5.))+uA*pow(1.-nv,2.5)*.5; gl=1.; }
    else { float R=length(p.xz); float s=fract(atan(p.z,p.x)*1.90986+.5); base=mix(uB,uA,.35+.65*smoothstep(.0,.06,s)*(1.-smoothstep(.94,1.,s))); base*=.9+.2*n3(p*9.); em=uC*exp(-R*R*7.)*.9; base=mix(base,uD,smoothstep(.55,.1,R)*.8); gl=.6; }`,
  // poliertes Metall: helle und dunkle Bänder je nach Spiegelrichtung
  boden2: `vec3 R=reflect(normalize(vW-cameraPosition),n); float y=R.y+.25*R.x; base=mix(vD,vC,smoothstep(-.95,.25,y)); base=mix(base,vD,.6*(1.-smoothstep(.0,.09,abs(y+.1)))); base=mix(base,mix(vC,vec3(1.),.55),smoothstep(.55,.68,y)*(1.-smoothstep(.8,.95,y))*.5); base*=.92+.12*n3(p*26.); em=vC*pow(1.-nv,3.)*.35; gl=.85; me=.06;`,
  welten: {
    raederturm: {
      f: ['#ffd866', '#a8481a', '#3ad8c8', '#ff8a5a'], v: 2, bau: (b) => {
        b.neig = 0.2; b.kipp = 0.3; b.tempo = 0.1;
        // Räder verschiedener Größe auf einer leuchtenden Achse, jedes läuft gegen das nächste
        const L: [number, number, number, Anstrich, string][] = [[1.2, -0.72, 18, GOLD, '#18b8b8'], [0.52, -0.34, 10, { s: 'glanz', c: '#ff4a6a', c2: '#a01a5a' }, '#ffd866'], [0.95, 0.02, 15, { s: 'glanz', c: '#18c0c0', c2: '#0a4a9a' }, '#ffd24a'], [0.42, 0.36, 9, SILBER, '#ff5a7a'], [0.68, 0.68, 12, KUPFER, '#ffe08a'], [0.3, 0.96, 8, GOLD, '#5ad8ff']];
        L.forEach(([r, y, z, a, c], i) => {
          const t = (i % 2 ? -0.35 : 0.35) / (0.4 + r), um: Um = { art: 'dreh', t };
          b.teil(F.zahnrad(z, 0.19 / r, 0.12).rotateX(Math.PI / 2).scale(r, r, r).translate(0, y, 0), { ...a, um }); b.teil(band(r * 0.6, r * 0.05, 0.12, b.n(32, 12)).translate(0, y, 0), { s: 'glanz', c, c2: c, um });
          const n = Math.round(4 + r * 6); for (let k = 0; k < n; k++) { const w = (k / n) * 6.283; b.teil(F.kugel(0.035 + 0.02 * r, 1).translate(Math.cos(w) * r * 0.71, y + 0.1, Math.sin(w) * r * 0.71), { s: k % 2 ? 'licht' : 'glanz', c: k % 2 ? '#e0a02a' : c, c2: k % 2 ? '#c0400a' : c, um }); }
        });
        b.teil(F.zyl(0.2, 0.16, 1.85, b.n(14, 7)).translate(0, -0.95, 0), { s: 'licht', c: '#2ab8d0', c2: '#1a50c0' });
        b.teil(F.kegel(0.42, 0.55, b.n(16, 8)).rotateX(Math.PI).translate(0, -0.82, 0), GOLD); b.teil(F.gem(6, 0.32, 0.12).translate(0, 1.1, 0), { s: 'kristall', c: '#b8ffff', c2: '#2a8aff', um: { art: 'schweb', t: 1.6, amp: 0.04 } });
        b.funken({ n: 16, c: '#8af0ff', c2: '#ffe0a0', art: 'steig', size: 1.1, r: 1.2 });
      },
    },
    weckruf: {
      f: ['#ff5a5a', '#c01a4a', '#ffd866', '#8af0ff'], v: 3, bau: (b) => {
        b.neig = 0.14; b.kipp = 0.1; b.tempo = 0.22;
        const n = b.n(44, 18), z = (g: G): G => g.rotateX(Math.PI / 2);
        b.teil(z(F.dreh([[0.8, -0.36], [0.92, -0.33], [1.0, -0.2], [1.02, 0], [1.0, 0.2], [0.92, 0.33], [0.8, 0.36]], n)), { s: 'glanz', c: '#ff3a4a', c2: '#8a1050' });
        // zwei Gesichter: vorn und hinten
        for (const s of [1, -1]) { b.teil(z(F.reif(0.83, 0.075, n)).translate(0, 0, s * 0.35), GOLD); ziffer(b, lage(0, 0, s * 0.32, 0, s > 0 ? 0 : Math.PI), 0.8, { blatt: '#fff6e0', strich: '#3a2a7a', zeiger: '#2a3ab0' }); }
        for (const s of [1, -1]) {
          const w = s * 0.62, an = (g: G): G => g.rotateZ(-w);
          b.teil(an(F.zyl(0.05, 0.05, 0.3, 8).translate(0, 0.95, 0)), GOLD); b.teil(an(F.dreh([[0.36, 0], [0.37, 0.05], [0.33, 0.17], [0.22, 0.28], [0, 0.33]], b.n(24, 10)).translate(0, 1.13, 0)), { ...GOLD, um: { art: 'wiege', t: 9, amp: 0.05, ax: v3(0, 0, 1), piv: v3(Math.sin(w) * 1.1, Math.cos(w) * 1.1, 0) } });
          b.teil(an(F.kugel(0.06, 2).translate(0, 1.48, 0)), { s: 'glanz', c: '#ff3a4a', c2: '#8a1050' }); b.teil(F.stab(0.085, 0.36).rotateZ(s * 0.6).translate(s * 0.7, -1.0, 0), GOLD); b.teil(F.kugel(0.13, 2).translate(s * 0.84, -1.18, 0), { s: 'glanz', c: '#ff3a4a', c2: '#8a1050' });
        }
        const um: Um = { art: 'wiege', t: 9, amp: 0.3, ax: v3(0, 0, 1), piv: v3(0, 1, 0) }; b.teil(F.zyl(0.035, 0.03, 0.42, 7).translate(0, 0.98, 0), { ...SILBER, um }); b.teil(F.stab(0.085, 0.14).rotateZ(1.57).translate(0, 1.42, 0), { ...SILBER, um });
        // Klang, der nach oben wegspringt
        for (const s of [1, -1]) for (let i = 0; i < 2; i++) b.teil(F.rohr([-0.35, 0, 0.35].map((a) => v3(Math.sin(s * 0.75 + a) * (1.62 + i * 0.16), Math.cos(s * 0.75 + a) * (1.62 + i * 0.16), 0)), 0.03, b.n(8), 5), { s: 'licht', c: '#2ac0e0', c2: '#1a60e0', um: { art: 'puls', t: 5, amp: 0.03, ph: i * 1.5 } });
      },
    },
    kesselruh: {
      f: ['#3ad8b8', '#0f6a8a', '#ff9a5a', '#ff8a2a'], v: 4, bau: (b) => {
        b.neig = 0.3; b.tempo = 0.2; b.luft = ['#6affd8', 0.35]; b.koerper(() => 0.86, 18);
        // Schlote mit Dampf
        const rot: Anstrich = { s: 'glanz', c: '#ff5a4a', c2: '#a01a4a' };
        ([[0, 0, 0.46, 0.21], [0.45, 0.15, 0.32, 0.17], [-0.36, 0.36, 0.26, 0.15], [-0.2, -0.45, 0.3, 0.16]] as const).forEach(([x, z, h, r], i) => {
          const d = v3(x, 1, z), g = (q: G): G => b.auf(q, d, 1, 0.08); b.teil(g(F.zyl(r, r * 0.85, h, b.n(18, 8))), KUPFER); b.teil(g(F.zyl(r * 1.15, r * 1.25, 0.09, b.n(18, 8)).translate(0, h, 0)), GOLD); b.teil(g(F.zyl(r * 0.98, r * 0.98, 0.07, b.n(18, 8)).translate(0, h * 0.45, 0)), rot); b.teil(g(F.zyl(r * 0.85, r * 0.85, 0.02, b.n(14, 7)).translate(0, h + 0.09, 0)), { s: 'licht', c: '#e09a2a', c2: '#c8440a' });
          for (let k = 0; k < 3; k++) b.teil(g(F.kugel(r * (0.5 + 0.22 * k), b.n(3, 2)).translate((k - 1) * r * 0.5, h + 0.13 + k * r * 0.62, 0)), { s: 'matt', c: '#ffffff', c2: '#a8d8ff', um: { art: 'schweb', t: 1.1, ph: i * 1.3 + k * 0.7, amp: 0.045 } });
        });
        // Bullaugen, Ventile und Rohre rundum
        b.orte(9, (v) => v.y < 0.62 && v.y > -0.85).forEach((d, i) => {
          const g = (q: G): G => b.auf(q, d, i % 2 ? 1 : 1.35, 0.03);
          if (i % 3 < 2) { b.teil(g(F.reif(0.2, 0.05, b.n(22, 10)).translate(0, 0.04, 0)), GOLD); b.teil(g(F.kugel(0.18, b.n(3, 2)).scale(1, 0.45, 1)), { s: 'licht', c: '#e0922a', c2: '#c8440a' }); }
          else { const um: Um = { art: 'dreh', t: 0.7, ax: d, piv: v3(0, 0, 0) }; b.teil(g(F.zyl(0.05, 0.04, 0.22, 7)), GOLD); b.teil(g(F.reif(0.17, 0.035, b.n(18, 9)).translate(0, 0.2, 0)), { ...rot, um }); for (let k = 0; k < 2; k++) b.teil(g(F.box(0.32, 0.035, 0.04).rotateY(k * 1.57).translate(0, 0.18, 0)), { ...rot, um }); }
        });
        for (let i = 0; i < 4; i++) { const w = i * 1.57 + 0.4; b.teil(F.rohr([0, 1, 2, 3, 4, 5].map((k) => { const y = 0.62 - k * 0.27, r = Math.sqrt(1 - y * y) * (k % 5 ? 0.97 : 0.82), a = w + 0.35 * Math.sin(k * 1.7 + i); return v3(Math.cos(a) * r, y, Math.sin(a) * r); }), 0.05, b.n(26, 8), 7), i % 2 ? KUPFER : GOLD); }
      },
    },
    kuckuck: {
      f: ['#4ad87a', '#0f6a5a', '#ffd06a', '#ff5a5a'], v: 5, bau: (b) => {
        b.neig = 0.1; b.kipp = 0.16; b.tempo = 0.2;
        const hz: Anstrich = { s: 'holz', c: '#e89a5a', c2: '#8a3a2a' }, hd: Anstrich = { s: 'holz', c: '#a85a3a', c2: '#4a1a2a' };
        b.teil(F.platte([[-0.56, -0.52], [0.56, -0.52], [0.56, 0.32], [0, 0.95], [-0.56, 0.32]], 0.72), hz); b.teil(F.box(1.3, 0.12, 0.92).translate(0, -0.62, 0), hd);
        for (const s of [1, -1]) { b.teil(F.box(1.12, 0.11, 1.05).rotateZ(-s * 0.843).translate(s * 0.4, 0.55, 0), { s: 'boden' }); b.teil(F.box(0.13, 0.86, 0.13).translate(s * 0.55, -0.52, 0.34), hd); b.teil(F.box(0.13, 0.86, 0.13).translate(s * 0.55, -0.52, -0.34), hd); }
        for (const s of [1, -1]) {
          const m = lage(0, 0, 0, 0, s > 0 ? 0 : Math.PI), g = (q: G): G => q.applyMatrix4(m);
          b.teil(g(F.reif(0.35, 0.05, b.n(28, 12)).rotateX(Math.PI / 2).translate(0, -0.08, 0.37)), hd); ziffer(b, m.clone().multiply(lage(0, -0.08, 0.35)), 0.34, { blatt: '#fff2d8', strich: '#7a2a2a', zeiger: '#7a2a2a' }, 0.4);
          // Vogel, der aus seinem Türchen schaut
          const um: Um = { art: 'schweb', t: 1.6, amp: 0.13, ax: v3(0, 0, s), ph: s }; b.teil(g(F.platte([[-0.15, 0.3], [0.15, 0.3], [0.15, 0.5], [0, 0.66], [-0.15, 0.5]], 0.03).translate(0, 0.03, 0.365)), { s: 'licht', c: '#d8902a', c2: '#c8500a' });
          b.teil(g(F.kugel(0.13, b.n(3, 2)).scale(0.85, 0.95, 1.2).translate(0, 0.49, 0.5)), { s: 'glanz', c: '#3ab8ff', c2: '#1a4ac0', um }); b.teil(g(F.kugel(0.095, b.n(3, 2)).translate(0, 0.62, 0.58)), { s: 'glanz', c: '#5ad0ff', c2: '#1a4ac0', um }); b.teil(g(F.kegel(0.045, 0.13, 6).rotateX(1.57).translate(0, 0.61, 0.66)), { s: 'glanz', c: '#ffb02a', um }); for (const x of [1, -1]) b.teil(g(F.kugel(0.022, 1).translate(x * 0.06, 0.65, 0.645)), { s: 'glanz', c: '#1a1030', um });
          for (let i = 0; i < 5; i++) b.teil(g(F.blatt(0.3, 0.2, b.n(3, 2)).scale(0.32, 0.36, 0.32).rotateZ((i - 2) * 0.62).translate(0, 0.94, 0.52)), { s: 'laub', c: i % 2 ? '#a8f06a' : '#5ad86a', c2: '#1a7a4a' }); b.teil(g(F.kugel(0.075, 2).translate(0, 0.97, 0.58)), { s: 'glanz', c: '#ff4a5a', c2: '#a01a4a' });
        }
        const pe: Um = { art: 'wiege', t: 2, amp: 0.32, ax: v3(0, 0, 1), piv: v3(0, -0.5, 0) }; b.teil(F.zyl(0.022, 0.022, 0.75, 6).translate(0, -1.3, 0), { ...GOLD, um: pe }); b.teil(F.zyl(0.18, 0.18, 0.06, b.n(24, 12)).rotateX(1.57).translate(0, -1.32, -0.03), { ...GOLD, um: pe });
        for (const s of [1, -1]) { const um: Um = { art: 'schweb', t: 0.7, amp: 0.08, ph: s * 1.6 }; b.teil(F.zyl(0.014, 0.014, 0.5, 5).translate(s * 0.4, -1.02, 0), { ...SILBER, um }); for (let k = 0; k < 3; k++) b.teil(F.kegel(0.12 - k * 0.025, 0.17, 7).rotateX(Math.PI).translate(s * 0.4, -0.98 - k * 0.09, 0), { s: 'holz', c: '#c87a4a', c2: '#5a2a2a', um }); }
        b.teil(F.zyl(0.08, 0.1, 0.3, 8).translate(0.38, 0.72, -0.2), { s: 'glanz', c: '#ff7a5a', c2: '#a02a4a' }); for (let k = 0; k < 3; k++) b.teil(F.kugel(0.07 + k * 0.03, 2).translate(0.4 + k * 0.05, 1.1 + k * 0.14, -0.2), { s: 'matt', c: '#ffffff', c2: '#ffd0e8', um: { art: 'schweb', t: 1.2, ph: k, amp: 0.04 } });
      },
    },
    rieselzeit: {
      f: ['#ffc83a', '#3ab8ff', '#4a2ad0', '#e8fbff'], v: 6, bau: (b) => {
        b.neig = 0.32; b.kipp = 0.14; b.tempo = 0.3; const n = b.n(40, 16);
        b.teil(F.dreh([[0.5, -0.98], [0.66, -0.86], [0.74, -0.62], [0.68, -0.4], [0.46, -0.2], [0.2, -0.08], [0.09, 0], [0.2, 0.08], [0.46, 0.2], [0.68, 0.4], [0.74, 0.62], [0.66, 0.86], [0.5, 0.98]], n), { s: 'boden' });
        for (const s of [1, -1]) { b.teil(F.dreh([[0, 0], [0.86, 0], [0.92, 0.05], [0.88, 0.1], [0.7, 0.13], [0.62, 0.2], [0, 0.22]], n).rotateX(s > 0 ? 0 : Math.PI).translate(0, s * 0.96, 0), GOLD); b.teil(F.reif(0.8, 0.045, n).translate(0, s * 0.94, 0), { s: 'glanz', c: '#ff5a8a', c2: '#8a1a7a' }); b.teil(F.kugel(0.13, 2).translate(0, s * 1.22, 0), { s: 'kristall', c: '#ffd0f0', c2: '#ff3a9a' }); }
        for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; b.teil(schlauch([-0.96, -0.5, 0, 0.5, 0.96].map((y) => v3(Math.cos(a) * 0.82, y, Math.sin(a) * 0.82)), (t) => 0.045 + 0.03 * Math.abs(Math.sin(t * 9.42)), b.n(24, 9), b.n(8, 5)), GOLD); }
        b.teil(F.reif(0.13, 0.05, b.n(20, 10)), GOLD);
        b.mond(F.kugel(1, b.n(5, 2)), { s: 'glanz', c: '#ffd86a', c2: '#ff7a3a' }, { r: 1.45, size: 0.13, t: 0.6, neig: 0.5 }); b.mond(F.kugel(1, b.n(5, 2)), { s: 'glanz', c: '#e8f4ff', c2: '#7a8aff' }, { r: 1.45, size: 0.1, t: 0.6, ph: 3.14, neig: 0.5 });
        b.funken({ n: 30, c: '#ffd86a', c2: '#fff0c0', art: 'fall', size: 1, r: 1.15 });
      },
    },
    schattenuhr: {
      f: ['#2a5ae0', '#1a2a9a', '#ffd45a', '#ff8a4a'], v: 7, bau: (b) => {
        b.neig = 0.2; b.kipp = 0.72; b.tempo = 0.14; const n = b.n(64, 24);
        b.teil(F.dreh([[0, -0.4], [0.35, -0.36], [0.8, -0.2], [1.12, -0.02], [1.14, 0.06]], n), { s: 'glanz', c: '#4a6af0', c2: '#2a1a8a' }); b.teil(F.dreh([[1.0, 0.06], [0, 0.06]], n), { s: 'boden' }); b.teil(band(1.09, 0.08, 0.09, n).translate(0, 0.04, 0), GOLD);
        // Zeiger als Segel, sein Schatten wandert
        const seg: [number, number][] = [[-0.62, 0], [0.5, 0], [0.5, 0.12], [-0.5, 1.12], [-0.62, 1.12]]; b.teil(F.platte(seg, 0.08, [[-0.46, 0.12], [0.22, 0.14], [-0.46, 0.8]]).translate(0, 0.06, 0), GOLD); b.teil(F.kugel(0.13, b.n(4, 2)).translate(-0.56, 1.26, 0), { s: 'licht', c: '#e8a83a', c2: '#d0600a' });
        b.teil(F.platte([[-0.05, 0], [0.05, 0], [0.12, 0.82], [0, 0.95], [-0.12, 0.82]], 0.012).rotateX(1.57).translate(0, 0.075, 0), { s: 'glanz', c: '#140a50', c2: '#2a1a7a', um: { art: 'dreh', t: 0.25 } });
        for (let i = 0; i < 12; i++) { const a = i * 0.5236, x = Math.cos(a) * 1.09, z = Math.sin(a) * 1.09, h = i % 3 ? 0.14 : 0.28; b.teil(F.gem(i % 3 ? 4 : 6, h, i % 3 ? 0.055 : 0.09).translate(x, 0.12, z), { s: 'kristall', c: i % 3 ? '#a8f4ff' : '#ffb0e0', c2: i % 3 ? '#2a7aff' : '#ff2a8a' }); }
        const so: Um = { art: 'dreh', t: 0.25, ph: 3.14 }; b.teil(F.kugel(0.17, b.n(5, 2)).translate(0, 0.42, 1.42), { s: 'licht', c: '#e8a83a', c2: '#d0600a', um: so }); b.teil(F.stern(10, 0.68, 0.04).scale(0.3, 0.3, 1).translate(0, 0.42, 1.42), { s: 'licht', c: '#d87a1a', c2: '#c0400a', um: so });
        b.funken({ n: 20, c: '#ffe08a', c2: '#ffb04a', art: 'glueh', size: 1.4, r: 1.2 });
      },
    },
    zahnwal: {
      f: ['#4ac0ff', '#2a5ae0', '#ff9a5a', '#ffe8c0'], v: 8, bau: (b) => {
        b.neig = 0.12; b.kipp = 0.2; b.tempo = 0.22;
        b.teil(schlauch([v3(1.12, -0.12, 0), v3(0.75, -0.06, 0), v3(0.2, 0, 0), v3(-0.45, 0.0, 0), v3(-0.95, 0.22, 0), v3(-1.2, 0.6, 0)], (t) => 0.05 * Math.min(1, t * 40) + 0.66 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, Math.pow(t, 0.55) * 1.0))), 0.72), b.n(52, 20), b.n(30, 12), 1), { s: 'boden' });
        for (const s of [1, -1]) {
          b.teil(F.blatt(0.34, 0.2, b.n(6, 3)).scale(0.78, 0.8, 0.78).rotateZ(s > 0 ? 0 : 1.35).rotateX(s * 0.45).translate(-1.17, 0.5, s * 0.02), KUPFER); b.teil(F.blatt(0.32, -0.25, b.n(6, 3)).scale(0.8, 0.8, 0.8).rotateX(s * 2.0).rotateY(s * -0.5).translate(0.3, -0.3, s * 0.58), KUPFER);
          const o = v3(-0.2, 0.12, s * 0.68), um: Um = { art: 'dreh', t: s * 0.8, ax: v3(0, 0, 1), piv: o }; b.teil(F.zahnrad(b.n(12, 9), 0.3, 0.42).scale(0.36, 0.36, 0.36).translate(o.x, o.y, o.z), { ...GOLD, um }); b.teil(F.box(0.36, 0.07, 0.07).translate(o.x, o.y - 0.035, o.z), { ...GOLD, um }); b.teil(F.box(0.07, 0.36, 0.07).translate(o.x, o.y - 0.18, o.z), { ...GOLD, um });
          const p2 = v3(0.3, 0.32, s * 0.68), u2: Um = { ...um, t: -s * 1.2, piv: p2 }; b.teil(F.zahnrad(b.n(9, 7), 0.4, 0.4).scale(0.22, 0.22, 0.22).translate(p2.x, p2.y, p2.z), { ...KUPFER, um: u2 });
          b.teil(F.reif(0.115, 0.035, b.n(16, 9)).rotateX(1.57).translate(0.72, 0.12, s * 0.66), GOLD); b.teil(F.kugel(0.1, b.n(3, 2)).scale(1, 1, 0.6).translate(0.72, 0.12, s * 0.66), { s: 'glanz', c: '#fffbe8', c2: '#ffe08a', glow: 0.4 }); b.teil(F.kugel(0.055, 2).translate(0.75, 0.11, s * 0.715), { s: 'glanz', c: '#1a1040', c2: '#3a2a8a' });
        }
        b.teil(b.auf(schluessel(b), v3(0, 1, 0)).scale(1, 1, 1).translate(-0.28, -0.42, 0), { ...GOLD, um: { art: 'dreh', t: 0.8, piv: v3(-0.28, 0, 0) } });
        // Fontäne
        for (let i = 0; i < 5; i++) { const a = i * 1.257; b.teil(schlauch([v3(0.42, 0.6, 0), v3(0.42 + Math.cos(a) * 0.08, 1.0, Math.sin(a) * 0.08), v3(0.42 + Math.cos(a) * 0.28, 1.12, Math.sin(a) * 0.28), v3(0.42 + Math.cos(a) * 0.42, 0.88, Math.sin(a) * 0.42)], (t) => 0.05 * (1 - t * 0.6), b.n(14, 6), b.n(7, 5)), { s: 'wasser', c: '#c8fbff', c2: '#3ab0ff' }); b.teil(F.kugel(0.05, 2).translate(0.42 + Math.cos(a) * 0.46, 0.76, Math.sin(a) * 0.46), { s: 'glanz', c: '#e8ffff', c2: '#5ac0ff', um: { art: 'schweb', t: 2.4, ph: i, amp: 0.06 } }); }
        b.funken({ n: 20, c: '#a8f0ff', c2: '#ffffff', art: 'steig', size: 1, r: 1.25 });
      },
    },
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
    himmelsuhr: {
      f: ['#fff0a0', '#ff9a2a', '#ffd866', '#7ad8ff'], v: 9, bau: (b) => {
        b.neig = 0.3; b.kipp = 0.2; b.tempo = 0.12;
        // Sonne im Innersten
        b.teil(F.kugel(0.38, b.n(8, 3)), { s: 'licht', c: '#e8a030', c2: '#d8500a' }); for (let i = 0; i < 14; i++) { const d = v3(0, 0, 0).setFromSphericalCoords(1, Math.acos(1 - (2 * (i + 0.5)) / 14), i * 2.4); b.teil(F.stelle(F.kegel(0.075, i % 2 ? 0.3 : 0.2, 5), d.clone().multiplyScalar(0.33), d), { s: 'licht', c: '#e08a1a', c2: '#d0400a', um: { art: 'puls', t: 2.2, ph: i, amp: 0.08 } }); }
        // vier Reifen ineinander, jeder dreht um seine eigene Achse und trägt einen Planeten
        const R: [number, number, Anstrich, THREE.Vector3, number, string, string, number][] = [[0.66, 0.075, KUPFER, v3(1, 0, 0.3), 0.75, '#5affc8', '#0a8a9a', 0.12], [0.92, 0.085, { s: 'glanz', c: '#18c0b0', c2: '#0a4a8a' }, v3(0.2, 0.3, 1), -0.55, '#ff7ab8', '#a01a9a', 0.15], [1.2, 0.1, GOLD, v3(1, 0.4, 0), 0.4, '#5ab0ff', '#2a2ad0', 0.18], [1.5, 0.115, { s: 'glanz', c: '#4a4af0', c2: '#1a0a6a' }, v3(0, 0.2, 1), -0.25, '#ffc05a', '#e0402a', 0.16]];
        R.forEach(([r, h, a, ax, t, c, c2, s], i) => {
          const um: Um = { art: 'dreh', t, ax, ph: i * 1.1 }, w = i * 2.1; b.teil(band(r, 0.026, h, b.n(72, 26)), { ...a, um }); const pt = v3(Math.cos(w) * r, 0, Math.sin(w) * r); b.teil(F.kugel(s, b.n(6, 2)).translate(pt.x, pt.y, pt.z), { s: 'glanz', c, c2, um }); if (i === 2) b.teil(F.reif(s * 1.6, 0.02, b.n(26, 12)).rotateX(0.5).translate(pt.x, pt.y, pt.z), { ...SILBER, um });
          const m = 8 + i * 4; for (let k = 0; k < m; k++) { const q = w + ((k + 1) / (m + 1)) * 6.283; b.teil(F.kugel(k % 4 ? 0.026 : 0.045, 1).translate(Math.cos(q) * (r + 0.02), 0, Math.sin(q) * (r + 0.02)), k % 4 ? { ...GOLD, um } : { s: 'licht', c: '#3ab8d8', c2: '#1a60d0', um }); }
        });
        b.funken({ n: 34, c: '#fff0b0', c2: '#8ad8ff', art: 'glueh', size: 1.6, r: 1.35 });
      },
    },
    herzwerk: {
      f: ['#ff3a6a', '#a00a4a', '#ffd45a', '#8a1a6a'], v: 10, bau: (b) => {
        b.neig = 0.12; b.kipp = 0.08; b.tempo = 0.3; b.luft = ['#ff5a8a', 0.9];
        // Herz in zwei Hälften, dazwischen läuft das Werk. Oberfläche: äußerste Nullstelle der Herzkurve je Richtung
        const rad = (d: THREE.Vector3): number => { const f = (s: number): number => { const x = d.x * s, y = d.y * s, z = d.z * s, q = x * x + 1.9 * z * z + y * y - 1; return q * q * q - x * x * y * y * y - 0.11 * z * z * y * y * y; }; let s = 1.6; while (s > 0.4 && f(s) > 0) s -= 0.02; let u = s, o = s + 0.02; for (let i = 0; i < 12; i++) { const m = (u + o) / 2; if (f(m) > 0) o = m; else u = m; } return u * 0.95; };
        const g = F.knolle(b.n(26, 9), rad), p = g.attributes.position!, nn = g.attributes.normal!, S = 0.25, um: Um = { art: 'puls', t: 3.2, amp: 0.02 };
        for (const s of [1, -1]) { const q = new THREE.BufferGeometry(), a: number[] = [], m: number[] = []; for (let i = 0; i < p.count; i += 3) if ((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) * s > 0) for (let k = i; k < i + 3; k++) { a.push(Math.max(0, p.getX(k) * s) * s + s * S, p.getY(k), p.getZ(k)); m.push(nn.getX(k), nn.getY(k), nn.getZ(k)); } q.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(m, 3)); b.teil(q, { s: 'boden', um }); }
        const um0 = kreis(1, b.n(48, 20)).map(([x, y]): [number, number] => { const r = rad(v3(0, y, x)); return [x * r, y * r]; });
        for (const s of [1, -1]) { b.teil(F.platte(um0, 0.05).rotateY(Math.PI / 2).translate(s * (S - 0.02), 0, 0), { ...GOLD, um }); b.teil(F.platte(um0.map(([x, y]) => [x * 1.05, y * 1.05 - 0.01]), 0.03).rotateY(Math.PI / 2).translate(s * (S + 0.02), 0, 0), { ...GOLD, um }); }
        for (const [z, y, zz, r, t, a] of [[13, 0.2, 0.36, 0.42, 1, GOLD], [12, -0.05, -0.42, 0.42, -1, SILBER], [10, -0.42, 0.24, 0.32, -1.3, KUPFER], [8, 0.55, -0.42, 0.25, 1.6, KUPFER], [8, -0.68, -0.1, 0.24, 1.6, GOLD]] as const) b.teil(F.zahnrad(z, 0.2 / r, 0.3).rotateY(Math.PI / 2).scale(r, r, r).translate(0, y, zz), { ...a, um: { art: 'dreh', t, ax: v3(1, 0, 0), piv: v3(0, y, zz) } });
        b.teil(F.reif(1, 0.05, b.n(40, 16)).rotateZ(Math.PI / 2).scale(1, 0.86, 0.72).translate(0, 0.02, 0), { s: 'licht', c: '#e8a02a', c2: '#d8500a' }); b.teil(F.zyl(0.09, 0.09, 0.4, 10).rotateZ(1.57).translate(0.17, 0.12, 0.1), { s: 'licht', c: '#e8b84a', c2: '#d8700a' });
        // Rohre und Schaugläser auf beiden Seiten
        const rohr = (pt: [number, number, number][], r: number, a: Anstrich): void => { const v = pt.map((q) => v3(...q)); b.teil(F.rohr(v, r, b.n(22, 8), b.n(10, 6)), { ...a, um }); const e = v[v.length - 1]!, d = e.clone().sub(v[v.length - 2]!); b.teil(F.stelle(F.zyl(r * 1.35, r * 1.35, 0.09, b.n(14, 7)), e, d), { ...GOLD, um }); b.teil(F.stelle(F.zyl(r, r, 0.03, b.n(12, 6)).translate(0, 0.08, 0), e, d), { s: 'licht', c: '#e05a9a', c2: '#c01a6a', um }); };
        rohr([[0.42, 0.75, 0], [0.4, 1.15, 0], [0.55, 1.4, 0.05], [0.85, 1.42, 0.08]], 0.12, GOLD); rohr([[-0.4, 0.8, 0.05], [-0.42, 1.15, 0.02], [-0.3, 1.42, 0]], 0.13, KUPFER); rohr([[-0.72, 0.68, 0], [-0.9, 0.95, 0], [-1.12, 1.05, 0]], 0.09, SILBER); rohr([[0.75, 0.62, 0.1], [0.98, 0.8, 0.12], [1.2, 0.72, 0.12]], 0.075, SILBER);
        for (const s of [1, -1]) for (const z of [1, -1]) { const d = v3(s * 0.55, 0.28, z * 0.8).normalize(), o = d.clone().multiplyScalar(rad(d)).add(v3(s * S, 0, 0)), st = (q: G): G => F.stelle(q, o, v3(s * 0.25, 0.12, z)); b.teil(st(F.reif(0.2, 0.05, b.n(24, 12)).translate(0, 0.02, 0)), { ...GOLD, um }); b.teil(st(F.kugel(0.17, b.n(4, 2)).scale(1, 0.4, 1)), { s: 'licht', c: '#e8902a', c2: '#d01a5a', um }); }
        b.ring({ c: '#ffd86a', c2: '#ff4a8a', art: 'bogen', r0: 1.5, r1: 1.72, neig: 0.45, alpha: 0.85 }); b.funken({ n: 46, c: '#ff8ab0', c2: '#ffe08a', art: 'kreis', size: 1.3, r: 1.4 });
      },
    },
    dreizehn: {
      f: ['#e0bc98', '#b07ae0', '#9a4aff', '#3a1a9a'], v: 11, bau: (b) => {
        b.neig = 0.22; b.kipp = 0.98; b.tempo = -0.3; b.ring({ c: '#c88aff', c2: '#5a2ad8', art: 'staub', r0: 1.5, r1: 1.86, neig: 0, alpha: 0.5 });
        // Zifferblatt, das sich als Wendel in die Tiefe dreht
        const T = 3.6, rA = (u: number): number => 1.5 * Math.pow(0.42, u * T), ty = (u: number): number => 0.35 - 1.15 * (1 - Math.pow(0.42, u * T)), kante = (k: number, h: number) => (u: number, w: number): [number, number, number] => { const a = u * T * 6.283, r = rA(u) * (k + 0.022 * Math.cos(w * 6.283)), y = ty(u) + h + rA(u) * 0.03 * Math.sin(w * 6.283); return [Math.cos(a) * r, y, Math.sin(a) * r]; };
        const N = b.n(200, 72); for (const [o, h] of [[1, -0.03], [-1, 0]] as const) b.teil(flaeche(N, 2, (u, w) => { const a = u * T * 6.283, r = rA(u) * (o > 0 ? 0.52 + 0.48 * w : 1 - 0.48 * w); return [Math.cos(a) * r, ty(u) + h, Math.sin(a) * r]; }), { s: 'boden' });
        b.teil(flaeche(N, 5, kante(1, 0), false, true), GOLD); b.teil(flaeche(N, 5, kante(0.52, 0), false, true), GOLD);
        // Stundenstriche, nach der zwölften leuchtet eine weiter
        for (let i = 0; i < 40; i++) { const u = (i + 0.5) / (12 * T); if (u > 1) break; const a = u * T * 6.283, r = rA(u), x = i % 13 === 12, g = F.box(r * (x ? 0.13 : i % 3 ? 0.05 : 0.09), r * 0.05, r * (i % 3 && !x ? 0.17 : 0.28)).rotateY(Math.PI / 2 - a).translate(Math.cos(a) * r * 0.79, ty(u), Math.sin(a) * r * 0.79); b.teil(g, x ? { s: 'licht', c: '#d03ac0', c2: '#8a1ae0' } : { s: 'glanz', c: '#3a1a8a', c2: '#7a3ae0' }); }
        // Licht in der Tiefe
        b.teil(F.kugel(0.17, b.n(5, 2)).translate(0, -0.72, 0), { s: 'licht', c: '#c08aff', c2: '#7a1ae0', um: { art: 'puls', t: 2, amp: 0.15, piv: v3(0, -0.72, 0) } });
        const ze = (l: number, br: number, y: number, t: number, ph: number): void => { const um: Um = { art: 'dreh', t, ph }; b.teil(F.platte([[-br, -0.16], [br, -0.16], [br * 0.6, l * 0.72], [br * 2.2, l * 0.74], [0, l], [-br * 2.2, l * 0.74], [-br * 0.6, l * 0.72]], 0.035).rotateX(Math.PI / 2).translate(0, y, 0), { ...GOLD, um }); }; ze(1.3, 0.035, 0.52, -0.9, 0.4); ze(0.85, 0.05, 0.44, -0.12, 2.4); b.teil(F.kugel(0.09, 2).translate(0, 0.49, 0), GOLD); b.teil(F.zyl(0.018, 0.018, 1.1, 6).translate(0, -0.62, 0), GOLD);
        // abgesprungene Splitter am Rand
        for (let i = 0; i < 13; i++) { const a = -0.25 - i * 0.2, r = 1.42 + 0.14 * Math.sin(i * 5), s = 0.2 * (1 - i * 0.055); b.teil(F.platte([[-s, -s * 0.6], [s * 0.7, -s * 0.8], [s, s * 0.3], [-s * 0.3, s * 0.8]], 0.05).rotateX(Math.PI / 2 + 0.4 * Math.sin(i * 3)).rotateY(i).translate(Math.cos(a) * r * 0.9, 0.42 + i * 0.035, Math.sin(a) * r * 0.9), { ...(i % 3 ? { s: 'glanz', c: '#fff4dc', c2: '#e8b8ff' } : GOLD), um: { art: 'schweb', t: 1.2, ph: i * 0.7, amp: 0.05 } }); }
        b.funken({ n: 44, c: '#d8a8ff', c2: '#ffe08a', art: 'kreis', size: 1.3, r: 1.3 });
      },
    },
  },
});
