import * as THREE from 'three';
import { type Anstrich, type Bau, doppelt, F, familie, type G, type Um, v3, vnoise } from './kit';

/** Fläche aus zwei Laufzahlen 0..1; zu = schließt sich in dieser Richtung */
const flaeche = (nu: number, nv: number, f: (u: number, v: number) => [number, number, number], zuU = false, zuV = false): G => {
  const pos: number[] = [], idx: number[] = [], a = zuU ? nu : nu + 1, c = zuV ? nv : nv + 1; for (let i = 0; i < a; i++) for (let j = 0; j < c; j++) pos.push(...f(i / nu, j / nv));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const o = i * c + j, p = ((i + 1) % a) * c + j, k = (j + 1) % c - j; idx.push(o, o + k, p, o + k, p + k, p); } return F.netz(pos, idx);
};
/** Schlauch mit wechselndem Radius; oben = feste Richtung für den Querschnitt, damit nichts verdrillt */
const schlauch = (p: THREE.Vector3[], r: (t: number) => number, n: number, k: number, hoch = 1): G => {
  const c = new THREE.CatmullRomCurve3(p), fr = c.computeFrenetFrames(n, false); return flaeche(n, k, (u, w) => { const i = Math.round(u * n), o = c.getPointAt(u), a = w * Math.PI * 2, q = Math.max(0.001, r(u)); return o.addScaledVector(fr.normals[i]!, Math.cos(a) * q).addScaledVector(fr.binormals[i]!, Math.sin(a) * q * hoch).toArray() as [number, number, number]; }, false, true);
};
const UP = v3(0, 1, 0);
/** Ort und Richtung als Matrix: +y zeigt entlang n */
const steht = (o: THREE.Vector3, n: THREE.Vector3 = UP, dreh = 0): THREE.Matrix4 => new THREE.Matrix4().compose(o, new THREE.Quaternion().setFromUnitVectors(UP, n.clone().normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(UP, dreh)), v3(1, 1, 1));
/** boden2 malt Fensterreihen; die Hochachse des Hauses steckt in c2 */
const fenster = (c: string, m?: THREE.Matrix4): Anstrich => { const d = m ? v3(0, 1, 0).transformDirection(m) : UP; return { s: 'boden2', c, c2: '#' + [d.x, d.y, d.z].map((x) => Math.round((x * 0.5 + 0.5) * 255).toString(16).padStart(2, '0')).join('') }; };
/** Hochhaus mit Absätzen und Spitze */
const hochhaus = (b: Bau, m: THREE.Matrix4, w: number, h: number, c: string, art = 0, spitze = '#ff5a8a', um?: Um): void => {
  const an = (g: G, a: Anstrich): void => { b.teil(g.applyMatrix4(m), um ? { ...a, um } : a); }, f = fenster(c, m);
  if (art === 1) { an(F.box(w, h * 0.62, w), f); an(F.box(w * 0.72, h * 0.26, w * 0.72).translate(0, h * 0.62, 0), f); an(F.box(w * 0.42, h * 0.12, w * 0.42).translate(0, h * 0.88, 0), f); }
  else if (art === 2) { an(F.box(w, h * 0.8, w), f); an(new THREE.ConeGeometry(w * 0.72, h * 0.24, 4).rotateY(Math.PI / 4).translate(0, h * 0.92, 0), { s: 'glanz', c: spitze, c2: '#5a1a9a' }); }
  else { an(F.box(w, h, w), f); an(F.box(w * 1.1, 0.02, w * 1.1).translate(0, h, 0), { s: 'glanz', c: spitze, c2: spitze }); }
  if (h > 0.4) { an(F.zyl(0.012, 0.004, h * 0.22, 5).translate(0, h, 0), { s: 'metall', c: '#dfe8ff', c2: '#7a8ad0' }); an(F.kugel(0.022, 1).translate(0, h * 1.22, 0), { s: 'licht', c: '#e0304a', c2: '#c01040' }); }
};
/** Giebelhaus mit Licht im Fenster, Kamin und spitzem Dach */
const giebel = (b: Bau, m: THREE.Matrix4, c: string, dach: string, w = 0.15, h = 0.15, t = 0.16): void => {
  const an = (g: G, a: Anstrich): void => { b.teil(g.applyMatrix4(m), a); };
  an(F.platte([[-w / 2, 0], [w / 2, 0], [w / 2, h], [0, h + w * 0.55], [-w / 2, h]], t), { s: 'glanz', c, c2: '#6a4ab0' }); for (const s of [1, -1]) an(F.box(w * 0.86, 0.025, t * 1.18).rotateZ(-s * 0.83).translate(s * w * 0.29, h + w * 0.24, 0), { s: 'matt', c: dach, c2: '#7a1a5a' });
  for (const s of [1, -1]) { an(F.box(w * 0.24, h * 0.42, 0.012).translate(w * 0.22, h * 0.42, s * t * 0.5), { s: 'licht', c: '#e0a030', c2: '#d8700a' }); an(F.box(w * 0.24, h * 0.42, 0.012).translate(-w * 0.22, h * 0.42, s * t * 0.5), { s: 'licht', c: '#e0a030', c2: '#d8700a' }); }
};
const GOLD: Anstrich = { s: 'glanz', c: '#ffc84a', c2: '#ff7a2a' }, WARM: Anstrich = { s: 'licht', c: '#e0a030', c2: '#d8600a' };

/** Städte: Straßenlicht, Pflaster und Wasser als Boden, beleuchtete Fassaden als zweiter Stoff */
export default familie({
  hoehe: `if(v>2.5&&v<3.5) return .03*smoothstep(.0,.14,vor(p*8.).y); return 0.;`,
  boden: `vec3 o=n*vRot; if(v<1.5){ vec3 w=vor(p*3.1); float k=1.-smoothstep(.02,.10,w.y); base=mix(uB,uA,w.z*.8+.2*n3(p*8.)); float l=step(.86,h31(floor(p*20.)))*(1.-k); em=uC*vec3(1.,.8,.5)*k*(.95+.25*sin(uT*2.+w.z*40.))+mix(uD,uC,step(.4,w.z))*l*.7; base*=1.-k; gl=.6; }
    else if(v<2.5){ if(o.y>.75){ vec3 w=vor(p*7.); base=mix(uB,uA,w.z)*(.45+.55*smoothstep(.0,.12,w.y)); em=vec3(1.,.6,.2)*.30*exp(-5.*length(p.xz)); gl=.35; } else { base=vC*(.86+.2*n3(p*7.)); vec2 g=vec2(dot(p.xz,abs(o.x)>abs(o.z)?vec2(0.,1.):vec2(1.,0.))*11.,p.y*20.); g.x+=.5*mod(floor(g.y),2.); vec2 f=abs(fract(g)-.5); float k=smoothstep(.60,.63,n3(p*2.9+3.)); vec3 zi=mix(uD,uC,h21(floor(g)))*(1.-.35*step(.42,max(f.x*1.02,f.y*1.05))); base=mix(base,zi,k); gl=.08; } }
    else if(v<3.5){ vec3 w=vor(p*8.); base=mix(uB,uA,w.z); float R=length(p.xz); base=mix(base,uC,step(abs(R-.52),.045)*.8); base*=.5+.5*smoothstep(.0,.1,w.y); base=mix(mix(uD*.45,uD,n3(p*6.)),base,smoothstep(-.12,-.06,p.y)); gl=.3; }
    else if(v<4.5){ float s=step(0.,p.x),h=n3(p*5.); vec3 g=mix(uB,uA,smoothstep(.3,.7,h)),k=mix(uD,uC,smoothstep(.3,.7,h)); base=mix(k,g,s); float a=atan(p.z,abs(p.x)-1.02),ka=p.y+.12+.05*sin(a*9.)+.03*sin(a*17.); vec3 er=mix(vec3(.36,.16,.62),vec3(.92,.46,.34),s); er*=.7+.5*smoothstep(.3,.7,fract(p.y*7.+h*.7))*(.6+.6*h); base=mix(er,base*(.8+.4*smoothstep(.0,.05,ka)),smoothstep(-.012,.012,ka)); gl=.12; }
    else if(v<5.5){ float R=length(p.xz); if(R<.80){ float w=n3(vec3(p.xz*6.,uT*.4)),s=sin(R*42.-uT*1.2+w*5.); base=mix(uB,uA,w+.25*s); base+=.35*smoothstep(.75,1.,s); em=uC*.45*smoothstep(.62,.8,R)*(.6+.4*s); gl=1.; } else { vec2 a=vec2(atan(p.z,p.x)*9.55,p.y*11.); a.x+=.5*mod(floor(a.y),2.); vec2 g=abs(fract(a)-.5); base=mix(uD*.62,uD,h21(floor(a)))*(.6+.4*smoothstep(.5,.42,max(g.x,g.y))); gl=.2; } }
    else if(v<6.5){ float a=atan(p.z,p.x)*.159155+.5,y=(p.y+.95)/.36-a,h=fract(y); float k=floor(a*15.),x=(fract(a*15.)-.5)*1.5; float bo=step(abs(x),.36)*step(.14,h)*(1.-step(.5,h))+step(length(vec2(x,(h-.5)*1.1)),.36)*step(.5,h); bo=min(bo,1.)*(1.-step(.6,abs(o.y))); vec2 zi=vec2(a*90.,h*7.); zi.x+=.5*mod(floor(zi.y),2.); base=mix(uB,uA,.45+.35*h21(floor(zi))+.3*p.y); base=mix(base,uC,step(.9,h)*(1.-step(.6,abs(o.y)))); float li=step(.35,h21(vec2(k,floor(y))+3.)); base=mix(base,uD*.35,bo); em=vec3(1.,.62,.14)*bo*li*1.05; gl=.25; }
    else if(v<7.5){ vec3 g=abs(fract(p*4.+.5)-.5),m=step(abs(o),vec3(.5)); vec3 s3=g+(1.-m); float s=min(s3.x,min(s3.y,s3.z)),k=1.-smoothstep(.02,.06,s); base=mix(uB,uA,.3+.5*n3(p*7.)); vec3 la=mix(uC,uD,step(0.,o.x+o.y*.6-o.z*.4)); em=la*k*.95; gl=.8; }
    else if(v<8.5){ vec2 c=p.xy-vec2(-.2,.16); float R=length(c),a=atan(c.y,c.x),l=log(max(R,.02))*3.2; float s=fract((a-l*1.6)*.95493); base=mix(uB,uA,smoothstep(.1,.35,s)*(1.-smoothstep(.65,.9,s))); base=mix(base,uC,smoothstep(.05,.0,abs(s-.5))*.7); vec2 f=vec2(a*11.,abs(p.z)*15.),g=fract(f)-.5; float an=step(.5,h21(floor(f)))*step(max(abs(g.x),abs(g.y)),.26)*smoothstep(.10,.16,abs(p.z)); base=mix(base,uD*.4,an*.8); em=vec3(1.,.66,.2)*an; gl=.7; }
    else if(v<9.5){ float R=length(p.xz),w=n3(vec3(p.xz*5.,uT*.3)),s=sin(R*36.-uT*1.5+w*4.); float ob=step(0.,o.y); base=mix(mix(uB,uD,.3),uA,ob)*(.6+.55*w); base+=.3*smoothstep(.8,1.,s); em=mix(uD,uC,ob)*(.12+.5*smoothstep(1.0,1.25,R)); gl=1.; }
    else if(v<10.5){ float R=length(p.xz),t=clamp(R*.55+p.y*.45+.05,0.,1.),a=atan(p.z,p.x)*12.; base=mix(uB,uA,smoothstep(.15,.95,t)); float ad=smoothstep(.12,.0,abs(fract(a*.5)-.5))*smoothstep(1.,.3,t); base=mix(base,uC,ad*.45); em=uB*.12+uD*pow(1.-nv,2.)*.45+uC*(1.-smoothstep(.1,.75,R))*.6*(.85+.15*sin(uT*1.6)); gl=.7; }
    else { float a=atan(p.z,p.x)*2.22817,y=(p.y+.44)*2.55; vec2 f=fract(vec2(a,y)),g=abs(f-.5); float d=step(.5,h21(floor(vec2(a,y)))),di=abs(mix(f.x-f.y,f.x+f.y-1.,d)); float bk=max(1.-smoothstep(.07,.09,di),1.-smoothstep(.07,.09,.5-max(g.x,g.y))); base=mix(mix(uC,uA,smoothstep(-.5,.25,p.y)),uB,bk)*(.88+.18*n3(p*9.)); gl=.1; }`,
  // Fassade: Fensterreihen entlang der Hochachse aus vD
  boden2: `vec3 o=normalize(cross(dFdx(p),dFdy(p))),d=normalize(vD*2.-1.),t=cross(o,d); float l=length(t); vec2 e=vec2(dot(p,t/max(l,.01)),dot(p,d))*25.,i=floor(e),g=fract(e); float fw=clamp(max(fwidth(e.x),fwidth(e.y))*1.4-.25,0.,1.),wa=step(.5,l),z=h21(i+dot(floor(o*3.+.5),vec3(3.,7.,11.))+floor(uT*.1+h21(i.yx)*9.)*5.); float an=step(.40,z)*step(.2,g.x)*step(g.x,.8)*step(.22,g.y)*step(g.y,.78); an=mix(an,.22,fw)*wa; vec3 li=mix(mix(vec3(1.,.70,.24),vec3(.35,.92,1.),step(.82,z)),vec3(1.,.42,.75),step(.93,z)); base=vC*(.75+.4*nv)*mix(1.25,1.,wa); em=li*an*1.02; gl=.55;`,
  welten: {
    lichtermeer: {
      f: ['#3a4ac8', '#1a1a6a', '#ffb03a', '#4ae0ff'], v: 1, bau: (b) => {
        b.neig = 0.28; b.tempo = 0.2; b.luft = ['#8a7aff', 0.6]; b.koerper(() => 0.88, 16); const C = ['#4a3ac8', '#2a5ad8', '#7a3ac0', '#1a7ab8', '#c03a9a'], S = ['#ff5a9a', '#4ae8ff', '#ffc84a'];
        // Innenstadt am Pol, zum Äquator hin wird alles kleiner
        const setz = (d: THREE.Vector3, w: number, h: number, i: number): void => hochhaus(b, steht(b.punkt(d, -0.05), d, b.z.next() * 3), w, h, C[i % 5]!, i % 3, S[i % 3]);
        setz(v3(0, 1, 0), 0.24, 0.92, 1); for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3; setz(v3(Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3), 0.17, 0.44 + 0.13 * (i % 3), i); } for (let i = 0; i < 10; i++) { const a = i * 0.628; setz(v3(Math.cos(a) * 0.68, 1, Math.sin(a) * 0.68), 0.14, 0.26 + 0.08 * (i % 3), i + 2); }
        b.orte(46, (v) => v.y < 0.72).forEach((d, i) => setz(d, b.z.range(0.1, 0.16), b.z.range(0.12, 0.28), i));
        for (const [r, t, ph, c] of [[1.32, 0.5, 0, '#ff6a8a'], [1.45, -0.35, 2, '#4ae0d8']] as const) { const an = { r, size: 0.13, t, ph, neig: 0.35 }; b.mond(F.kugel(1, b.n(4, 2)).scale(1.7, 0.8, 0.8), { s: 'glanz', c, c2: '#5a1a9a' }, an); }
        b.funken({ n: 26, c: '#ffd07a', c2: '#7ae8ff', art: 'glueh', size: 1, r: 1.12 });
      },
    },
    waescheleine: {
      f: ['#8a90d8', '#4a3a9a', '#f0805a', '#a83a4a'], v: 2, bau: (b) => {
        b.neig = 0.12; b.kipp = 0.3; b.tempo = 0.24; const Y = -1.05, n = b.n(40, 18);
        // Hof aus Kopfsteinpflaster
        b.teil(F.dreh([[0, Y - 0.4], [0.5, Y - 0.34], [1.0, Y - 0.2], [1.3, Y - 0.06], [1.32, Y], [0, Y]], n), { s: 'boden', c: '#7a5ab8' });
        const LA = ['#2ab8a0', '#e04a6a', '#4a7af0'];
        // drei schiefe Häuser, die sich über den Hof beugen
        ([[0.4, 0.62, 1.55, '#ffd8a0', '#e8424a', 0.1], [2.55, 0.56, 1.85, '#ffb0a0', '#5a4ae0', 0.07], [4.65, 0.6, 1.3, '#a8e8d8', '#ff8a2a', 0.12]] as const).forEach(([a, w, h, c, dach, sch], i) => {
          const m = new THREE.Matrix4().makeRotationY(-a).setPosition(Math.cos(a) * 0.93, Y, Math.sin(a) * 0.93).multiply(new THREE.Matrix4().set(1, -sch, 0, 0, 0, 1, 0, 0, 0, sch * 0.6, 1, 0, 0, 0, 0, 1)), an = (g: G, x: Anstrich): void => { b.teil(g.applyMatrix4(m), x); }, d = 0.5;
          an(F.box(d, h, w), { s: 'boden', c }); an(F.platte([[-w / 2, 0], [w / 2, 0], [0, w * 0.62]], d - 0.02).rotateY(1.571).translate(0, h, 0), { s: 'boden', c }); for (const s of [1, -1]) an(F.box(d + 0.16, 0.06, w * 0.86).rotateX(s * 0.89).translate(0, h + w * 0.29, s * w * 0.31), { s: 'matt', c: dach, c2: '#6a1a5a' }); an(F.zyl(0.045, 0.045, d + 0.18, 7).rotateZ(1.571).translate((d + 0.18) / 2, h + w * 0.625, 0), { s: 'matt', c: '#fff0d8', c2: dach }); an(F.box(0.12, 0.34, 0.12).translate(0.1, h + 0.2, w * 0.26), { s: 'matt', c: '#c85a4a', c2: '#7a2a4a' });
          for (let y = 0; y < Math.floor(h / 0.44); y++) for (let k = 0; k < 4; k++) {
            const br = k % 2 ? d : w, vor = (k % 2 ? w : d) / 2, q = (g: G): G => g.translate(0, 0.28 + y * 0.44, vor).rotateY(k * 1.571 + 1.571); if (!y && k === 2) { an(F.box(0.2, 0.36, 0.03).translate(0, 0, vor).rotateY(k * 1.571 + 1.571), { s: 'holz', c: LA[i]!, c2: '#3a1a6a' }); continue; }
            for (const x of br > 0.52 ? [-0.15, 0.15] : [0]) { an(q(F.box(0.12, 0.2, 0.014).translate(x, 0, 0)), (y * 3 + k + i + (x > 0 ? 1 : 0)) % 4 ? WARM : { s: 'glanz', c: '#3a5ac8', c2: '#1a1a6a' }); for (const s of [1, -1]) an(q(F.box(0.055, 0.22, 0.025).translate(x + s * 0.092, -0.01, 0.004)), { s: 'matt', c: LA[i]!, c2: '#3a2a8a' }); if ((y + k + i) % 2) { an(q(F.box(0.17, 0.05, 0.07).translate(x, -0.06, 0.03)), { s: 'holz', c: '#c87a4a', c2: '#7a3a2a' }); for (const z of b.gross ? [-0.05, 0, 0.05] : [0]) an(q(F.kugel(b.gross ? 0.032 : 0.05, 1).translate(x + z, 0.01, 0.04)), { s: 'matt', c: ['#ff5a8a', '#ffd04a', '#ff8ad8'][(y + i + Math.round(z * 20) + 3) % 3]!, c2: '#e02a6a' }); } }
          }
        });
        // die Wäsche: Hemd, Hose, Socke, Laken
        const WS: [number, number][][] = [[[-0.07, 0], [-0.03, -0.03], [0.03, -0.03], [0.07, 0], [0.17, -0.07], [0.13, -0.14], [0.08, -0.11], [0.08, -0.29], [-0.08, -0.29], [-0.08, -0.11], [-0.13, -0.14], [-0.17, -0.07]], [[-0.08, 0], [0.08, 0], [0.1, -0.32], [0.02, -0.32], [0, -0.12], [-0.02, -0.32], [-0.1, -0.32]], [[-0.03, 0], [0.04, 0], [0.04, -0.13], [0.12, -0.18], [0.12, -0.23], [0.0, -0.23], [-0.03, -0.17]], [[-0.13, 0], [0.13, 0], [0.13, -0.26], [-0.13, -0.26]]], WF = ['#ff4a6a', '#ffffff', '#ffc82a', '#3ac8f0', '#ff8ad0', '#7ae06a', '#a07aff'];
        ([[0.4, 2.55, 0.32], [2.55, 4.65, 0.02], [4.65, 6.68, -0.12], [0.4, 2.55, -0.34], [2.55, 4.65, -0.42]] as const).forEach(([a, c, y], j) => {
          const A = v3(Math.cos(a) * 0.68, y + 0.05, Math.sin(a) * 0.68), C = v3(Math.cos(c) * 0.68, y, Math.sin(c) * 0.68), o = (t: number): THREE.Vector3 => A.clone().lerp(C, t).setY(y - 0.32 * t * (1 - t)), r = -Math.atan2(C.z - A.z, C.x - A.x); b.teil(F.rohr([0, 0.25, 0.5, 0.75, 1].map(o), 0.009, 12, 4), { s: 'matt', c: '#fff0d8' });
          for (let i = 0; i < 4; i++) { const q = o(0.17 + i * 0.22), um: Um = { art: 'wiege', t: 1.7, ph: i * 0.9 + j, amp: 0.24, ax: C.clone().sub(A).setY(0).normalize(), piv: q }; b.teil(F.platte(WS[(i + j * 3) % 4]!, 0.022).scale(1.12, 1.12, 1).rotateY(r).translate(q.x, q.y, q.z), { s: (i + j) % 3 ? 'stoff' : 'streifen', c: WF[(i * 3 + j) % 7]!, c2: (i + j) % 3 ? WF[(i * 3 + j) % 7]! : '#ffffff', um }); for (const s of [1, -1]) b.teil(F.box(0.018, 0.05, 0.03).rotateY(r).translate(q.x + s * 0.05 * Math.cos(r), q.y - 0.025, q.z - s * 0.05 * Math.sin(r)), { s: 'matt', c: '#ffb04a', um }); }
        });
        b.teil(F.zyl(0.03, 0.02, 0.62, 7).translate(0, Y, 0), { s: 'metall', c: '#6a7ad8', c2: '#2a1a7a' }); b.teil(F.zyl(0.045, 0.075, 0.13, 6).translate(0, Y + 0.62, 0), WARM); b.teil(F.kegel(0.1, 0.08, 6).translate(0, Y + 0.75, 0), { s: 'metall', c: '#6a7ad8', c2: '#2a1a7a' });
      },
    },
    budenzauber: {
      f: ['#ffd0a0', '#e88a6a', '#ff6a8a', '#a86ae0'], v: 3, bau: (b) => {
        const n = vnoise(9); b.neig = 0.16; b.kipp = 0.5; b.tempo = 0.2; b.rad = () => 1;
        b.teil(F.knolle(b.n(16, 7), (v) => (v.y > 0 ? Math.min(1, 0.06 / Math.max(0.02, v.y)) : 1 - 0.38 * Math.sin(-v.y * 3.14) + 0.12 * n(v.x * 3, v.y * 3, v.z * 3) * -v.y)).scale(1.18, 0.95, 1.18), { s: 'boden' });
        const p1 = b.gross ? 1 : 0, D: [string, string][] = [['#ff4a5a', '#fff4e0'], ['#2ac8a0', '#fff4e0'], ['#ffb82a', '#fff4e0'], ['#4a7aff', '#fff4e0'], ['#d85ae0', '#fff4e0'], ['#ff7a3a', '#fff4e0'], ['#3ac8f0', '#fff4e0']], M = ['#ff4a4a', '#ffb02a', '#7ae04a', '#ff7ab8', '#8a5aff'];
        // Buden im Kreis mit gestreiften Markisen und voller Auslage
        D.forEach(([c, w], i) => {
          const a = (i / 7) * 6.283, m = new THREE.Matrix4().makeRotationY(-a).multiply(new THREE.Matrix4().makeTranslation(0.84, 0.05, 0)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)), an = (g: G, x: Anstrich): void => { b.teil(g.applyMatrix4(m), x); };
          an(F.box(0.46, 0.14, 0.24), { s: 'holz', c: '#e8a05a', c2: '#8a4a3a' }); for (const x of [-0.21, 0.21]) for (const z of [-0.12, 0.12]) an(F.box(0.03, 0.42, 0.03).translate(x, 0, z), { s: 'holz', c: '#e8a05a', c2: '#8a4a3a' });
          for (let k = 0; k < 6; k++) for (const s of [1, -1]) { an(F.box(0.0875, 0.025, 0.23).rotateX(s * 0.55).translate(-0.2188 + k * 0.0875, 0.43, s * 0.1), { s: 'matt', c: k % 2 ? w : c, c2: k % 2 ? '#ffc8a0' : '#6a1a7a' }); an(F.zyl(0.0437, 0.0437, 0.022, b.n(8, 5)).rotateX(1.571).translate(-0.2188 + k * 0.0875, 0.375, s * 0.2), { s: 'matt', c: k % 2 ? w : c, c2: k % 2 ? '#ffc8a0' : '#6a1a7a' }); }
          for (let k = 0; k < 7; k++) an(F.kugel(0.042, p1).translate(-0.17 + k * 0.057, 0.17, k % 2 ? 0.06 : -0.03), { s: 'glanz', c: M[(k + i) % 5]!, c2: '#ffffff' }); an(F.kugel(0.035, 1).translate(0, 0.33, 0.14), WARM);
        });
        // Mast mit Lichterketten zu jeder Bude
        b.teil(F.zyl(0.05, 0.03, 1.15, 8).translate(0, 0.04, 0), { s: 'streifen', c: '#ff4a6a', c2: '#fff4e0' }); b.teil(F.stern(5, 0.45, 0.07).scale(0.19, 0.19, 1).translate(0, 1.34, 0), { ...WARM, um: { art: 'dreh', t: 0.8 } }); b.teil(F.dreh([[0.32, 0], [0.34, 0.1], [0.28, 0.12], [0.26, 0.05]], b.n(20, 9)).translate(0, 0.04, 0), { s: 'matt', c: '#ffe8c8', c2: '#c08ab0' }); b.teil(F.zyl(0.27, 0.27, 0.02, b.n(20, 9)).translate(0, 0.08, 0), { s: 'wasser', c: '#6af0ff', c2: '#1a7ae0' });
        const L = ['#e0a030', '#e04a6a', '#30b8d8', '#58b838'];
        for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283, k = (t: number): THREE.Vector3 => v3(Math.cos(a) * 0.82 * t, 1.16 - 0.64 * t - 0.2 * Math.sin(t * 3.14), Math.sin(a) * 0.82 * t); b.teil(F.rohr([0, 0.25, 0.5, 0.75, 1].map(k), 0.009, b.n(12, 5), 4), { s: 'matt', c: '#5a3a8a' }); for (let j = 1; j < 7; j++) { const o = k(j / 7); b.teil(F.kugel(0.036, p1).translate(o.x, o.y - 0.03, o.z), { s: 'licht', c: L[(i + j) % 4]!, c2: L[(i + j) % 4]! }); } }
        b.funken({ n: 22, c: '#ffd07a', c2: '#ff9ac0', art: 'steig', size: 1, r: 1.2 });
      },
    },
    brueckenschlag: {
      f: ['#a8f06a', '#2ab86a', '#ff9ad0', '#a04ad8'], v: 4, bau: (b) => {
        const n = vnoise(2); b.neig = 0.16; b.kipp = 0.24; b.tempo = 0.18; const O = [v3(-1.02, -0.2, 0), v3(1.02, -0.2, 0)];
        // zwei Ufer als eigene kleine Welten
        O.forEach((o, s) => {
          b.teil(F.knolle(b.n(12, 6), (v) => 0.56 * (v.y > 0 ? 0.98 : 1 + 0.07 * n(v.x * 3, v.y * 2, v.z * 3) + 0.25 * v.y * v.y * v.y * v.y)).scale(1, 0.92, 1).translate(o.x, o.y, o.z), { s: 'boden' });
          const F2 = s ? ['#fff0c8', '#ffd08a', '#ffffff'] : ['#8a9aff', '#ffb0e8', '#7ae0ff'], D = s ? ['#ff5a4a', '#ff8a3a'] : ['#5a3ad8', '#d83aa0'];
          for (let i = 0; i < 9; i++) { const a = i * 2.4 + 0.5, k = 0.16 + 0.075 * i, d = v3(Math.cos(a) * k * (s ? 1 : -1) + (s ? 0.25 : -0.25), 1, Math.sin(a) * k * 1.3).normalize(); giebel(b, steht(o.clone().add(d.clone().multiplyScalar(0.52).multiply(v3(1, 0.95, 1))), d.clone().lerp(UP, 0.5), a), F2[i % 3]!, D[i % 2]!, 0.18, 0.13 + 0.06 * (i % 3), 0.17); }
        });
        // Hängebrücke
        const rot: Anstrich = { s: 'glanz', c: '#ff4a3a', c2: '#a01a5a' }, y = (x: number): number => 0.2 + 0.13 * (1 - (x / 0.85) ** 2); b.teil(flaeche(b.n(24, 8), 4, (u, w) => { const x = -0.9 + 1.8 * u; return [x, y(x) + (w === 0 || w === 0.25 || w === 1 ? 0.025 : -0.025), w === 0 || w === 0.75 || w === 1 ? -0.13 : 0.13]; }), { s: 'matt', c: '#5a4a9a', c2: '#3a2a7a' });
        for (const t of [-0.42, 0.42]) for (const z of [0.15, -0.15]) { b.teil(F.box(0.075, 1.35, 0.06).translate(t, -0.42, z), rot); b.teil(F.kugel(0.045, 1).translate(t, 0.98, z), WARM); } for (const t of [-0.42, 0.42]) for (const h of [0.05, 0.55, 0.82]) b.teil(F.box(0.06, 0.06, 0.3).translate(t, h, 0), rot);
        const se = (x: number): number => Math.abs(x) < 0.42 ? 0.42 + 0.5 * (x / 0.42) ** 2 : 0.92 - (Math.abs(x) - 0.42) * 1.35; for (const z of [0.15, -0.15]) { b.teil(F.rohr([-0.9, -0.66, -0.42, -0.28, -0.14, 0, 0.14, 0.28, 0.42, 0.66, 0.9].map((x) => v3(x, se(x), z)), 0.022, b.n(40, 14), 5), rot); for (let i = -7; i < 8; i++) { const x = i * 0.11, h = se(x) - y(x); if (h > 0.05 && Math.abs(Math.abs(x) - 0.42) > 0.05) b.teil(F.zyl(0.007, 0.007, h, 4).translate(x, y(x), z), { s: 'matt', c: '#ffd8a0', c2: '#ff9a6a' }); } }
        for (let i = 0; i < 4; i++) b.teil(F.box(0.1, 0.055, 0.06).translate(0, y(0.1) + 0.03, i % 2 ? 0.06 : -0.06), { s: 'glanz', c: ['#ffd02a', '#3ae0ff', '#ffffff', '#ff7ab8'][i]!, c2: '#ff8a2a', um: { art: 'schweb', t: 0.5, amp: 0.55, ph: i * 1.6, ax: v3(1, 0, 0) } });
        // Segler unter der Brücke
        const w: Um = { art: 'schweb', t: 0.9, amp: 0.05 }; b.teil(F.kugel(0.2, b.n(4, 2)).scale(1.3, 0.45, 0.55).translate(0, -0.55, 0), { s: 'glanz', c: '#ffb84a', c2: '#c8502a', um: w }); b.teil(F.platte([[0.02, -0.46], [0.28, -0.44], [0.02, 0.02]], 0.02), { s: 'glanz', c: '#ffffff', c2: '#ffc8e8', um: w }); b.teil(F.platte([[-0.03, -0.46], [-0.22, -0.44], [-0.03, -0.1]], 0.02), { s: 'glanz', c: '#ff7ab8', c2: '#c83a9a', um: w });
        b.funken({ n: 18, c: '#ffe0a0', c2: '#ff9ad8', art: 'glueh', size: 1, r: 1.25 });
      },
    },
    hafenring: {
      f: ['#3ae0e8', '#0a5ac8', '#ffc05a', '#d8a8c8'], v: 5, bau: (b) => {
        b.neig = 0.2; b.kipp = 0.62; b.tempo = 0.16; const nu = b.n(64, 26);
        b.teil(F.dreh([[0.55, -0.42], [0.95, -0.34], [1.24, -0.16], [1.3, 0.02], [1.24, 0.12], [0.84, 0.12], [0.82, -0.06]], nu), { s: 'boden' }); b.teil(F.zyl(0.82, 0.82, 0.02, nu).translate(0, -0.05, 0), { s: 'boden' }); b.teil(F.dreh([[0, -0.42], [0.55, -0.42]].reverse() as [number, number][], nu), { s: 'matt', c: '#5a3a9a' });
        // bunte Giebelhäuser rund ums Becken
        const C = ['#ff5a4a', '#ffc83a', '#4a9aff', '#fff0d8', '#ff8a4a', '#5ad8a0', '#ff8ac0', '#8a6aff'], D = ['#8a2a5a', '#c83a4a', '#5a3a9a']; const n = 22;
        for (let i = 0; i < n; i++) { if (i === 5) continue; const a = (i / n) * 6.283, o = v3(Math.cos(a) * 1.04, 0.1, Math.sin(a) * 1.04); giebel(b, steht(o, UP, -a + Math.PI / 2), C[(i * 3) % 8]!, D[i % 3]!, 0.25, 0.22 + 0.1 * ((i * 7) % 4) / 3, 0.26); }
        for (let i = 0; i < 12; i++) { const a = i * 0.5236 + 0.14; b.teil(F.zyl(0.014, 0.014, 0.15, 5).translate(Math.cos(a) * 0.86, 0.12, Math.sin(a) * 0.86), { s: 'matt', c: '#4a2a7a' }); b.teil(F.kugel(0.035, 1).translate(Math.cos(a) * 0.86, 0.29, Math.sin(a) * 0.86), WARM); }
        // Dreimaster im Becken
        const w: Um = { art: 'wiege', t: 1.1, amp: 0.06, ax: v3(1, 0, 0.3) }, an = (g: G, a: Anstrich): void => { b.teil(g, { ...a, um: w }); };
        an(schlauch([v3(-0.5, 0.16, 0), v3(-0.36, 0.05, 0), v3(0, 0.0, 0), v3(0.32, 0.05, 0), v3(0.56, 0.2, 0)], (t) => 0.02 + 0.15 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.12)), 0.6), b.n(18, 7), b.n(10, 6)), { s: 'holz', c: '#d87a3a', c2: '#7a2a3a' }); an(F.box(0.24, 0.13, 0.24).translate(-0.36, 0.1, 0), { s: 'holz', c: '#ffb05a', c2: '#a04a3a' }); an(F.box(0.03, 0.07, 0.16).translate(-0.49, 0.13, 0), WARM);
        [[-0.27, 0.7], [0.04, 0.95], [0.32, 0.72]].forEach(([x, h], i) => { an(F.zyl(0.022, 0.012, h!, 6).translate(x!, 0.1, 0), { s: 'holz', c: '#c86a3a', c2: '#6a2a3a' }); for (let k = 0; k < (i === 1 ? 3 : 2); k++) { const s = 0.27 - k * 0.055, y = 0.28 + k * 0.24; an(doppelt(flaeche(b.n(6, 3), b.n(5, 3), (u, q) => [x! + 0.05 + 0.1 * Math.sin(u * 3.14) * Math.sin(q * 3.14), y + 0.21 * u, (q - 0.5) * 2 * s * (1 - 0.18 * u)])), { s: 'matt', c: k % 2 ? '#ffdca8' : '#ffffff', c2: '#ffb0a0' }); } an(F.platte([[0, 0], [0.16, 0.035], [0, 0.07]], 0.012).translate(x!, 0.06 + h!, 0), { s: 'glanz', c: '#ff3a5a', c2: '#ff3a5a' }); });
        // Leuchtfeuer an der Einfahrt
        const la = (5 / n) * 6.283, L = (g: G): G => g.translate(Math.cos(la) * 1.05, 0.1, Math.sin(la) * 1.05); b.teil(L(F.zyl(0.13, 0.08, 0.5, b.n(14, 7))), { s: 'streifen', c: '#ff4a4a', c2: '#ffffff' }); b.teil(L(F.zyl(0.07, 0.07, 0.1, 8).translate(0, 0.5, 0)), WARM); b.teil(L(F.kegel(0.12, 0.13, b.n(12, 7)).translate(0, 0.6, 0)), { s: 'glanz', c: '#ff4a4a', c2: '#8a1a5a' });
        b.funken({ n: 20, c: '#ffd08a', c2: '#8af0ff', art: 'glueh', size: 1, r: 1.15 });
      },
    },
    wendelhoch: {
      f: ['#ffd0a0', '#e07a6a', '#ff5a7a', '#4a1a6a'], v: 6, bau: (b) => {
        b.neig = 0.12; b.kipp = 0.24; b.tempo = 0.2; const N = 5.4, P = 0.36, rf = (u: number): number => 0.98 - 0.148 * u;
        // Turm als Wendel: Wand und Weg laufen in einem Zug nach oben
        const S = b.n(190, 70), o = (u: number, r: number, y: number): [number, number, number] => { const a = (u - 0.5) * 6.28318; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
        b.teil(flaeche(S, 1, (t, w) => { const u = t * N; return o(u, rf(u), -0.95 + P * (u + w)); }), { s: 'boden' }); b.teil(flaeche(S, 1, (t, w) => { const u = t * N; return o(u, rf(u) + (1 - w) * (u < 1 ? 0.16 : rf(u - 1) - rf(u) + 0.02), -0.95 + P * u); }), { s: 'matt', c: '#fff0d0', c2: '#ffb88a' });
        b.teil(flaeche(S, 1, (t, w) => { const u = t * N; return o(u, rf(u - 1) + 0.03, -0.95 + P * u - 0.05 + w * 0.09); }), { s: 'glanz', c: '#ff5a7a', c2: '#8a1a7a' });
        const t0 = -0.95 + P * (N + 0.55); b.teil(F.zyl(0.24, 0.2, 0.2, b.n(16, 8)).translate(0, t0 - 0.12, 0), { s: 'matt', c: '#fff0d0', c2: '#ffb88a' }); b.teil(F.dreh([[0.2, 0], [0.25, 0.08], [0.2, 0.2], [0.07, 0.3], [0.02, 0.46], [0, 0.5]], b.n(20, 9)).translate(0, t0 + 0.06, 0), GOLD);
        // Lampen, Bäumchen und Fahnen am Weg
        for (let i = 0; i < 26; i++) { const u = 1 + i * 0.165, r = rf(u - 1) - 0.035, a = (u - 0.5) * 6.28318, y = -0.95 + P * u, q = (g: G): G => g.translate(Math.cos(a) * r, y, Math.sin(a) * r); if (i % 3 === 1) { b.teil(q(F.zyl(0.012, 0.012, 0.07, 4)), { s: 'holz', c: '#8a4a3a' }); b.teil(q(F.knolle(b.n(3, 2), () => 0.075).translate(0, 0.12, 0)), { s: 'laub', c: '#7ae85a', c2: '#1a8a6a' }); } else if (i % 3 === 2) { b.teil(q(F.zyl(0.009, 0.009, 0.2, 4)), { s: 'matt', c: '#4a2a7a' }); b.teil(q(F.platte([[0, 0], [0.13, 0.035], [0, 0.07]], 0.01).rotateY(-a).translate(0, 0.13, 0)), { s: 'glanz', c: i % 2 ? '#3ad8ff' : '#ffd02a', c2: '#ffffff' }); } else b.teil(q(F.kugel(0.036, 1).translate(0, 0.05, 0)), WARM); }
        // Wolken am Fuß
        for (let i = 0; i < 15; i++) { const a = i * 0.4189, r = 0.96 + 0.18 * ((i * 5) % 3) / 2, s = 0.2 + 0.09 * ((i * 7) % 4) / 3; b.teil(F.kugel(s, b.n(3, 2)).scale(1.15, 0.8, 1.15).translate(Math.cos(a) * r, -0.94 + 0.08 * (i % 3), Math.sin(a) * r), { s: 'matt', c: '#ffffff', c2: '#b8a8ff', um: { art: 'schweb', t: 0.7, ph: i, amp: 0.025 } }); }
        for (const [ph, s, c] of [[0, 1, '#ffffff'], [2.2, 0.8, '#ffe08a'], [4, 0.7, '#ffffff']] as const) b.mond(F.platte([[-1, 0.5], [0, 0], [1, 0.5], [0, 0.18]], 0.05).rotateY(1.57), { s: 'glanz', c, c2: '#ffb0d0' }, { r: 0.98, size: 0.12 * s, t: 0.5, ph, neig: 0.25 });
      },
    },
    wuerfelstadt: {
      f: ['#4a2ab0', '#1a0a5a', '#ff3aa0', '#2ae8ff'], v: 7, bau: (b) => {
        b.neig = 0.42; b.kipp = 0.35; b.tempo = 0.22; const H = 0.66, z = b.z; b.teil(F.box(2 * H, 2 * H, 2 * H).translate(0, -H, 0), { s: 'boden' });
        const N: [THREE.Vector3, string[], string][] = [[v3(0, 1, 0), ['#c83aa0', '#7a3ae0', '#e0508a'], '#ffd04a'], [v3(0, -1, 0), ['#1a8a9a', '#2a5ad0'], '#8affd0'], [v3(1, 0, 0), ['#2a6ae0', '#1a9ac8', '#4a4ae0'], '#4af0ff'], [v3(-1, 0, 0), ['#e0603a', '#c83a6a'], '#ffe04a'], [v3(0, 0, 1), ['#6a3ae0', '#3a4ae8', '#a03ad8'], '#ff5ab8'], [v3(0, 0, -1), ['#1a9a7a', '#2a7ac0'], '#b8ff6a']];
        // jede Seite trägt ihre eigene Skyline
        N.forEach(([d, C, sp], f) => { const q = steht(v3(0, 0, 0), d); for (let i = 0; i < 25; i++) { const x = (i % 5) - 2, y = Math.floor(i / 5) - 2, e = Math.max(Math.abs(x), Math.abs(y)); if (z.next() < 0.16 && e) continue; const h = e === 0 ? 0.62 : e === 1 ? z.range(0.24, 0.42) : z.range(0.1, 0.24), m = q.clone().multiply(new THREE.Matrix4().makeTranslation(x * 0.25, H - 0.01, y * 0.25)); hochhaus(b, m, e ? z.range(0.13, 0.17) : 0.19, h, C[(i + f) % C.length]!, e ? (i * 7 + f) % 3 : 1 + (f % 2), sp); } });
        for (let i = 0; i < 6; i++) b.mond(F.box(1.8, 0.5, 0.8).translate(0, -0.25, 0), { s: 'licht', c: i % 2 ? '#e04a9a' : '#2ab8d8', c2: i % 2 ? '#c01a6a' : '#1a6ae0' }, { r: 1.5 + 0.06 * (i % 3), size: 0.05, t: i % 2 ? 0.6 : -0.5, ph: i * 1.1, neig: i % 2 ? 0.9 : -0.7 });
        b.ring({ c: '#4af0ff', c2: '#ff3aa0', art: 'bogen', r0: 1.55, r1: 1.72, neig: 0.2, alpha: 0.7 }); b.funken({ n: 24, c: '#5af0ff', c2: '#ff7ac8', art: 'kreis', size: 0.9, r: 1.35 });
      },
    },
    schneckengasse: {
      f: ['#ffb86a', '#e0506a', '#fff0b0', '#5a1a6a'], v: 8, bau: (b) => {
        b.neig = 0.08; b.kipp = 0.2; b.tempo = 0.18; const kc = v3(-0.2, 0.16, 0), haut: Anstrich = { s: 'glanz', c: '#7ae8d0', c2: '#3a7ae0' };
        // Haus der Schnecke: ein Rohr, das sich nach außen weitet
        const T = 2.35, sp: THREE.Vector3[] = [], R = (t: number): number => 0.66 * Math.pow(0.32, (1 - t) * T); for (let i = 0; i <= 26; i++) { const t = i / 26, a = -0.9 - (1 - t) * T * 6.283; sp.push(v3(kc.x + Math.cos(a) * R(t), kc.y + Math.sin(a) * R(t), 0)); }
        const c = new THREE.CatmullRomCurve3(sp), n = b.n(110, 44), kk = b.n(18, 9); b.teil(flaeche(n, kk, (u, w) => { const o = c.getPoint(u), d = o.clone().sub(kc).normalize(), r = R(u) * 0.56 + 0.012, a = -w * 6.283; return [o.x + d.x * Math.cos(a) * r, o.y + d.y * Math.cos(a) * r, Math.sin(a) * (r * 1.02 + 0.2 * (1 - u) * (1 - u))]; }, false, true), { s: 'boden' });
        // Leib mit Kopf und Stielaugen
        b.teil(schlauch([v3(-1.42, -0.78, 0), v3(-1.0, -0.74, 0), v3(-0.3, -0.64, 0), v3(0.45, -0.66, 0), v3(0.88, -0.42, 0), v3(1.02, 0.0, 0), v3(1.14, 0.22, 0)], (t) => 0.01 + 0.25 * Math.min(1, t * 3.2) * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.72 + 0.08)), 0.7) * (t > 0.95 ? Math.sqrt(Math.max(0, (1 - t) / 0.05)) : 1), b.n(40, 16), b.n(18, 9), 1.25), haut); b.teil(F.kugel(0.25, b.n(6, 3)).scale(1.05, 0.95, 1).translate(1.12, 0.12, 0), haut);
        for (const s of [1, -1]) { const um: Um = { art: 'wiege', t: 1.2, amp: 0.1, ph: s, piv: v3(1.12, 0.3, 0), ax: v3(0, 0, 1) }; b.teil(F.rohr([v3(1.14, 0.26, s * 0.1), v3(1.17, 0.5, s * 0.17), v3(1.24, 0.7, s * 0.2)], 0.038, b.n(8, 4), 6), { ...haut, um }); b.teil(F.kugel(0.105, b.n(4, 2)).translate(1.25, 0.76, s * 0.2), { s: 'glanz', c: '#ffffff', c2: '#c8f0ff', um }); b.teil(F.kugel(0.055, 2).translate(1.33, 0.78, s * 0.215), { s: 'glanz', c: '#2a1050', c2: '#5a2ab0', um }); b.teil(F.kugel(0.05, 2).scale(0.5, 0.6, 1).translate(1.3, 0.06, s * 0.17), { s: 'matt', c: '#ff8ab0' }); } b.teil(F.rohr([v3(1.34, 0.03, -0.09), v3(1.36, -0.01, 0), v3(1.34, 0.03, 0.09)], 0.014, 8, 4), { s: 'matt', c: '#2a4a9a' });
        // Dächer auf dem Rücken des Hauses
        const C = ['#fff0d0', '#ffd0a0', '#ffffff', '#ffc8d8'], D = ['#ff5a4a', '#5a4ae0', '#2ab8a0', '#ff8a2a']; let i = 0;
        for (const [a, h] of [[0.15, 0.13], [0.42, 0.2], [0.72, 0.3], [1.02, 0.22], [1.3, 0.42], [1.62, 0.26], [1.92, 0.34], [2.22, 0.2], [2.52, 0.24], [2.85, 0.16], [3.2, 0.2]] as const) for (const z of i % 2 ? [0.12, -0.13] : [0]) { let r = 0.3; for (let q = 0; q <= 60; q++) { const u = 0.55 + (0.45 * q) / 60, o = c.getPoint(u).sub(kc), w = Math.atan2(o.y, o.x), dw = Math.abs(((w - a + 9.425) % 6.283) - 3.1416); if (dw < 0.06) r = Math.max(r, o.length() + R(u) * 0.56); } const d = v3(Math.cos(a), Math.sin(a), 0); giebel(b, steht(kc.clone().addScaledVector(d, r - 0.05).add(v3(0, 0, z)), d.clone().add(v3(0, 0, z * 1.5)).lerp(UP, 0.25)), C[i % 4]!, D[i % 4]!, 0.19, h, 0.19); i++; }
        { const e = sp[26]!; b.teil(F.kugel(0.36, b.n(6, 3)).scale(1, 0.75, 1).rotateZ(-0.9).translate(e.x, e.y, 0), haut); const g = e.clone().sub(kc).normalize(); b.teil(flaeche(b.n(28, 14), b.n(8, 5), (u, w) => { const a = u * 6.283, q = 0.38 + 0.05 * Math.cos(w * 6.283); return [e.x + g.x * Math.cos(a) * q - g.y * 0.05 * Math.sin(w * 6.283), e.y + g.y * Math.cos(a) * q + g.x * 0.05 * Math.sin(w * 6.283), Math.sin(a) * q]; }, true, true), { s: 'glanz', c: '#ffe0a0', c2: '#ff8a5a' }); }
        b.funken({ n: 24, c: '#ffe08a', c2: '#a8ffe8', art: 'glueh', size: 1.3, r: 1.2 });
      },
    },
    spiegelkai: {
      f: ['#e0503a', '#2a1a9a', '#ffa03a', '#3ae0ff'], v: 9, bau: (b) => {
        b.neig = 0.14; b.kipp = -0.02; b.tempo = 0.24; const n = b.n(64, 24);
        b.teil(F.dreh([[0, -0.012], [1.28, -0.012]].map(([x, y]) => [x!, y!] as [number, number]).reverse(), n), { s: 'boden' }); b.teil(F.dreh([[1.28, 0.012], [0, 0.012]], n), { s: 'boden' }); b.teil(F.reif(1.29, 0.035, n), GOLD);
        // dieselbe Stadt zweimal: oben im Abendlicht, unten im Neonlicht
        const O: [number, number, number, number, number][] = [[0, 0, 0.26, 1.12, 1]]; for (let i = 0; i < 6; i++) O.push([Math.cos(i * 1.047 + 0.4) * 0.36, Math.sin(i * 1.047 + 0.4) * 0.36, 0.2, [0.82, 0.58, 0.72, 0.5, 0.9, 0.62][i]!, i % 3]); for (let i = 0; i < 11; i++) O.push([Math.cos(i * 0.571) * 0.68, Math.sin(i * 0.571) * 0.68, 0.17, 0.26 + 0.16 * ((i * 5) % 4) / 3 + (i % 4 ? 0 : 0.18), i % 3]); for (let i = 0; i < 17; i++) O.push([Math.cos(i * 0.3696) * 0.98, Math.sin(i * 0.3696) * 0.98, 0.13, 0.1 + 0.12 * ((i * 7) % 5) / 4, i % 2 ? 2 : 0]);
        const A = ['#ff8a5a', '#ffb84a', '#ff6a7a', '#ffd89a'], B = ['#3a2ad8', '#1a6ae0', '#7a2ae0', '#1aa0c8']; O.forEach(([x, z, w, h, art], i) => { hochhaus(b, steht(v3(x, 0, z), UP, i), w, h, A[i % 4]!, art, '#ff3a6a'); hochhaus(b, steht(v3(x, 0, z), v3(0, -1, 0.0001), i), w, h, B[i % 4]!, art, '#3af0ff'); });
        // Sonne und Mond teilen sich eine senkrechte Bahn
        const ax = { r: 1.52, t: 0.35, neig: 1.45, dreh: 0.6 }; b.mond(F.kugel(1, b.n(7, 3)), { s: 'licht', c: '#e8a030', c2: '#d85a0a' }, { ...ax, size: 0.17 }); b.mond(F.kugel(1, b.n(7, 3)), { s: 'fels', c: '#d8f0ff', c2: '#7a9aff', glow: 0.35 }, { ...ax, size: 0.15, ph: 3.14159 });
        b.funken({ n: 34, c: '#ffd07a', c2: '#5af0ff', art: 'kreis', size: 1.1, r: 1.3 });
      },
    },
    lotosstadt: {
      f: ['#ffe0f4', '#ff3aa8', '#ffc040', '#a06aff'], v: 10, bau: (b) => {
        b.neig = 0.12; b.kipp = 0.42; b.tempo = 0.14; const kn = (g: G, a: number): G => g.rotateY(-a);
        // Blätterkränze, die langsam atmen
        const blatt = (l: number, br: number, auf: number, y: number): G => doppelt(flaeche(b.n(10, 4), b.n(8, 4), (u, w) => { const x = (w - 0.5) * 2, bb = br * Math.pow(Math.sin(Math.PI * Math.pow(0.04 + u * 0.96, 0.8)), 0.7) * (u > 0.999 ? 0 : 1), wi = auf - 0.9 * u * u * (auf > 0.8 ? 1 : 0.5), s = l * u; return [0.16 + Math.sin(wi) * s - 0.12 * x * x * bb, y + Math.cos(wi) * s * 0.92 + 0.32 * x * x * bb, x * bb]; }));
        for (const [n, l, br, auf, y, ph] of [[9, 1.4, 0.4, 1.85, -0.42, 0], [8, 1.25, 0.38, 1.45, -0.36, 0.39], [8, 0.98, 0.3, 1.0, -0.3, 0]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + ph; b.teil(kn(blatt(l, br, auf, y), a), { s: 'boden', um: { art: 'wiege', t: 0.8, amp: 0.05, ph: ph * 3, piv: v3(Math.cos(a) * 0.16, y, Math.sin(a) * 0.16), ax: v3(-Math.sin(a), 0, Math.cos(a)) } }); }
        b.teil(F.kugel(0.4, b.n(7, 3)).scale(1, 0.55, 1).translate(0, -0.38, 0), { s: 'glanz', c: '#3ae0a0', c2: '#0a6a8a' }); for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.2; b.teil(kn(F.blatt(0.3, 0.3, b.n(4, 2)).scale(0.95, 0.95, 0.95).rotateZ(-1.95).translate(0.12, -0.42, 0), a), { s: 'laub', c: '#4af0a0', c2: '#0a7a7a' }); }
        // goldene Türme im Kelch
        const turm = (x: number, z: number, r: number, h: number, c: string): void => { const t = (g: G): G => g.translate(x, -0.22, z), k = b.n(16, 8); b.teil(t(F.dreh([[r, 0], [r * 0.82, h * 0.25], [r * 0.7, h * 0.55], [r * 0.72, h * 0.6]], k)), { s: 'fenster', c, c2: '#ffc850' }); b.teil(t(F.dreh([[r * 0.95, h * 0.58], [r * 1.02, h * 0.62], [r * 0.85, h * 0.68], [r * 0.5, h * 0.78], [r * 0.14, h * 0.9], [0, h * 1.1]], k)), GOLD); b.teil(t(F.kugel(r * 0.2, b.n(2, 1)).translate(0, h * 1.1, 0)), { s: 'licht', c: '#d870c0', c2: '#a02ae0', um: { art: 'puls', t: 2, amp: 0.2, ph: x * 9, piv: v3(x, h * 1.1 - 0.22, z) } }); };
        turm(0, 0, 0.22, 1.7, '#8a2ac0'); for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; turm(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.13, 1.12 + 0.16 * (i % 2), i % 2 ? '#5a3ae0' : '#c02a9a'); } for (let i = 0; i < 8; i++) { const a = i * 0.785; turm(Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0.08, 0.7 + 0.12 * (i % 3), i % 2 ? '#3a5ae0' : '#a02ac0'); }
        for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2, r = 1.0 + 0.25 * (i % 3) / 2; b.teil(F.kugel(0.06, b.n(2, 1)).scale(1, 1.25, 1).translate(Math.cos(a) * r, 0.45 + 0.22 * (i % 4), Math.sin(a) * r), { s: 'licht', c: '#e0902a', c2: '#d8400a', um: { art: 'dreh', t: 0.22 } }); }
        b.ring({ c: '#ffb0e8', c2: '#7a5aff', art: 'glatt', r0: 1.62, r1: 1.68, neig: 0, alpha: 0.7 }); b.ring({ c: '#ffd86a', c2: '#ff5ab0', art: 'bogen', r0: 1.72, r1: 1.84, neig: 0, alpha: 0.7 }); b.funken({ n: 60, c: '#ffd86a', c2: '#ff9ae0', art: 'steig', size: 1.3, r: 1.3 });
      },
    },
    wanderstadt: {
      f: ['#ffeccc', '#8a3a4a', '#ffb8a0', '#7a8ae8'], v: 11, bau: (b) => {
        b.neig = 0.04; b.kipp = 0.14; b.tempo = 0.24; const n = b.n(32, 14), G = 2.1, HO = -0.42, um: Um = { art: 'schweb', t: G * 2, amp: 0.045 }, an = (g: G, a: Anstrich): void => { b.teil(g, { ...a, um }); }, mit = (f: () => void): void => { const alt = b.teil; b.teil = ((g: G, a: Anstrich) => alt.call(b, g, { um, ...a })) as typeof b.teil; f(); b.teil = alt; };
        const krumm = (g: G): G => { const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const h = Math.max(0, p.getY(i) - 0.45); p.setXYZ(i, p.getX(i) + h * h * 0.34, p.getY(i) - h * h * 0.1, p.getZ(i) - h * h * 0.42); } g.computeVertexNormals(); return g; }, dachort = (y: number, a: number): THREE.Vector3 => { const h = y - 0.45, r = 0.9 * Math.pow(1 - Math.min(1, (y - 0.36) / 1.1), 1.25); return v3(Math.cos(a) * r + h * h * 0.34, y - h * h * 0.1, Math.sin(a) * r - h * h * 0.42); };
        // Gummistiefel und Ringelstrümpfe, ein Schritt nach dem anderen
        for (const s of [1, -1]) { const w: Um = { art: 'wiege', t: G, ph: s > 0 ? 0 : 3.1416, amp: 0.42, ax: v3(1, 0, 0), piv: v3(s * 0.3, HO, 0) }, x = s * 0.3, l = (g: G, a: Anstrich): void => { b.teil(g.translate(x, 0, 0), { ...a, um: w }); }; l(F.zyl(0.1, 0.13, 0.5, n).translate(0, -0.9, 0), { s: 'streifen', c: '#ffffff', c2: '#ff5a7a' }); l(F.dreh([[0.15, -1.36], [0.16, -1.1], [0.2, -0.86], [0.215, -0.8], [0.17, -0.8]], n), { s: 'glanz', c: '#ffc82a', c2: '#ff8a1a' }); l(F.kugel(1, b.n(6, 3)).scale(0.18, 0.17, 0.32).translate(0, -1.36, 0.14), { s: 'glanz', c: '#ffc82a', c2: '#ff8a1a' }); l(F.zyl(1, 1, 0.07, n).scale(0.2, 1, 0.34).translate(0, -1.52, 0.13), { s: 'matt', c: '#d8402a', c2: '#8a1a4a' }); l(F.reif(0.205, 0.03, n).translate(0, -0.83, 0), { s: 'glanz', c: '#d8402a' }); }
        // das große Haus, um das alle anderen herumgewachsen sind
        an(F.dreh([[0, -0.52], [0.44, -0.52], [0.52, -0.44], [0.62, -0.2], [0.68, 0.1], [0.66, 0.38], [0.5, 0.42]], n), { s: 'boden' }); an(F.reif(0.53, 0.05, n).translate(0, -0.46, 0), { s: 'holz', c: '#c8743a', c2: '#6a2a2a' }); an(krumm(F.dreh([[0.62, 0.36], [0.9, 0.3], [0.92, 0.36], ...Array.from({ length: 9 }, (_, i): [number, number] => { const t = (i + 1) / 9; return [0.9 * Math.pow(1 - t, 1.25), 0.36 + 1.1 * t]; })], n)), { s: 'streifen', c: '#ff5a5a', c2: '#c82a7a' }); const sp = dachort(1.46, 0); an(F.kugel(0.075, b.n(3, 2)).translate(sp.x, sp.y + 0.03, sp.z), GOLD);
        // Fenster als Augen, Tür als Mund
        for (const s of [1, -1]) { const q = (g: G): G => g.rotateX(1.571).rotateY(s * 0.4).translate(s * 0.25, 0.12, 0.615); an(q(F.zyl(0.15, 0.15, 0.05, n)), GOLD); an(q(F.zyl(0.118, 0.118, 0.02, n).translate(0, 0.05, 0)), WARM); an(q(F.kugel(0.052, b.n(3, 2)).scale(1, 0.5, 1).translate(-s * 0.02, 0.07, 0.01)), { s: 'glanz', c: '#3a1a5a' }); an(q(F.kugel(0.017, 1).translate(-s * 0.02 + 0.02, 0.1, -0.015)), { s: 'matt', c: '#ffffff' }); an(F.box(0.34, 0.045, 0.1).rotateZ(-s * 0.16).rotateY(s * 0.4).translate(s * 0.26, 0.29, 0.62), { s: 'holz', c: '#c8743a', c2: '#6a2a2a' }); an(F.kugel(0.07, b.n(3, 2)).scale(1.1, 0.7, 0.4).rotateY(s * 0.62).translate(s * 0.4, -0.05, 0.5), { s: 'matt', c: '#ff7a8a', c2: '#ff5a7a' }); }
        an(F.zyl(0.12, 0.12, 0.05, n).rotateX(1.571).translate(0, -0.1, 0.61), { s: 'holz', c: '#a84a3a', c2: '#5a1a3a' }); an(F.box(0.24, 0.17, 0.05).translate(0, -0.27, 0.605), { s: 'holz', c: '#a84a3a', c2: '#5a1a3a' }); an(F.kugel(0.022, 1).translate(0.07, -0.18, 0.665), GOLD);
        // Schal im Fahrtwind
        an(F.reif(0.62, 0.062, n).scale(1, 1.1, 1).translate(0, -0.5 + 0.1, 0), { s: 'stoff', c: '#2ac8d8', c2: '#2a5ae0' }); b.teil(doppelt(flaeche(b.n(18, 8), 2, (u, v) => [0.42 + 0.16 * Math.sin(u * 5), -0.42 + 0.1 * Math.sin(u * 7) - 0.12 * u + (v - 0.5) * 0.2, -0.5 - u * 0.72])), { s: 'stoff', c: '#2ac8d8', c2: '#2a5ae0', um: { art: 'wiege', t: 3, amp: 0.13, ax: v3(0, 1, 0.4), piv: v3(0.4, -0.4, -0.5) } });
        mit(() => {
          // Häuser auf den Schultern und auf dem Dach
          const HF = ['#fff0d0', '#ffc8a0', '#c8f0e0', '#ffd0e8', '#d0dcff'], DF = ['#2a8ae8', '#ff8a2a', '#8a3ae0', '#2ab88a', '#e8385a'];
          ([[0.62, 0.35, 0.24], [0.6, 2.5, 0.26], [0.66, 3.9, 0.23], [0.58, 5.3, 0.27], [0.95, 1.2, 0.2], [0.92, 3.1, 0.21], [0.98, 4.7, 0.18], [1.12, 0.2, 0.15]] as const).forEach(([y, a, g], i) => giebel(b, steht(dachort(y, a).add(v3(-Math.cos(a) * 0.09, -0.1, -Math.sin(a) * 0.09)), v3(Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3), -a + 1.571), HF[i % 5]!, DF[i % 5]!, g, g * 1.05, g * 1.05));
          for (const [a, y, h] of [[2.9, 0.08, 0.75], [0.15, 0.02, 0.6]] as const) { const m = steht(v3(Math.cos(a) * 0.76, y - 0.3, Math.sin(a) * 0.76), v3(Math.cos(a) * 0.12, 1, Math.sin(a) * 0.12), 0.4); hochhaus(b, m, 0.24, h, a > 1 ? '#5a4ad0' : '#d04a8a', 2, a > 1 ? '#ffb02a' : '#3ac8e8'); b.teil(F.kegel(0.16, 0.24, 8).rotateX(3.1416).applyMatrix4(m), { s: 'holz', c: '#c8743a', c2: '#6a2a2a' }); }
          // Koffer auf dem Rücken
          for (const [x, y, w, h, c, c2] of [[0, -0.22, 0.52, 0.36, '#c86a3a', '#7a2a3a'], [0.03, 0.15, 0.38, 0.22, '#3a9ad8', '#2a3aa8']] as const) { b.teil(F.box(w, h, 0.2).translate(x, y, -0.76), { s: 'matt', c, c2 }); for (const s of [1, -1]) b.teil(F.box(0.04, h + 0.02, 0.215).translate(x + s * w * 0.3, y - 0.01, -0.76), GOLD); } b.teil(F.reif(0.07, 0.016, 12).rotateX(1.571).translate(0.03, 0.39, -0.76), GOLD);
          // Wanderstab mit Laterne
          const st = [v3(-0.66, -0.35, 0.32), v3(-0.72, 0.25, 0.55), v3(-0.66, 0.72, 0.86), v3(-0.52, 0.82, 1.12), v3(-0.42, 0.66, 1.2)]; b.teil(schlauch(st, () => 0.028, b.n(22, 9), 6), { s: 'holz', c: '#c8743a', c2: '#6a2a2a' });
        });
        const la: Um = { art: 'wiege', t: G * 2, amp: 0.2, ax: v3(1, 0, 0), piv: v3(-0.42, 0.66, 1.2) }; b.teil(F.zyl(0.008, 0.008, 0.12, 4).translate(-0.42, 0.55, 1.2), { ...GOLD, um: la }); b.teil(F.zyl(0.075, 0.095, 0.17, 6).translate(-0.42, 0.36, 1.2), { ...WARM, um: la }); for (const y of [0.33, 0.52]) b.teil(F.zyl(0.11, 0.09, 0.035, 6).translate(-0.42, y, 1.2), { s: 'glanz', c: '#3a2a8a', um: la });
        // Rauch bleibt zurück, dazu ein paar mitgenommene Pflastersteine
        const ka = dachort(0.98, 5.6); an(F.box(0.13, 0.42, 0.13).translate(ka.x, ka.y - 0.1, ka.z), { s: 'matt', c: '#ff8a6a', c2: '#a03a5a' }); for (let i = 0; i < 5; i++) b.teil(F.kugel(0.075 + i * 0.022, b.n(3, 2)).translate(ka.x + 0.05 * Math.sin(i * 2), ka.y + 0.38 + i * 0.05, ka.z - i * 0.085), { s: 'matt', c: '#fff4f8', c2: '#c8b0f0', um: { art: 'schweb', t: 1.4, ph: -i * 0.7, amp: 0.04 } });
        for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.28 + 0.12 * (i % 5); b.teil(F.knolle(1, (v) => 0.85 + 0.15 * Math.sin(v.x * 5 + i), true).scale(0.13, 0.055, 0.12).translate(Math.cos(a) * r, -1.62 + 0.03 * (i % 3), Math.sin(a) * r * 1.1), { s: 'fels', c: '#9a8af0', c2: '#4a3ab0', um: { art: 'schweb', t: 1.2, ph: i, amp: 0.03 } }); }
        b.funken({ n: 34, c: '#ffd86a', c2: '#ffb0e0', art: 'glueh', size: 1.3, r: 1.35 });
      },
    },
  },
});
