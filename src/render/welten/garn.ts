import * as THREE from 'three';
import { type Anstrich, type Bau, F, familie, fuege, type G, kreis, v3 } from './kit';
import { ast, flaeche, glatt, hin, rund } from './wald';

type V = ReturnType<typeof v3>;
const PI2 = Math.PI * 2;
/** Garnwicklung: vier Lagen laufen um verschiedene Achsen; k = Lage, d = Abstand quer zum Faden, f = Rundung des Fadens */
const WICKEL = `float d1=dot(p,vec3(.8,.6,0.)),d2=dot(p,vec3(-.36,.48,.8)),d3=dot(p,vec3(.48,-.64,.6)),d4=dot(p,vec3(-.28,0.,.96)); float k=abs(d1)<.25?1.:abs(d2)<.3?2.:abs(d3)<.36?3.:4.; float d=k<1.5?d1:k<2.5?d2:k<3.5?d3:d4; float f=abs(sin(d*40.));`;
/** Knopf in der x-z-Ebene: Scheibe mit vier Löchern und dickem Rand, Radius 1 */
const knopf = (b: Bau, a: Anstrich, stell: (g: G) => G): void => {
  const s = new THREE.Shape(kreis(0.84, b.n(48, 18)).map(([x, y]) => new THREE.Vector2(x, y))); for (const [x, y] of [[1, 1], [-1, 1], [-1, -1], [1, -1]] as const) s.holes.push(new THREE.Path(kreis(0.145, b.n(18, 8)).map(([q, w]) => new THREE.Vector2(q + x * 0.27, w + y * 0.27))));
  b.teil(stell(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }).translate(0, 0, -0.06).rotateX(-Math.PI / 2)), a);
  b.teil(stell(F.dreh(glatt([[0.7, -0.06], [0.76, -0.11], [0.9, -0.15], [1.0, -0.06], [0.99, 0.09], [0.88, 0.17], [0.76, 0.12], [0.7, 0.06]], b.n(20, 8)), b.n(56, 20))), a);
};
/** Nadel entlang +y, Spitze unten bei 0, Länge 1 */
const nadel = (b: Bau, d = 0.03): G => fuege(F.dreh([[0, 0], [d * 0.7, 0.16], [d, 0.4], [d, 0.82], [d * 1.25, 0.9]], b.n(9, 5)), F.reif(d * 1.6, d * 0.62, b.n(14, 7)).rotateX(Math.PI / 2).scale(1, 1.9, 1).translate(0, 0.95, 0));
/** Filzblatt des Kelchs auf dem Nadelkissen */
const kelch = (b: Bau): G => flaeche(4, b.n(8, 4), (u, w) => { const x = 2 * u - 1, B = 0.13 * (1 - w) ** 0.6 * (0.7 + 0.9 * w); return v3(0.02 + 0.56 * w, 0.1 - 0.2 * w * w + 0.03 * Math.sin(w * 3), x * B); }, true);

/** Garn: Wicklung, Flicken, Zwirn, Samt und Bildteppich. boden2 = Gestricktes rund um die Hochachse, Reihen im Wechsel der beiden Farben des Teils */
export default familie({
  hoehe: `if(v<1.5||v>10.5){ ${WICKEL} return .034*sqrt(f)+.012*(4.-k); } if(v<2.5) return .004*n3(p*5.); if(v<3.5){ vec2 g=abs(fract(p.xz*2.1+.5)-.5); return .006*sin(p.x*95.)*sin(p.z*95.)-.02*smoothstep(.42,.5,max(g.x,g.y)); }
    if(v<4.5) return .008*sin(p.x*70.)*sin(p.y*70.)*sin(p.z*70.); if(v<5.5) return .02*sqrt(abs(sin(p.y*46.+.5*sin(atan(p.z,p.x)))));  if(v<6.5) return .012*n3(p*34.); if(v<7.5) return .004*sin((p.x+p.y+p.z)*60.);
    if(v<8.5){ vec3 c=p*4.2; return .05*sqrt(abs(sin(length(fract(c)-.5)*17.+atan(p.y,p.x)*2.))); } if(v<9.5) return .01*sin(p.x*110.)*sin((p.y-p.z)*110.); return .03*n3(p*vec3(14.));`,
  boden: `if(v<1.5||v>10.5){ ${WICKEL} vec3 c=k<1.5?uA:k<2.5?uB:k<3.5?uC:uD; float fa=n3(p*31.+k*7.); base=c*(.5+.55*sqrt(f))*(.86+.24*fa); base=mix(base,c*1.12+.06,smoothstep(.86,1.,f)*.45); em=c*pow(1.-nv,2.5)*.25; gl=.05; }
    else if(v<2.5){ float w=f3(p*2.4+vec3(0.,2.,1.)); base=mix(uB,uA,smoothstep(.32,.62,w)); base=mix(base,uC,smoothstep(.0,.06,.05-abs(w-.5))*.8); em=base*.1; gl=1.; }
    else if(v<3.5){ vec2 q2=p.xz*2.1+.5,i=floor(q2)+(p.y<0.?17.:0.),g=fract(q2); float h=h21(i+3.),m=h21(i+11.); vec3 c1=h<.25?uA:h<.5?uB:h<.75?uC:uD,c2=mix(c1,vec3(1.,.97,.9),.72); float pt; if(m<.25){ vec2 z=fract(g*4.)-.5; pt=1.-smoothstep(.2,.27,length(z)); } else if(m<.5) pt=smoothstep(.42,.5,abs(fract((g.x+g.y)*3.)-.5)*2.); else if(m<.75){ vec2 z=step(.5,fract(g*3.)); pt=.5*(z.x+z.y); } else pt=smoothstep(.62,.68,n3(vec3(g*5.,h*9.)));
      base=mix(c1,c2,pt*.85); vec2 e=abs(g-.5); float ma=max(e.x,e.y),lo=e.x>e.y?g.y:g.x; base*=1.-.45*smoothstep(.46,.5,ma); float na=(1.-smoothstep(.012,.022,abs(ma-.43)))*step(.45,fract(lo*9.)); base=mix(base,vec3(1.,.98,.85),na); gl=.04; }
    else if(v<4.5){ float h=f3(p*2.6); base=mix(uB,uA,smoothstep(.3,.65,h)); base=mix(base,uC,smoothstep(.6,.72,n3(p*3.3+5.))*.8); base=mix(base,vec3(1.),smoothstep(.5,.8,-p.y+.3*h)*.6); base*=.9+.12*sin(p.x*70.)*sin(p.y*70.)*sin(p.z*70.); gl=.05; }
    else if(v<5.5){ float t=clamp(p.y*.62+.5+.03*sin(atan(p.z,p.x)),0.,.999)*4.; vec3 c=t<1.?mix(uD,uC,smoothstep(.6,1.,t)):t<2.?mix(uC,uB,smoothstep(.6,1.,t-1.)):mix(uB,uA,smoothstep(.4,1.,t-2.)); float f=abs(sin(p.y*46.+.5*sin(atan(p.z,p.x)))); base=c*(.55+.55*sqrt(f)); em=c*pow(f,6.)*.12; gl=.45; }
    else if(v<6.5){ float a=atan(p.z,p.x); base=mix(uB,uA,smoothstep(.1,.75,n3(p*34.)*.5+.3+.25*p.y)); float na=1.-smoothstep(.02,.05,abs(sin(a*4.))*length(p.xz)); base=mix(base,uC,na*step(.5,fract(p.y*7.))*.9); em=uA*pow(1.-nv,2.)*.35; gl=.05; }
    else if(v<7.5){ vec3 w=vor(p*4.3); float t=1.-smoothstep(.2,.25,w.x); base=mix(uB,uA,clamp(.55+.6*(p.y+.2)+.25*sin(p.x*9.),0.,1.)); base=mix(base,uC,t); em=uA*pow(1.-nv,2.)*.25; gl=.75; }
    else if(v<8.5){ vec3 c=p*4.2; float f=abs(sin(length(fract(c)-.5)*17.+atan(p.y,p.x)*2.)); base=mix(uB,uA,sqrt(f)); base*=.92+.16*n3(p*25.); em=uA*pow(1.-nv,2.)*.22; gl=.02; }
    else if(v<9.5){ float y=p.y-p.z*.75,x=p.x; vec3 s=mix(uC,uB,smoothstep(-.35,.1,y)); s=mix(s,uA,smoothstep(.0,.62,y)); float so=length(vec2(x+.12,y+.02)); s=mix(s,vec3(1.,.93,.55),1.-smoothstep(.2,.215,so)); em=vec3(1.,.8,.35)*(1.-smoothstep(.1,.5,so))*.35; float st=step(.93,h21(floor(vec2(x,y)*17.)))*smoothstep(.15,.4,y); em+=vec3(1.,.95,.8)*st;
      float b1=-.2+.16*abs(fract(x*1.3+.2)-.5)*2.,b2=-.42+.2*abs(fract(x*.9+.6)-.5)*2.; s=mix(s,mix(uA,uB,.45),1.-smoothstep(b1,b1+.012,y)); s=mix(s,uA*.75,1.-smoothstep(b2,b2+.012,y)); float se=1.-smoothstep(-.52,-.5,y); vec3 m=mix(uD*.45,uD,.5+.5*sin(y*42.+sin(x*7.)*1.4)); m=mix(m,vec3(1.,.85,.5),(1.-smoothstep(.05,.24,abs(x+.12+.04*sin(y*30.))))*.65); s=mix(s,m,se); float we=sin(x*110.)*sin((p.y-p.z)*110.); base=s*(.9+.16*we); em*=1.-se; em+=base*.18; gl=.12; }
    else { float a=atan(p.z,p.x)*.159+.5+p.y*.15; vec3 c=.56+.44*cos(6.28318*(a*2.+vec3(.0,.36,.62))); c=mix(c,c*c*1.25,.6); float w=n3(p*17.),f=n3(p*vec3(46.)); base=c*(.72+.4*f); em=c*(.1+.55*smoothstep(.55,.9,sin(a*18.85-uT*1.1))*.5)+vec3(1.,.95,.85)*smoothstep(.83,.9,w)*.6; gl=.12; }`,
  boden2: `float a=atan(p.z,p.x)*.15915*38.,t=p.y*8.6; float x=abs(fract(a)-.5)*2.,y=fract(t+x*.62),f=sqrt(max(sin(3.1416*x)*sin(3.1416*y),0.)); float ro=floor(t+x*.62); base=mix(vC,vD,step(3.5,mod(ro,6.))); base*=.5+.62*f; base*=.9+.18*n3(p*37.); em=base*pow(1.-nv,2.)*.35; gl=.03;
    float h=f*.022; vec3 dx=dFdx(vW),dy=dFdy(vW),r1=cross(dy,n),r2=cross(n,dx); float d0=dot(dx,r1); n=normalize(abs(d0)*n-sign(d0)*(dFdx(h)*r1+dFdy(h)*r2));`,
  welten: {
    wollknaeuel: {
      f: ['#ff7a8a', '#ff9a6a', '#ff5a9a', '#ffb87a'], v: 1, bau: (b) => {
        b.neig = 0.2; b.tempo = 0.26; b.koerper(() => 0.96, 16);
        // einzelne Fäden liegen obenauf
        const C = ['#ff8a9a', '#ffaa7a', '#ff6aa8', '#ffc88a']; for (let i = 0; i < 15; i++) { const ax = v3(Math.sin(i * 2.4), Math.cos(i * 1.7), Math.sin(i * 4.1 + 1)).normalize(), q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), ax), h = 0.13 * Math.sin(i * 3.3); b.teil(F.reif(Math.sqrt(0.98 - h * h) * 0.985, 0.036, b.n(56, 22)).translate(0, h, 0).applyQuaternion(q), { s: 'stoff', c: C[i % 4]!, c2: C[(i + 1) % 4]! }); }
        // Stricknadeln und loser Faden
        for (const [r, k] of [[0.62, 0.15], [-0.55, -0.12]] as const) { const g = (x: G): G => x.rotateZ(r).translate(k, 0.1, 0.12 * Math.sign(r)); b.teil(g(F.dreh([[0, -1.62], [0.05, -1.42], [0.056, -1.2], [0.056, 1.3]], b.n(10, 6))), { s: 'glanz', c: '#6ae0e8', c2: '#e0ffff' }); b.teil(g(F.kugel(0.13, b.n(5, 2)).translate(0, 1.36, 0)), { s: 'glanz', c: '#ffe06a', c2: '#ff9a4a' }); }
        b.teil(ast([v3(0.3, -0.92, 0.2), v3(0.75, -1.0, 0.55), v3(1.15, -0.85, 0.35), v3(1.3, -1.1, -0.1), v3(1.02, -1.32, -0.25), v3(0.85, -1.12, -0.05), v3(1.1, -0.98, 0.1), v3(1.5, -1.12, 0.05)], 0.036, b.n(60, 24), b.n(7, 4)), { s: 'stoff', c: '#ff8a9a', c2: '#ff5a8a' });
        b.funken({ n: 18, c: '#ffd0c0', c2: '#fff0b0', art: 'glueh', size: 1.2, r: 1.2 });
      },
    },
    knopfmond: {
      f: ['#5ad8e0', '#2a8ad8', '#e8fff8', '#ffffff'], v: 2, bau: (b) => {
        b.neig = 0.16; b.kipp = 0.95; b.tempo = 0.24; knopf(b, { s: 'boden' }, (g) => g.scale(1.22, 1.5, 1.22));
        b.teil(F.reif(0.99, 0.022, b.n(56, 22)).translate(0, 0.215, 0), { s: 'metall', c: '#fff0b8', c2: '#ffb04a' });
        // Kreuzstich hält den Knopf
        const q = 0.33; for (const [x, z, h] of [[1, 1, 0.2], [1, -1, 0.26]] as const) for (const d of [-0.055, 0.0, 0.055]) { const e = v3(d * -z, 0, d * x).multiplyScalar(0.8); b.teil(ast([v3(-x * q, -0.3, -z * q).add(e), v3(-x * q * 0.95, 0.05, -z * q * 0.95).add(e), v3(-x * q * 0.6, h, -z * q * 0.6).add(e), v3(x * q * 0.6, h, z * q * 0.6).add(e), v3(x * q * 0.95, 0.05, z * q * 0.95).add(e), v3(x * q, -0.3, z * q).add(e)], 0.04, b.n(20, 9), b.n(7, 4)), { s: 'stoff', c: '#ff8a4a', c2: '#ffd05a' }); }
        b.teil(ast([v3(q, -0.28, q), v3(0.1, -0.42, 0.1), v3(-0.5, -0.4, 0.3), v3(-1.1, -0.3, 0.75), v3(-1.42, 0.05, 0.62), v3(-1.36, 0.36, 0.1)], 0.032, b.n(36, 14), b.n(7, 4)), { s: 'stoff', c: '#ff8a4a', c2: '#ffd05a' }); b.teil(F.stelle(nadel(b, 0.034).scale(0.85, 0.85, 0.85).translate(0, -0.8, 0), v3(-1.36, 0.42, 0.05), v3(0.1, -1, 0.75)), { s: 'metall', c: '#f0f8ff', c2: '#a8c0f0' });
        // kleine Knöpfe kreisen
        for (const [r, s, ph, c, c2] of [[1.52, 0.2, 0.4, '#ff6a9a', '#ffd0e0'], [1.55, 0.15, 2.7, '#ffd04a', '#fff4b0'], [1.5, 0.12, 4.4, '#a88aff', '#e8e0ff']] as const) knopf(b, { s: 'glanz', c, c2, um: { art: 'dreh', t: 0.4, ph } }, (g) => g.scale(s, s * 1.5, s).rotateZ(0.5).translate(r, 0.02, 0));
        b.funken({ n: 20, c: '#ffffff', c2: '#a8f8ff', art: 'glueh', size: 1.4, r: 1.2 });
      },
    },
    flickenkissen: {
      f: ['#ff7a7a', '#5ac8d8', '#ffc84a', '#9a8aff'], v: 3, bau: (b) => {
        b.neig = 0.18; b.kipp = 0.62; b.tempo = 0.22; const k = b.n(30, 12), S = 1.08, rand = (x: number, z: number): V => v3(x * S * (0.86 + 0.14 * z * z), 0, z * S * (0.86 + 0.14 * x * x)), blatt = (o: number): G => flaeche(k, k, (u, w) => { const x = (2 * u - 1) * o, z = 2 * w - 1, p = rand(x, z), d = 0.13 * Math.exp(-(x * x + z * z) * 14); p.y = o * (0.5 * (Math.max(0, 1 - x * x) * Math.max(0, 1 - z * z)) ** 0.42 - d); return p; });
        b.teil(blatt(1), { s: 'boden' }); b.teil(blatt(-1), { s: 'boden' });
        const um: V[] = []; for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]] as const) for (let i = 0; i < 7; i++) um.push(rand(ax + ((bx - ax) * i) / 7, az + ((bz - az) * i) / 7)); b.teil(ast(um, 0.05, b.n(110, 40), b.n(7, 4), true), { s: 'stoff', c: '#fff0c8', c2: '#ffb86a' });
        // Quasten an den Ecken, Knopf in der Mitte
        for (const [x, z] of [[1, 1], [-1, 1], [-1, -1], [1, -1]] as const) { const o = v3(x * S, 0, z * S), d = v3(x, 0.1, z), t = (g: G): G => F.stelle(g, o, d); b.teil(t(F.kugel(0.095, b.n(4, 2)).translate(0, 0.07, 0)), { s: 'stoff', c: '#ffd86a', c2: '#ff9a4a' }); b.teil(t(F.reif(0.07, 0.026, b.n(14, 7)).translate(0, 0.15, 0)), { s: 'metall', c: '#fff0b0', c2: '#ffb04a' }); for (let i = 0; i < b.n(18, 8); i++) { const a = i * 2.4, r = 0.07 * Math.sqrt((i % 9) / 9); b.teil(t(ast([v3(Math.cos(a) * r * 0.6, 0.13, Math.sin(a) * r * 0.6), v3(Math.cos(a) * r * 1.5, 0.27, Math.sin(a) * r * 1.5), v3(Math.cos(a) * r * 1.8, 0.4, Math.sin(a) * r * 1.8)], 0.017, 3, 4)), { s: 'matt', c: i % 2 ? '#ffd86a' : '#ff9a5a', c2: '#e86a4a' }); } }
        for (const y of [0.37, -0.37]) b.teil(F.kugel(0.13, b.n(5, 2)).scale(1, 0.45, 1).translate(0, y, 0), { s: 'glanz', c: '#fff0c8', c2: '#ffb06a' });
        // der Mond schläft Probe
        const mo = { art: 'puls', t: 1.1, amp: 0.035, piv: v3(0.42, 0.55, 0.3) } as const, m = (g: G): G => g.rotateZ(0.5).rotateX(-0.5).translate(0.42, 0.72, 0.3); b.teil(m(ast(Array.from({ length: 11 }, (_, i) => { const a = 0.95 + i * 0.438; return v3(Math.cos(a) * 0.29, Math.sin(a) * 0.29, 0); }), (t) => 0.135 * Math.sin(Math.PI * t) ** 0.85 + 0.003, b.n(26, 11), b.n(12, 6))), { s: 'stoff', c: '#fff08a', c2: '#ffd84a', glow: 0.35, um: mo });
        for (const s of [1, -1]) b.teil(m(ast([v3(-0.27, 0.07, s * 0.125), v3(-0.225, 0.035, s * 0.135), v3(-0.18, 0.06, s * 0.115)], 0.014, 5, 4)), { s: 'matt', c: '#6a3a5a', c2: '#6a3a5a', um: mo });
        b.teil(m(F.kegel(0.15, 0.34, b.n(14, 7)).rotateZ(-0.35).translate(0.19, 0.27, 0)), { s: 'stoff', c: '#6a8aff', c2: '#a8c8ff', um: mo }); b.teil(m(F.kugel(0.06, b.n(3, 1)).translate(0.31, 0.6, 0)), { s: 'matt', c: '#ffffff', c2: '#e0e8ff', um: mo });
        b.funken({ n: 22, c: '#fff0a0', c2: '#c8d8ff', art: 'steig', size: 1.3, r: 1.2 });
      },
    },
    bommelmuetze: {
      f: ['#7ad8ff', '#3a8ae0', '#a8f0e8', '#ffffff'], v: 4, bau: (b) => {
        b.neig = 0.16; b.kipp = 0.08; b.tempo = 0.24; const g0 = (g: G): G => g.translate(0, -0.42, 0); b.teil(g0(F.kugel(0.84, b.n(13, 6))), { s: 'boden' });
        // Gesicht unter dem Umschlag
        for (const x of [-1, 1]) { b.teil(g0(F.kugel(0.1, b.n(4, 2)).scale(0.85, 1.1, 0.5).translate(x * 0.27, 0.03, 0.775)), { s: 'glanz', c: '#2a1c48', c2: '#6a4ac0' }); b.teil(g0(F.kugel(0.03, 1).translate(x * 0.27 - 0.03, 0.07, 0.83)), { s: 'licht', c: '#ffffff' }); b.teil(g0(F.kugel(0.12, b.n(3, 1)).scale(1, 0.65, 0.35).translate(x * 0.45, -0.15, 0.69)), { s: 'stoff', c: '#ff9ab8', c2: '#ff8aa8' }); } b.teil(g0(F.kugel(0.075, b.n(3, 1)).translate(0, -0.08, 0.85)), { s: 'stoff', c: '#ff7a7a', c2: '#ff9a8a' }); b.teil(g0(ast([v3(-0.1, -0.2, 0.805), v3(0, -0.245, 0.81), v3(0.1, -0.2, 0.805)], 0.018, 6, 5)), { s: 'matt', c: '#2a3a78', c2: '#2a3a78' });
        // Mütze mit Rippen, Umschlag und Bommel
        const mu = (g: G): G => g.rotateZ(-0.1).translate(0.02, -0.08, 0); b.teil(mu(flaeche(b.n(66, 26), b.n(20, 8), (u, w) => { const a = w * 1.5; return rund(u * PI2, 0.93 * Math.cos(a) ** 0.75 * (1 + 0.025 * Math.sin(u * PI2 * 19)), 0.12 + 0.98 * Math.sin(a)); })), { s: 'boden2', c: '#ff5a6a', c2: '#fff4e8' });
        b.teil(mu(flaeche(b.n(66, 28), b.n(12, 6), (u, w) => { const a = -w * PI2; return rund(u * PI2, 0.9 + (0.115 + 0.02 * Math.sin(u * PI2 * 24)) * Math.cos(a), 0.12 - 0.19 * Math.sin(a)); })), { s: 'stoff', c: '#fff4e8', c2: '#ffd8c8' });
        b.teil(mu(F.kugel(0.26, b.n(5, 2)).translate(0, 1.26, 0)), { s: 'laub', c: '#fff8f0', c2: '#ffb8b8' }); b.orte(b.n(150, 50), () => true, 0.4).forEach((d, i) => { b.teil(mu(F.stelle(F.kegel(0.045, 0.2 + 0.05 * Math.sin(i * 7), b.gross ? 5 : 3), d.clone().multiplyScalar(0.2).add(v3(0, 1.26, 0)), d)), { s: 'matt', c: i % 3 ? '#fffaf4' : '#ffc0c0', c2: '#ff9aa8' }); });
        // Schal mit Fransen
        b.teil(flaeche(b.n(66, 26), b.n(12, 6), (u, w) => { const a = w * PI2, q = 0.06 * Math.sin(u * PI2 * 2); return rund(u * PI2, 0.6 + 0.16 * Math.cos(a), -1.08 + q + 0.17 * Math.sin(a)); }), { s: 'boden2', c: '#ffc83a', c2: '#ff7a4a' });
        const wi = { art: 'wiege', t: 1.3, amp: 0.1, piv: v3(0.4, -1.05, 0.5), ax: v3(0.4, 0, 1) } as const, band = (u: number, w: number): V => v3(0.42 + 0.75 * w, -1.02 - 0.3 * Math.sin(w * 2.6) - 0.05 * w, 0.62 + 0.25 * Math.sin(w * 3.2)).add(v3(0.06 * (2 * u - 1), 0.17 * (2 * u - 1), 0)); b.teil(flaeche(4, b.n(16, 7), band, true), { s: 'stoff', c: '#ffc83a', c2: '#ff7a4a', um: wi }); for (let i = 0; i < 6; i++) { const p = band(i / 5, 1); b.teil(ast([p, p.clone().add(v3(0.09, -0.01, 0.02)), p.clone().add(v3(0.18, -0.05, 0.05))], 0.02, 3, 4), { s: 'matt', c: '#fff0b0', c2: '#ff9a4a', um: wi }); }
        b.funken({ n: 40, c: '#ffffff', c2: '#c8f0ff', art: 'fall', size: 1.2, r: 1.25 });
      },
    },
    zwirnrolle: {
      f: ['#ff6ab0', '#ffb04a', '#5ae0a8', '#5a8aff'], v: 5, bau: (b) => {
        b.neig = 0.34; b.kipp = 0.3; b.tempo = 0.3; const k = b.n(48, 18), H = { s: 'holz', c: '#ffd8a0', c2: '#b86a48' } as const;
        b.teil(F.dreh(glatt([[0.6, -0.78], [0.72, -0.72], [0.8, -0.4], [0.83, 0], [0.8, 0.4], [0.72, 0.72], [0.6, 0.78]], b.n(24, 10)), k), { s: 'boden' });
        for (const s of [1, -1]) { const g = F.dreh(glatt([[0.16, 0.7], [0.55, 0.74], [0.98, 0.78], [1.08, 0.88], [1.04, 0.99], [0.8, 1.03], [0.3, 1.04], [0.17, 1.0], [0.16, 0.7]], b.n(28, 11)), k); b.teil(s > 0 ? g : g.rotateX(Math.PI), H); b.teil(F.reif(0.82, 0.026, k).translate(0, s * 1.03, 0), { s: 'matt', c: '#ff8a6a', c2: '#d84a6a' }); }
        b.teil(F.zyl(0.17, 0.17, 1.9, b.n(14, 7)).translate(0, -0.95, 0), { s: 'fels', c: '#7a4048', c2: '#3a1c38' });
        // Nadel zieht den Faden in weitem Bogen um die Rolle
        const um = { art: 'dreh', t: -0.22 } as const, bo = (a: number): V => rund(a, 0.83 + 0.52 * Math.min(1, a / 1.6) ** 0.8 + 0.05 * Math.sin(a * 5), 0.3 - 0.13 * a + 0.12 * Math.sin(a * 2.2)); b.teil(ast(Array.from({ length: 22 }, (_, i) => bo((i / 21) * 4.4)), 0.026, b.n(90, 32), b.n(6, 4)), { s: 'licht', c: '#ff5aa8', c2: '#ffa04a', glow: 0.3, um });
        const e = bo(4.4), d = v3(-Math.sin(4.4), -0.1, Math.cos(4.4)); b.teil(F.stelle(nadel(b, 0.036).rotateX(Math.PI).translate(0, 0.95, 0), e, d), { s: 'metall', c: '#ffffff', c2: '#a8c0ff', um });
        for (const [a, c] of [[0.8, '#5ae0e8'], [2.9, '#ffe05a'], [4.9, '#ff7ab0']] as const) knopf(b, { s: 'glanz', c, c2: '#ffffff' }, (g) => g.scale(0.13, 0.2, 0.13).translate(Math.cos(a) * 0.55, 1.05, Math.sin(a) * 0.55));
        b.funken({ n: 22, c: '#ffd0a0', c2: '#ffa8e0', art: 'glueh', size: 1.3, r: 1.2 });
      },
    },
    nadelkissen: {
      f: ['#ff5a5a', '#b81a4a', '#ffd86a', '#ffffff'], v: 6, bau: (b) => {
        b.neig = 0.18; b.kipp = 0.22; b.tempo = 0.26; const R = (v: V): number => { const a = Math.atan2(v.z, v.x), q = Math.sqrt(Math.max(0, 1 - v.y * v.y)); return 0.98 * (1 - 0.1 * (1 - Math.abs(Math.sin(a * 4)) ** 0.6) * q) * (1 - 0.3 * Math.abs(v.y) ** 3); }; b.rad = R; b.teil(F.knolle(b.n(18, 8), R), { s: 'boden' });
        for (let i = 0; i < 8; i++) b.teil(kelch(b).rotateY(i * 0.7854).translate(0, 0.62, 0), { s: 'stoff', c: '#6ad86a', c2: '#a8f07a' }); b.teil(ast([v3(0, 0.62, 0), v3(0.02, 0.85, 0), v3(0.1, 1.02, 0)], 0.06, 6, 7), { s: 'stoff', c: '#4ab85a', c2: '#8ae06a' });
        // Stecknadeln mit bunten Köpfen
        const C: [string, string][] = [['#ffe04a', '#fff8c0'], ['#4ad8f0', '#e0fcff'], ['#ffffff', '#d8e0ff'], ['#8aff9a', '#e8ffe0'], ['#c08aff', '#f0e0ff'], ['#ff9ad0', '#ffe8f4']]; b.orte(52, (v) => v.y > -0.72 && Math.abs(v.y + 0.12) > 0.17 && v.y < 0.86, 0.4).forEach((d, i) => { const l = 0.42 + 0.18 * Math.sin(i * 2.7), c = C[i % 6]!, r = 0.07 + 0.02 * (i % 3), k = 0.25 * Math.sin(i * 3); b.teil(b.auf(F.zyl(0.012, 0.012, l, b.gross ? 5 : 3), d, 1, 0.1, 0, k), { s: 'metall', c: '#f0f4ff', c2: '#a0b0e0' }); b.teil(b.auf(F.kugel(r, b.n(3, 1)).translate(0, l, 0), d, 1, 0.1, 0, k), { s: 'glanz', c: c[0], c2: c[1] }); });
        // Maßband um den Bauch
        b.teil(flaeche(b.n(70, 28), 2, (u, w) => { const a = u * PI2; return rund(a, 0.985 + 0.012 * Math.sin(a * 3), -0.12 + 0.2 * (w - 0.5) + 0.04 * Math.sin(a)); }, true), { s: 'matt', c: '#ffe86a', c2: '#ffb83a' }); const st = b.n(48, 24); for (let i = 0; i < st; i++) { const a = (i / st) * PI2; b.teil(F.box(0.014, i % 4 ? 0.06 : 0.11, 0.014).rotateY(Math.PI / 2 - a).translate(Math.cos(a) * (0.99 + 0.012 * Math.sin(a * 3)), -0.205 + 0.04 * Math.sin(a), Math.sin(a) * (0.99 + 0.012 * Math.sin(a * 3))), { s: 'matt', c: '#5a2a5a', c2: '#5a2a5a' }); }
        b.teil(flaeche(3, b.n(16, 7), (u, w) => v3(0.62 + 0.55 * w + 0.12 * Math.sin(w * 5), -0.1 - 0.85 * w ** 1.3 + (u - 0.5) * 0.2, 0.77 - 0.1 * w + 0.12 * Math.sin(w * 6)), true), { s: 'matt', c: '#ffe86a', c2: '#ffb83a' });
        b.mond(F.dreh(glatt([[0, -1.2], [0.5, -0.8], [0.95, 0.1], [0.75, 0.75], [0, 0.85]], b.n(12, 6)), b.n(16, 8)), { s: 'stoff', c: '#ff6a7a', c2: '#ffb0a0' }, { r: 1.45, size: 0.15, t: 0.5, neig: 0.35 }); b.funken({ n: 18, c: '#ffffff', c2: '#ffe08a', art: 'glueh', size: 1.5, r: 1.35 });
      },
    },
    schleife: {
      f: ['#ff7ac8', '#c83ab8', '#fff0f8', '#ffd86a'], v: 7, bau: (b) => {
        b.neig = 0.1; b.kipp = 0.1; b.tempo = 0.3; const GOLD = { s: 'licht', c: '#ffc04a', c2: '#ff8a4a', glow: 0.15 } as const;
        const band = (f: (u: number, w: number) => V, n: number, um?: Anstrich['um']): void => { b.teil(flaeche(b.n(8, 3), b.n(n, 10), f, true), { s: 'boden', um }); for (const u of [0, 1]) b.teil(ast(Array.from({ length: 16 }, (_, i) => f(u, i / 15)), 0.021, b.n(n, 12), b.gross ? 5 : 3), { ...GOLD, um }); };
        for (const s of [-1, 1]) {
          const p = v3(0, 0.25, 0), um = { art: 'wiege', t: 1.1, amp: 0.05 * s, piv: p } as const;
          // große Schlaufe: von der Mitte hinaus, herum und zurück
          for (const [L, hub, br, dy, ph] of [[1.42, 0.56, 0.44, 0.1, 0], [0.98, 0.36, 0.34, -0.12, 0.8]] as const) band((u, w) => { const a = w * PI2, q = Math.abs(Math.sin(a / 2)) ** 0.8, B = 0.13 + br * q; return v3(s * (0.06 + L * 0.55 * Math.max(0, 1 - Math.cos(a)) ** 0.85), 0.25 + dy * q * 1.8 + hub * Math.sin(a) * (0.35 + 0.65 * q) + 0.05 * Math.sin(u * 5 + ph) * q, (2 * u - 1) * B + (ph ? 0.12 * s * q : 0)); }, 40, um);
          // Enden wehen
          const ende = { art: 'wiege', t: 1.2, amp: 0.1, ph: s, piv: p, ax: v3(0, 0, 1) } as const; band((u, w) => { const x = 2 * u - 1, B = 0.13 + 0.2 * w; return v3(s * (0.05 + 0.85 * w ** 1.15 + 0.12 * Math.sin(w * 6)), 0.18 - 1.5 * w + (Math.abs(x) - 0.5) * -0.32 * w ** 6, x * B * 0.75 + 0.2 * Math.sin(w * 5.5 + s)).add(v3(s * x * B * 0.55, 0, 0)); }, 26, ende);
        }
        b.teil(F.knolle(b.n(9, 4), (v) => 0.29 * (1 + 0.1 * Math.sin(Math.atan2(v.z, v.x) * 5) * (1 - v.y * v.y))).scale(0.9, 1.15, 1.05).translate(0, 0.25, 0), { s: 'boden' }); for (const y of [0.05, 0.45]) b.teil(F.reif(0.24, 0.026, b.n(26, 12)).translate(0, y, 0), GOLD);
        // Glöckchen am Knoten
        const gl = { art: 'wiege', t: 1.7, amp: 0.2, piv: v3(0, -0.05, 0), ax: v3(0.2, 0, 1) } as const; b.teil(ast([v3(0, 0, 0), v3(0.01, -0.2, 0), v3(0, -0.38, 0)], 0.018, 5, 5), { s: 'stoff', c: '#ffe08a', c2: '#ff9a4a', um: gl }); b.teil(F.kugel(0.2, b.n(7, 3)).translate(0, -0.55, 0), { s: 'metall', c: '#ffe88a', c2: '#ff9a3a', um: gl }); b.teil(F.reif(0.2, 0.025, b.n(24, 11)).translate(0, -0.55, 0), { s: 'metall', c: '#fff8d0', c2: '#ffb84a', um: gl }); b.teil(fuege(F.box(0.04, 0.05, 0.42).translate(0, -0.77, 0), F.kugel(0.05, 1).translate(0, -0.68, 0.17), F.kugel(0.05, 1).translate(0, -0.68, -0.17)), { s: 'matt', c: '#5a2a48', c2: '#3a1a38', um: gl });
        b.mond(F.stern(5, 0.5, 0.35), { s: 'licht', c: '#ffd04a', c2: '#ff9a3a' }, { r: 1.5, size: 0.11, t: 0.6, neig: 0.5 }); b.mond(F.stern(5, 0.5, 0.35), { s: 'licht', c: '#ff8ad8', c2: '#c84aff' }, { r: 1.4, size: 0.08, t: -0.5, neig: -0.5, ph: 2 }); b.funken({ n: 36, c: '#ffd0f0', c2: '#ffe8a0', art: 'glueh', size: 1.5, r: 1.3 });
      },
    },
    wollschaf: {
      f: ['#fff8ec', '#d8a8e0', '#ffc0d8', '#ffffff'], v: 8, bau: (b) => {
        b.neig = 0.08; b.kipp = 0.14; b.tempo = 0.26; const dun = { s: 'stoff', c: '#7a5ac8', c2: '#6a4ab0' } as const, R = (v: V): number => 0.7 / Math.sqrt(v.x * v.x * 1.1 + v.y * v.y * 1.15 + v.z * v.z * 0.72); b.rad = R; b.teil(F.knolle(b.n(9, 4), R), { s: 'boden' });
        // der Pelz besteht aus kleinen Wollknäueln
        b.orte(46, () => true, 0.2).forEach((d, i) => { const r = 0.21 + 0.05 * Math.sin(i * 2.9), o = b.punkt(d, 0.02); b.teil(F.kugel(r, b.n(6, 2)).translate(o.x, o.y, o.z), { s: 'boden' }); const q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), v3(Math.sin(i * 3), Math.cos(i * 5), Math.sin(i * 7 + 1)).normalize()); if (b.gross) for (const h of [-0.3, 0.05, 0.4]) b.teil(F.reif(r * Math.sqrt(1.02 - h * h), 0.018, 18).translate(0, h * r, 0).applyQuaternion(q).translate(o.x, o.y, o.z), { s: 'matt', c: ['#ffd8ec', '#fff4d8', '#e0e8ff', '#ffe0d0'][i % 4]!, c2: '#e8a8d8' }); });
        // Kopf mit Wollschopf
        const ko = (g: G): G => g.translate(0, 0.32, 0.98); b.teil(ko(F.kugel(0.34, b.n(8, 4)).scale(0.86, 1.08, 0.95)), dun); b.teil(ko(F.kugel(0.2, b.n(6, 3)).scale(1.05, 0.78, 0.9).translate(0, -0.17, 0.21)), { s: 'stoff', c: '#a88af0', c2: '#9a7ae0' }); for (const x of [-1, 1]) {
          b.teil(ko(ast([v3(x * 0.2, 0.08, 0), v3(x * 0.42, 0.1, 0), v3(x * 0.6, -0.04, 0.03)], (t) => 0.05 + 0.09 * Math.sin(Math.min(1, t * 0.95 + 0.05) * Math.PI) - 0.03 * t, b.n(10, 5), b.n(9, 5))), dun); b.teil(ko(F.kugel(0.075, b.n(4, 2)).scale(1, 1.15, 0.5).translate(x * 0.125, 0.06, 0.295)), { s: 'glanz', c: '#ffffff', c2: '#e0e8ff' }); b.teil(ko(F.kugel(0.044, b.n(3, 1)).scale(1, 1.15, 0.5).translate(x * 0.118, 0.055, 0.33)), { s: 'glanz', c: '#1f1438', c2: '#5a3aa0' }); b.teil(ko(F.kugel(0.02, 1).translate(x * 0.05, -0.12, 0.385)), { s: 'matt', c: '#3a2068', c2: '#3a2068' }); b.teil(ko(F.kugel(0.055, b.n(2, 1)).scale(1, 0.6, 0.4).translate(x * 0.2, -0.1, 0.28)), { s: 'matt', c: '#ff8ac8', c2: '#ff8ac8', glow: 0.2 });
          // Ringelsocken
          for (const z of [0.4, -0.45]) { b.teil(F.zyl(0.085, 0.095, 0.5, b.n(12, 6)).translate(x * 0.32, -1.02, z), dun); for (let i = 0; i < 3; i++) b.teil(F.reif(0.1, 0.034, b.n(16, 8)).translate(x * 0.32, -0.98 + i * 0.075, z), { s: 'stoff', c: ['#ff6a9a', '#ffe06a', '#5ad8e0'][i]!, c2: ['#ff9ab8', '#fff0a0', '#a8f0f0'][i]! }); b.teil(F.kugel(0.115, b.n(4, 2)).scale(1, 0.6, 1.2).translate(x * 0.32, -1.03, z + 0.03), { s: 'stoff', c: '#ff6a9a', c2: '#ff9ab8' }); }
        }
        for (const [x, y, z, r] of [[0, 0.33, -0.04, 0.17], [0.15, 0.27, -0.03, 0.13], [-0.15, 0.27, -0.03, 0.13], [0, 0.28, 0.13, 0.12]] as const) b.teil(ko(F.kugel(r, b.n(5, 2)).translate(x, y, z)), { s: 'boden' });
        b.teil(ko(ast([v3(-0.06, -0.225, 0.375), v3(0, -0.25, 0.385), v3(0.06, -0.225, 0.375)], 0.011, 5, 4)), { s: 'matt', c: '#3a2068', c2: '#3a2068' });
        // Halsband mit Glöckchen, Stricknadeln im Rücken
        b.teil(F.reif(0.29, 0.05, b.n(30, 12)).rotateX(0.9).translate(0, 0.08, 0.86), { s: 'stoff', c: '#ff5a7a', c2: '#ffb04a' }); b.teil(F.kugel(0.09, b.n(4, 2)).translate(0, -0.17, 1.08), { s: 'licht', c: '#ffd04a', c2: '#ff9a3a', um: { art: 'wiege', t: 1.8, amp: 0.25, piv: v3(0, 0, 1.05), ax: v3(0, 0, 1) } });
        for (const [x, r] of [[0.16, -0.5], [-0.16, 0.5]] as const) { const g = (q: G): G => q.rotateZ(r).rotateX(-0.25).translate(-x * 1.4, 0.35, -0.2); b.teil(g(F.zyl(0.03, 0.03, 1.15, b.n(9, 5))), { s: 'glanz', c: '#5ae0e8', c2: '#e0ffff' }); b.teil(g(F.kugel(0.085, b.n(4, 2)).translate(0, 1.18, 0)), { s: 'glanz', c: '#ffd04a', c2: '#fff4b0' }); }
        // ein Faden läuft weg und schwebt als Ring um das Schaf
        b.teil(ast(Array.from({ length: 26 }, (_, i) => { const a = (i / 25) * 5.6 + 4.4; return rund(a, 1.05 + 0.4 * Math.min(1, i / 7), -0.1 + 0.18 * Math.sin(a * 3) + 0.02 * i); }), 0.026, b.n(110, 38), b.n(6, 4)), { s: 'licht', c: '#ff8ac8', c2: '#ffb84a', glow: 0.35, um: { art: 'schweb', t: 0.9, amp: 0.05 } }); b.mond(F.kugel(1, b.n(5, 2)), { s: 'stoff', c: '#ff8ac8', c2: '#ffb87a' }, { r: 1.5, size: 0.14, t: 0.4, neig: 0.15 });
        b.funken({ n: 34, c: '#ffe0f4', c2: '#fff0b0', art: 'steig', size: 1.3, r: 1.3 });
      },
    },
    himmelsweber: {
      f: ['#5a3ad8', '#ff6aa0', '#ffc04a', '#3ac0e8'], v: 9, bau: (b) => {
        b.neig = 0.06; b.kipp = 0.12; b.tempo = 0.2; const H = { s: 'holz', c: '#ffc890', c2: '#8a4048' } as const, GO = { s: 'metall', c: '#fff0b0', c2: '#ffb04a' } as const, z = b.n(14, 7);
        // Rahmen
        for (const x of [-1, 1]) { b.teil(F.dreh(glatt([[0, -1.3], [0.15, -1.28], [0.1, -1.1], [0.085, -0.5], [0.12, 0], [0.085, 0.5], [0.09, 1.15], [0.13, 1.25], [0.07, 1.36], [0, 1.38]], b.n(28, 12)), z).translate(x * 1.02, 0, 0), H); b.teil(F.kugel(0.13, b.n(5, 2)).translate(x * 1.02, 1.48, 0), { s: 'licht', c: x > 0 ? '#ffc84a' : '#9ab0ff', c2: x > 0 ? '#ff7a3a' : '#5a5aff', glow: 0.8 }); b.teil(F.stab(0.07, 0.75).rotateX(Math.PI / 2).translate(x * 1.02, -1.28, 0), H); for (const y of [-0.85, 1.02]) b.teil(F.reif(0.115, 0.03, z).translate(x * 1.02, y, 0), GO); }
        b.teil(F.zyl(0.095, 0.095, 2.3, z).translate(0, -1.15, 0).rotateZ(Math.PI / 2).translate(0, 1.0, 0), H); b.teil(F.zyl(0.075, 0.075, 2.2, z).translate(0, -1.1, 0).rotateZ(Math.PI / 2).translate(0, -0.78, -0.03), H); for (const x of [-1.17, 1.17]) b.teil(F.kugel(0.11, b.n(4, 2)).translate(x, 1.0, 0), GO);
        // Kettfäden, oben noch frei
        const K = b.n(30, 13); for (let i = 0; i < K; i++) { const x = -0.8 + (1.6 * i) / (K - 1); b.teil(F.zyl(0.0085, 0.0085, 0.68, b.gross ? 4 : 3).translate(x, 0.32, 0), { s: 'licht', c: i % 2 ? '#ffd88a' : '#ffa8d0', c2: '#ff8a9a', glow: 0.4 }); }
        // Bildteppich: hängt im Rahmen und fließt nach vorn heraus
        const tuch = (u: number, w: number): V => { const x = 2 * u - 1, s = w * 2.35; if (s < 1.0) return v3(x * 0.84, 0.4 - s, 0.012 * Math.sin(x * 7)); const q = s - 1.0; return v3(x * (0.84 + 0.12 * q), -0.6 - 0.42 * Math.sin(Math.min(1.571, q * 1.75)) + 0.09 * Math.sin(q * 6.5) * q, 0.98 * q - 0.24 * Math.sin(Math.min(Math.PI, q * 2.4)) * 0.6 + 0.04 * x * Math.sin(q * 5)); };
        b.teil(flaeche(b.n(26, 10), b.n(56, 20), (u, w) => tuch(u, 1 - w), true), { s: 'boden' }); for (const u of [0, 1]) b.teil(ast(Array.from({ length: 24 }, (_, i) => tuch(u, i / 23)), 0.026, b.n(56, 20), b.gross ? 6 : 4), { s: 'licht', c: '#ffc04a', c2: '#ff8a4a', glow: 0.1 });
        for (let i = 0; i < b.n(26, 11); i++) { const p = tuch(i / (b.n(26, 11) - 1), 1); b.teil(ast([p, p.clone().add(v3(0, -0.05, 0.1)), p.clone().add(v3(0.01 * Math.sin(i), -0.14, 0.17))], 0.014, 3, 4), { s: 'matt', c: i % 2 ? '#ffe0a0' : '#8ae0ff', c2: '#ff9a6a' }); }
        // Schiffchen aus Licht fährt hin und her
        const um = { art: 'schweb', t: 1.2, amp: 0.55, ax: v3(1, 0, 0) } as const; b.teil(F.kugel(1, b.n(6, 3)).scale(0.24, 0.06, 0.08).translate(0, 0.52, 0.09), { s: 'licht', c: '#ffe88a', c2: '#ff9a3a', glow: 1, um }); b.teil(F.zyl(0.018, 0.018, 1.7, 5).translate(0, -0.85, 0).rotateZ(Math.PI / 2).translate(0, 0.43, 0.02), { s: 'licht', c: '#ffd04a', c2: '#ff7a9a', glow: 0.8 });
        // Garnknäuel in den Farben des Bildes
        for (const [x, y, zz, r, c, c2] of [[-1.12, -1.13, 0.5, 0.2, '#6a4af0', '#9a8aff'], [1.15, -1.15, 0.42, 0.18, '#ff6aa0', '#ffb0d0'], [1.02, -1.16, -0.42, 0.18, '#ffc04a', '#fff0a0'], [-1.0, -1.18, -0.42, 0.16, '#3ac0e8', '#b0f0ff']] as const) { b.teil(F.kugel(r, b.n(6, 3)).translate(x, y, zz), { s: 'stoff', c, c2: c }); for (let i = 0; i < 5; i++) b.teil(F.reif(r * 1.0, 0.019, b.n(20, 9)).rotateX(i * 0.63).rotateZ(i * 1.9).translate(x, y, zz), { s: 'matt', c: c2, c2: c }); }
        // Sterne steigen aus den offenen Fäden
        for (let i = 0; i < 7; i++) b.teil(F.stern(5, 0.48, 0.3).scale(0.075, 0.075, 0.075).rotateY(i).translate(-0.75 + i * 0.25, 1.28 + 0.13 * Math.sin(i * 2.3), 0.12 * Math.cos(i * 3)), { s: 'licht', c: '#ffd84a', c2: '#ffa04a', um: { art: 'schweb', t: 1.3, amp: 0.07, ph: i * 1.3 } });
        b.funken({ n: 54, c: '#ffe08a', c2: '#c8a8ff', art: 'steig', size: 1.3, r: 1.25 });
      },
    },
    weltenknoten: {
      f: ['#ffd04a', '#ff5aa0', '#5a7aff', '#ffffff'], v: 10, bau: (b) => {
        b.neig = 0.16; b.kipp = 0.82; b.tempo = 0.3; const kn = (t: number): V => v3((Math.sin(t) + 2 * Math.sin(2 * t)) * 0.45, -Math.sin(3 * t) * 0.36, (Math.cos(t) - 2 * Math.cos(2 * t)) * 0.45);
        // Kleeblattknoten als dreifach gedrehtes Seil
        const N = b.n(210, 84), M = b.n(150, 72), rahmen = (t: number): [V, V, V, V] => { const o = kn(t), T = kn(t + 0.01).sub(kn(t - 0.01)).normalize(), n = v3(0, 1, 0).addScaledVector(T, -T.y).normalize(); return [o, n, T.clone().cross(n), T]; }, seil = (r: number, ph: number, w: number): V[] => Array.from({ length: M }, (_, i) => { const t = (i / M) * PI2, [o, n, q] = rahmen(t), a = t * w + ph; return o.addScaledVector(n, Math.cos(a) * r).addScaledVector(q, Math.sin(a) * r); });
        for (let k = 0; k < 3; k++) b.teil(ast(seil(0.125, (k * PI2) / 3, 12), 0.125, N, b.n(9, 5), true), { s: 'boden' });
        // goldener Leuchtfaden in jeder Rille
        for (let k = 0; k < 3; k++) b.teil(ast(seil(0.222, (k * PI2) / 3 + PI2 / 6, 12), 0.02, N, b.gross ? 4 : 3, true), { s: 'licht', c: '#ffc84a', c2: '#ff9a3a', glow: 0.5 });
        // Perlenringe an den Bögen
        for (let i = 0; i < 6; i++) { const [o, , , T] = rahmen((i / 6) * PI2 + 0.26); b.teil(F.stelle(F.dreh(glatt([[0.27, -0.1], [0.34, -0.07], [0.35, 0], [0.34, 0.07], [0.27, 0.1]], b.n(8, 4)), b.n(26, 12)), o, T), { s: 'metall', c: '#fff0b8', c2: '#ffa84a' }); for (let j = 0; j < 6; j++) b.teil(F.stelle(F.kugel(0.04, b.n(2, 0)).translate(Math.cos(j * 1.047) * 0.35, 0, Math.sin(j * 1.047) * 0.35), o, T), { s: 'licht', c: ['#ff6aa8', '#6ae8ff', '#fff08a'][i % 3]!, c2: '#ffffff' }); }
        // Sonne aus Garn in der Mitte
        const um = { art: 'dreh', t: 0.6 } as const; b.teil(F.kugel(0.25, b.n(8, 3)), { s: 'licht', c: '#ffd04a', c2: '#ff8a2a', glow: 0.7, um }); for (let i = 0; i < 7; i++) b.teil(F.reif(0.255, 0.024, b.n(28, 12)).rotateX(i * 0.45).rotateZ(i * 1.3), { s: 'matt', c: '#ffe88a', c2: '#ff9a3a', glow: 0.4, um });
        // Sternchen fahren außen herum
        for (let i = 0; i < 9; i++) b.teil(F.stern(5, 0.46, 0.3).scale(0.085, 0.085, 0.085).rotateX(-0.8).translate(1.52, 0.1 * Math.sin(i * 2), 0), { s: 'licht', c: i % 2 ? '#ffe06a' : '#8ae8ff', c2: i % 2 ? '#ff9a4a' : '#6a8aff', um: { art: 'dreh', t: 0.28, ph: i * 0.698 } });
        b.ring({ c: '#ffe8a8', c2: '#ff7ac8', art: 'fein', r0: 1.6, r1: 1.86, neig: 0, dreh: 0, alpha: 0.8 }); b.funken({ n: 90, c: '#fff0b0', c2: '#ffa8f0', art: 'kreis', size: 1.4, r: 1.2 });
      },
    },
    schnurrknaeuel: {
      f: ['#ffb03a', '#ff7a5a', '#ffd06a', '#ff5a7a'], v: 11, bau: (b) => {
        b.neig = 0.1; b.kipp = 0.12; b.tempo = 0.2; const Y = -0.55, K = { s: 'boden2', c: '#8a7aff', c2: '#c0b0ff' } as const, HE = { s: 'stoff', c: '#f0e8ff', c2: '#d8c8ff' } as const;
        b.teil(F.kugel(0.86, b.n(15, 6)).translate(0, Y, 0), { s: 'boden' }); for (let i = 0; i < 9; i++) { const q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), v3(Math.sin(i * 2.4), Math.cos(i * 1.9), Math.sin(i * 4.1 + 1)).normalize()), h = 0.12 * Math.sin(i * 3.3); b.teil(F.reif(Math.sqrt(0.76 - h * h), 0.034, b.n(50, 20)).translate(0, h, 0).applyQuaternion(q).translate(0, Y, 0), { s: 'stoff', c: ['#ffc04a', '#ff8a6a', '#ff6a8a'][i % 3]!, c2: '#ffb05a' }); }
        // Körper liegt bäuchlings auf dem Knäuel
        const at = { art: 'puls', t: 1.5, amp: 0.02, piv: v3(0, 0.2, 0) } as const; b.teil(ast([v3(0, 0.34, -0.72), v3(0, 0.5, -0.42), v3(0, 0.56, 0), v3(0, 0.52, 0.36)], (t) => 0.42 * Math.sin((0.13 + t * 0.7) * Math.PI) ** 0.6, b.n(22, 9), b.n(26, 12)), { ...K, um: at });
        const ko = (g: G): G => g.translate(0, 0.82, 0.58); b.teil(ko(F.kugel(0.43, b.n(10, 5)).scale(1.12, 0.92, 0.95)), { ...K, um: at });
        for (const x of [-1, 1]) {
          b.teil(ko(hin(F.kegel(0.19, 0.36, b.n(12, 6)).scale(1, 1, 0.6), x * 0.28, 0.24, 0, -0.05, 0, -x * 0.3)), { ...K, um: at }); b.teil(ko(hin(F.kegel(0.115, 0.23, b.n(10, 5)).scale(1, 1, 0.4), x * 0.285, 0.27, 0.075, -0.1, 0, -x * 0.3)), { s: 'stoff', c: '#ffa8c8', c2: '#ff90b8', um: at });
          b.teil(ko(F.kugel(0.135, b.n(6, 3)).scale(0.95, 1.1, 0.5).translate(x * 0.19, 0.03, 0.36)), { s: 'glanz', c: '#d8ff6a', c2: '#fff8a0', glow: 0.25, um: at }); b.teil(ko(F.kugel(0.085, b.n(5, 2)).scale(0.72, 1.15, 0.5).translate(x * 0.18, 0.03, 0.408)), { s: 'glanz', c: '#1a1238', c2: '#4a3a90', um: at }); b.teil(ko(F.kugel(0.03, 1).translate(x * 0.18 - 0.035, 0.085, 0.455)), { s: 'licht', c: '#ffffff', um: at });
          b.teil(ko(F.kugel(0.115, b.n(4, 2)).scale(1.05, 0.8, 0.7).translate(x * 0.085, -0.17, 0.36)), { ...HE, um: at }); for (let i = 0; i < 3; i++) b.teil(ko(ast([v3(x * 0.14, -0.16 + i * 0.025, 0.42), v3(x * 0.4, -0.2 + i * 0.07, 0.42), v3(x * 0.6, -0.24 + i * 0.11, 0.34)], 0.0085, 5, 3)), { s: 'matt', c: '#ffffff', c2: '#e8e0ff', um: at });
          // Vorderpfoten umarmen das Knäuel, Hinterpfoten hängen
          const pf = { art: 'wiege', t: 1.8, amp: 0.1, ph: x, piv: v3(x * 0.3, 0.4, 0.5), ax: v3(1, 0, 0) } as const; b.teil(ast([v3(x * 0.26, 0.45, 0.4), v3(x * 0.42, 0.3, 0.72), v3(x * 0.4, 0.0, 0.9), v3(x * 0.34, -0.26, 0.92)], (t) => 0.15 - 0.03 * t, b.n(12, 5), b.n(12, 6)), { ...K, um: pf }); b.teil(F.kugel(0.15, b.n(5, 2)).scale(1, 0.95, 0.85).translate(x * 0.34, -0.31, 0.93), { ...HE, um: pf });
          b.teil(F.kugel(0.24, b.n(6, 3)).scale(0.75, 1, 1.1).translate(x * 0.36, 0.3, -0.5), K); b.teil(F.kugel(0.13, b.n(4, 2)).scale(0.9, 0.8, 1.3).translate(x * 0.44, 0.09, -0.4), HE);
        }
        b.teil(ko(F.kugel(0.048, b.n(3, 1)).scale(1.2, 0.85, 0.8).translate(0, -0.09, 0.44)), { s: 'glanz', c: '#ff7aa8', c2: '#ffd0e0', um: at });
        // Schwanz und der Faden, der alles verrät
        b.teil(ast([v3(0, 0.36, -0.78), v3(0.08, 0.3, -1.12), v3(0.3, 0.55, -1.3), v3(0.28, 0.95, -1.18), v3(0.02, 1.12, -1.12), v3(-0.12, 0.98, -1.1)], (t) => 0.12 - 0.03 * t, b.n(26, 10), b.n(12, 6)), { ...K, um: { art: 'wiege', t: 1.2, amp: 0.16, piv: v3(0, 0.36, -0.75), ax: v3(0, 0, 1) } });
        b.teil(ast([v3(0.7, -0.35, 0.45), v3(1.0, 0.1, 0.55), v3(0.8, 0.75, 0.7), v3(0.5, 1.12, 0.62), v3(0.32, 1.26, 0.5), v3(0.12, 1.24, 0.72), v3(-0.3, 1.18, 0.78), v3(-0.62, 0.95, 0.6), v3(-0.95, 0.5, 0.5), v3(-1.1, -0.1, 0.4), v3(-1.0, -0.75, 0.62), v3(-0.6, -1.2, 0.72), v3(-0.75, -1.42, 0.4), v3(-1.1, -1.3, 0.3), v3(-1.0, -1.1, 0.5)], 0.034, b.n(100, 38), b.n(7, 4)), { s: 'licht', c: '#ff8a4a', c2: '#ff5a7a', glow: 0.25 });
        // Maus aus Stoff kreist außer Reichweite
        const mu = { art: 'dreh', t: 0.55 } as const, mg = (g: G): G => g.translate(1.38, 0.5, 0); b.teil(mg(F.knolle(b.n(6, 3), (v) => 0.15 * (1 - 0.3 * Math.max(0, -v.z))).scale(0.9, 0.8, 1.45)), { s: 'stoff', c: '#ffe8d0', c2: '#ffd0b0', um: mu }); b.teil(mg(fuege(...[-1, 1].map((x) => F.kugel(0.07, b.n(3, 1)).scale(1, 1, 0.4).translate(x * 0.09, 0.1, -0.06)))), { s: 'stoff', c: '#ffb0c0', c2: '#ff9ab0', um: mu }); b.teil(mg(ast([v3(0, 0, 0.2), v3(0.05, 0.08, 0.36), v3(-0.05, 0.02, 0.5)], 0.018, 7, 4)), { s: 'matt', c: '#ff9ab0', c2: '#ff9ab0', um: mu }); b.teil(mg(fuege(...[-1, 1].map((x) => F.kugel(0.02, 1).translate(x * 0.055, 0.03, -0.165)))), { s: 'glanz', c: '#2a1438', c2: '#2a1438', um: mu });
        b.funken({ n: 34, c: '#ffe0a0', c2: '#c8b8ff', art: 'glueh', size: 1.3, r: 1.25 });
      },
    },
  },
});
