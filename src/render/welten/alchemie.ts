import * as THREE from 'three';
import { doppelt, F, familie, type G, v3, vnoise } from './kit';
import { auge, type Bauer, haut, stell, weich, wurst } from './suess';

type V = THREE.Vector3;
/** Zahl in glow wählt den Stoff in boden2: Glas (Normalfall), Trank, Flamme, Sternenglas */
const TRANK = 0.1, FEUER = 0.2, STERNGLAS = 0.3;
const GOLD = { s: 'metall', c: '#ffd070', c2: '#c0702a' } as const, KUPFER = { s: 'metall', c: '#ff9a6a', c2: '#b0503a' } as const;
/** Tropfenprofil, Spitze oben */
export const tropfen = (r: number, h: number, n: number): [number, number][] => Array.from({ length: n + 1 }, (_, i) => [i % n ? Math.sin(Math.PI * (i / n) ** 0.55) * r : 0, (i / n) * h]);
/** züngelnde Flamme, steht auf y = 0 */
export const flamme = (b: Bauer, x: number, y: number, z: number, r: number, h: number, c: string, c2: string, ph: number): void => { b.teil(F.dreh(tropfen(r, h, b.n(8, 5)), b.n(12, 6)).applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0.18, 0, 0, 0)).rotateY(ph * 2).translate(x, y, z), { s: 'boden2', glow: FEUER, c, c2, um: { art: 'puls', t: 3.2, amp: 0.11, ph, piv: v3(x, y, z) } }); };

/** Alchemie: jede Welt ein eigenes Gerät, dazu Glas, Tränke und Flammen */
export default familie({
  hoehe: `if(v<1.5||v>4.5&&v<6.5||v>10.5) return 0.; if(v<2.5||v>6.5&&v<7.5) return .035*n3(p*9.); if(v<3.5) return .03*sin(p.y*34.+4.*n3(p*5.))*n3(p*3.); if(v<4.5) return .012*n3(p*20.); if(v<8.5) return .0; if(v<9.5) return .055*smoothstep(.0,.22,vor(p*10.5).y); return .015*n3(p*vec3(30.,6.,30.));`,
  boden: `if(v<1.5){ float h=p.y+.03*sin(p.x*9.+uT*1.5); vec3 w=vor(p*5.-vec3(0.,uT*.35,0.)); base=mix(uB,uA,smoothstep(-1.,-.2,h+.25*n3(p*3.+uT*.2))); base=mix(base,uC,smoothstep(-.3,-.12,h)); float bl=smoothstep(.2,.14,w.x)*step(.45,w.z); em=base*(.28+.3*nv)+uD*bl*.4; gl=1.; }
    else if(v<2.5){ base=mix(uB,uA,smoothstep(.2,.7,f3(p*4.))); float a=atan(p.z,p.x)*1.9099,b=(p.y+.12)/.17; vec2 c=vec2(fract(a)-.5,b); float id=floor(a),k=h11(id+3.),l=h11(id*2.+9.),li=min(abs(length((c-vec2(0.,(l-.5)*.9))*vec2(1.6,1.))-.25-.3*k),min(abs(c.x-(k-.5)*.4+c.y*(l-.5)*.6),abs(c.y-(k-.5)*1.2)+step(.5,l))); float ru=smoothstep(.13,.05,li)*smoothstep(.95,.8,abs(c.y))*smoothstep(.42,.36,abs(c.x)); em=uC*ru*(.75+.25*sin(uT*1.7+id)); base*=1.-.6*ru; gl=.75; me=.25; }
    else if(v<3.5){ float w=n3(vec3(p.x*3.,p.y*16.,p.z*3.)); base=mix(uB,uA,smoothstep(.15,.6,w)); base=mix(base,uC,smoothstep(.55,.95,p.y+.3*n3(p*6.))*.7); gl=.25; }
    else if(v<4.5){ float w=abs(f3(p*2.6)-.47); base=mix(uB,uA,smoothstep(.0,.1,w)); base=mix(base,uC,smoothstep(.016,.004,w)); em=uC*smoothstep(.03,.0,w)*.35; gl=.95; }
    else if(v<5.5){ vec3 V=normalize(cameraPosition-vW),R=reflect(-V,n); base=mix(uB,uA,smoothstep(-.5,.5,R.y+.25*sin(p.x*5.+uT*.6))); base=mix(base,uC,smoothstep(.1,.9,sin(R.x*5.+R.y*3.+p.y*3.+uT*.4))*.75); base=mix(base,uD,smoothstep(.5,1.,sin(R.z*6.-p.y*4.))*.6); em=base*.10; gl=1.; me=.45; }
    else if(v<6.5){ float s=f3(p*3.2),k=smoothstep(.86,.9,r); vec3 a,e=vec3(0.); if(p.x>0.&&p.z>0.){ float g=smoothstep(.13,.0,abs(s-.47)); a=mix(vec3(.42,.08,.10),uA,g*.8); e=uA*g*.8; gl=.3; } else if(p.x<0.&&p.z>0.){ float c=pow(1.-abs(2.*n3(p*5.+vec3(uT*.25,0.,0.))-1.),5.); a=mix(uB*.65,uB*1.25,s)+c*.35; e=uB*c*.3; gl=1.; } else if(p.x<0.){ a=mix(uC*.45,uC,smoothstep(.35,.6,s)); a=mix(a,vec3(.75,.45,.25),smoothstep(.56,.6,n3(p*4.))); gl=.1; } else { float c=smoothstep(.35,.65,f3(vec3(p.x*2.,p.y*7.,p.z*2.)+uT*.05)); a=mix(uD*.62,vec3(.95,.97,1.),c); gl=.3; }
      float st=.5+.5*sin(r*34.); vec3 i=(p.z>0.?(p.x>0.?uA:uB):(p.x>0.?uD:uC)); base=mix(mix(i*.55,i,st),a,k); em=mix(mix(i,vec3(1.,.95,.75),.4)*smoothstep(.75,.1,r)*.9,e,k); }
    else if(v<7.5){ float w=f3(p*3.); base=mix(uB,uA,smoothstep(.2,.7,n3(p*8.)*.5+.5*w)); base=mix(base,uC,smoothstep(.56,.68,w)*.6); gl=.9; me=.35; }
    else if(v<8.5){ float R=length(p.xz),a=atan(p.z,p.x),t=2.0944,s=a+uT*.12; float d=min(min(abs(R-1.21),abs(R-1.)),min(abs(R-.52),abs(R-.24))); vec2 b=mod(vec2(s,s+t*.5),t)-t*.5; vec2 dd=abs(R*cos(b)-.5); if(R<1.&&R>.24) d=min(d,min(dd.x,dd.y)); float c=a*4.4563-uT*.35,id=floor(c); vec2 g=vec2(fract(c)-.5,(R-1.105)/.105); float k=h11(mod(id,28.)+1.),l=h11(mod(id,28.)*3.+5.); float z=min(min(max(abs(g.x-(k-.5)*.4),abs(g.y)-.55),max(abs(g.y-(l-.5)),abs(g.x)-.3)),abs(length(g-vec2(.0,(k-l)*.5))-.2)); float ru=(1.-smoothstep(.03,.1,z))*step(abs(g.y),.8);
      float li=1.-smoothstep(.006,.022,d); li=max(li,ru)*step(.3,n.y+1.*step(1.3,R)); base=mix(uB,uC,smoothstep(.3,.7,f3(p*3.))); em=mix(uA,uD,smoothstep(.4,1.2,R))*(li*(.85+.2*sin(uT*2.+R*6.))+.16*exp(-d*14.)); base*=1.-.7*li; gl=.8; }
    else if(v<9.5){ vec3 w=vor(p*10.5); float k=smoothstep(-.35,.35,p.x+.2*sin(p.y*4.)); base=mix(uA,uB,k); base*=.72+.55*w.z; base=mix(base,uC,smoothstep(.16,.05,w.y)*.9); base=mix(base,mix(uB,vec3(1.,.62,.14)*(.75+.4*w.z),smoothstep(.0,.035,w.y)),1.-vC.r); em=uC*smoothstep(.93,1.,sin(p.x*3.+p.y*2.-uT*1.3))*.35; gl=.9; me=.18; }
    else if(v<10.5){ if(vC.r>.5){ float w=f3(p*5.+vec3(0.,-uT*.12,0.)); base=mix(uB,uA,smoothstep(.3,.5,w)); base=mix(base,uC,smoothstep(.5,.68,w)); em=base*.3+uC*pow(1.-nv,2.)*.4; gl=.2; } else { float w=n3(p*5.+vec3(uT*.1,0.,0.)); vec3 z=vor(p*13.); float s=smoothstep(.18,.06,z.x)*step(.4,z.z); base=mix(vec3(.28,.08,.75),uD,w); base=mix(base,vec3(1.,.4,.85),smoothstep(.55,.85,n3(p*7.+4.))*.7); em=base*.25+mix(uC,vec3(.6,.9,1.),fract(z.z*9.))*s*(.7+.4*sin(uT*2.5+z.z*50.)); gl=.4; } }
    else { vec3 c=p-vec3(0.,.0,0.); float h=f3(c*3.6+2.),l=smoothstep(.47,.49,h); base=mix(mix(uC*.6,uC,smoothstep(.3,.47,h)),mix(uB,uA,smoothstep(.5,.65,h)),l); base=mix(base,vec3(1.,.93,.65),smoothstep(.02,.0,abs(h-.48))); base=mix(base,vec3(1.),smoothstep(.42,.5,abs(c.y)+.1*h)); em=uC*(1.-l)*.12+vec3(1.,.8,.3)*l*step(.8,n3(p*34.))*smoothstep(.0,.4,-n.x)*.9; gl=1.-.8*l; }`,
  boden2: `int k=int(vS.y*10.+.5); glow=0.; vec3 V=normalize(cameraPosition-vW),R=reflect(-V,n); float f=1.-nv; if(k==0||k==3){ float s=smoothstep(.86,.9,dot(R,normalize(vec3(-.55,.55,.6))))+.6*smoothstep(.95,.97,dot(R,normalize(vec3(.7,-.35,.55)))); base=mix(vC,vD,f); em=vec3(.9,.97,1.)*s*.7+vD*f*f*.35; al=clamp(.10+.6*f*f+s*.6,0.,1.); gl=1.;
      if(k==3){ vec3 w=vor(p*7.); float st=smoothstep(.12,.04,w.x)*step(.3,w.z),ne=smoothstep(.4,.75,f3(p*2.+vec3(0.,uT*.05,0.))); em+=mix(vec3(1.,.9,.6),vec3(.7,.85,1.),fract(w.z*7.))*st*(.7+.4*sin(uT*2.+w.z*40.)); al=clamp(al+st+ne*.3,0.,1.); em+=mix(vec3(.6,.12,.95),vec3(.0,.6,1.),smoothstep(.3,.7,n3(p*2.)))*ne*1.5; } }
    else if(k==1){ vec3 w=vor(p*6.-vec3(0.,uT*.4,0.)); float b=smoothstep(.2,.14,w.x)*step(.5,w.z); base=mix(vD,vC,clamp(.25+.75*nv+.3*sin(p.y*8.+p.x*5.+uT),0.,1.)); em=vC*(.22+.35*b); gl=1.; }
    else { float w=n3(p*7.-vec3(0.,uT*2.2,0.)); base=mix(vD,vC,smoothstep(.3,1.05,nv*.8+w*.4)); em=vC*.22*smoothstep(.7,1.1,nv*.7+w*.5); glow=.75; gl=0.; al=clamp(.35+nv*1.3,0.,1.); }`,
  welten: {
    blubberkolben: {
      f: ['#7aff4a', '#0f9a5a', '#d8ff6a', '#f8ffc0'], v: 1, bau: (b) => {
        b.neig = 0.24; b.tempo = 0.3; const y0 = -0.42, R = 0.94, n = b.n(48, 22), ku = (r: number, von: number, bis: number, k: number): [number, number][] => Array.from({ length: k + 1 }, (_, i) => { const a = von + ((bis - von) * i) / k; return [Math.max(0, Math.sin(a) * r), y0 - Math.cos(a) * r]; });
        const fl = ku(R - 0.07, 0, 1.78, b.n(18, 8)), top = fl[fl.length - 1]!; b.teil(F.dreh([...fl, [top[0] * 0.5, top[1] + 0.02], [0, top[1]]], n), { s: 'boden' });
        for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.15 + 0.5 * b.z.next(), g = 0.05 + 0.07 * b.z.next(); b.teil(F.kugel(g, b.n(4, 2)).translate(Math.cos(a) * r, top[1] + 0.02 + g * 0.4, Math.sin(a) * r), { s: 'boden2', glow: TRANK, c: '#e8ff8a', c2: '#5ae84a', um: { art: 'puls', t: 1.8, amp: 0.25, ph: i * 1.3, piv: v3(Math.cos(a) * r, top[1], Math.sin(a) * r) } }); }
        for (let i = 0; i < 6; i++) b.teil(F.kugel(0.045 + 0.015 * (i % 3), b.n(3, 1)).translate(0.09 * Math.sin(i * 2), 0.05 + i * 0.17, 0.08 * Math.cos(i * 2.6)), { s: 'boden2', glow: TRANK, c: '#d8ff7a', c2: '#4ad84a', um: { art: 'schweb', t: 1.5, amp: 0.05, ph: i } });
        b.teil(F.zyl(0.15, 0.2, 0.26, b.n(16, 8)).translate(0, 1.02, 0), { s: 'holz', c: '#e8a86a', c2: '#a05a30' }).teil(F.reif(0.215, 0.045, b.n(28, 12)).translate(0, 0.52, 0), { s: 'stoff', c: '#ff5ab0', c2: '#c82a80' });
        // Anhänger mit Totenkopf-freiem Smiley
        b.teil(F.platte([[-0.17, 0.12], [0.17, 0.12], [0.17, -0.2], [0, -0.28], [-0.17, -0.2]], 0.03).rotateX(-0.42).rotateZ(-0.1).translate(0.08, 0.3, 0.52), { s: 'holz', c: '#ffe8b0', c2: '#d8a860' }); for (const x of [-0.055, 0.055]) b.teil(F.kugel(0.024, 1).translate(0.08 + x, 0.28, 0.555), { s: 'glanz', c: '#7a2a6a' }); b.teil(F.rohr([v3(0.02, 0.2, 0.585), v3(0.075, 0.165, 0.6), v3(0.13, 0.19, 0.585)], 0.011, 6, 5), { s: 'matt', c: '#7a2a6a' });
        b.teil(F.dreh([[0.42, -1.44], [0.62, -1.42], [0.56, -1.3], [0.42, -1.26]], n), { s: 'holz', c: '#c87a4a', c2: '#7a3a2a' });
        const pr: [number, number][] = [...ku(R, 0, 2.86, b.n(24, 10)), [0.2, 0.62], [0.2, 1.0], [0.29, 1.05], [0.29, 1.12], [0.22, 1.14]]; b.teil(F.dreh(pr, n), { s: 'boden2', c: '#c8fff0', c2: '#e8fff8' });
        b.funken({ n: 26, c: '#c8ff6a', c2: '#5affa0', art: 'steig', size: 1.1, r: 1.15 });
      },
    },
    brodelkessel: {
      f: ['#6a5a9a', '#2a2050', '#ffb03a', '#ff5ad0'], v: 2, bau: (b) => {
        b.neig = 0.12; b.kipp = 0.38; b.tempo = 0.25; const n = b.n(48, 20);
        b.teil(F.dreh([[0, -0.98], [0.42, -0.94], [0.8, -0.68], [1.0, -0.25], [0.98, 0.1], [0.82, 0.38], [0.78, 0.46], [0.94, 0.56], [0.97, 0.63], [0.9, 0.67], [0.8, 0.6]], n), { s: 'boden' });
        for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; b.teil(wurst([v3(0.55, -0.7, 0), v3(0.72, -0.98, 0), v3(0.68, -1.2, 0)], (t) => 0.15 - 0.06 * t, b.n(8, 4), b.n(10, 6)).rotateY(a), { s: 'boden' }).teil(F.kugel(0.13, 2).scale(1, 0.55, 1).translate(0.7, -1.2, 0).rotateY(a), GOLD); }
        for (const x of [-1, 1]) b.teil(F.reif(0.2, 0.045, b.n(24, 12)).rotateX(1.5708).rotateY(1.5708).translate(x * 1.03, 0.12, 0), { ...GOLD, um: { art: 'wiege', t: 1.3, amp: 0.15, ph: x, piv: v3(x * 1.03, 0.32, 0), ax: v3(1, 0, 0) } }).teil(F.kugel(0.09, 2).translate(x * 0.97, 0.32, 0), GOLD);
        // Sud: Schaumberg, der überläuft
        const T = { s: 'boden2', glow: TRANK, c: '#ff6ad8', c2: '#a02ad0' } as const; b.teil(F.kugel(0.84, b.n(10, 4)).scale(1, 0.24, 1).translate(0, 0.54, 0), T);
        for (let i = 0; i < b.n(26, 15); i++) { const r = 0.72 * Math.sqrt((i + 0.5) / 26), a = i * 2.4, g = 0.1 + 0.13 * b.z.next(), y = 0.72 - r * r * 0.12; b.teil(F.kugel(g, b.n(4, 1)).translate(Math.cos(a) * r, y, Math.sin(a) * r), { ...T, c: i % 4 ? '#ff7adc' : '#ffb8f0', um: { art: 'puls', t: 1.6, amp: 0.16, ph: i * 1.7, piv: v3(Math.cos(a) * r, y - 0.05, Math.sin(a) * r) } }); }
        for (const [a, l] of [[1.1, 0.6], [2, 0.38], [-0.4, 0.45], [3.6, 0.5], [4.7, 0.35]] as const) b.teil(wurst([v3(0.8, 0.66, 0), v3(0.98, 0.66, 0), v3(1.0, 0.45, 0), v3(0.98, 0.62 - l, 0)], (t) => 0.1 + 0.035 * Math.sin(t * 9) - (t > 0.95 ? 0.07 : 0), b.n(14, 7), b.n(10, 5)).rotateY(a), T);
        b.teil(F.rohr([v3(-0.2, 0.6, -0.2), v3(-0.42, 1.0, -0.3), v3(-0.68, 1.45, -0.42)], 0.05, b.n(10, 5), 7), { s: 'holz', c: '#e8a05a', c2: '#8a4a2a' });
        for (let i = 0; i < 5; i++) b.teil(F.kugel(0.07 + 0.03 * (i % 3), b.n(5, 2)).translate(0.35 * Math.sin(i * 2.1), 1.0 + i * 0.12, 0.3 * Math.cos(i * 2.7)), { ...T, c: '#ffc0f4', um: { art: 'schweb', t: 1.1, amp: 0.07, ph: i * 1.4 } });
        for (let i = 0; i < 9; i++) { const a = i * 0.698, r = 0.36 + 0.14 * (i % 2); flamme(b, Math.cos(a) * r, -1.32, Math.sin(a) * r, 0.15, 0.42 + 0.14 * (i % 3), '#a8f04a', '#0fb86a', i * 1.3); }
        b.teil(F.reif(0.72, 0.07, b.n(24, 12)).scale(1, 0.7, 1).translate(0, -1.33, 0), { s: 'fels', c: '#8a7ab0', c2: '#3a2a5a' }); b.funken({ n: 30, c: '#ff9af0', c2: '#c8ff7a', art: 'steig', size: 1.1, r: 1.2 });
      },
    },
    alraune: {
      f: ['#ffd8a0', '#c88a5a', '#d87ab0', '#6ae05a'], v: 3, bau: (b) => {
        b.neig = 0.1; b.kipp = 0.15; b.tempo = 0.2; const n = b.n(40, 18), Y = -0.05;
        b.teil(F.dreh([[0, -1.25], [0.5, -1.25], [0.6, -1.0], [0.74, -0.62], [0.72, -0.52], [0.85, -0.5], [0.87, -0.32], [0.8, -0.3], [0.74, -0.4], [0, -0.38]], n), { s: 'glanz', c: '#2ab8c8', c2: '#8af8f0' }); b.teil(F.reif(0.68, 0.035, n).translate(0, -0.85, 0), GOLD); for (let i = 0; i < 7; i++) b.teil(F.stern(4, 0.4, 0.05).scale(0.11, 0.11, 1).rotateX(0.2).translate(0, -0.68, 0.74).rotateY(i * 0.898), { s: 'licht', c: '#fff2a0', c2: '#ffb84a' });
        for (let i = 0; i < b.n(26, 14); i++) { const a = b.z.next() * 6.28, r = 0.35 + 0.36 * b.z.next(); b.teil(F.kugel(0.09, 1).translate(Math.cos(a) * r, -0.37, Math.sin(a) * r), { s: 'fels', c: '#8a5a4a', c2: '#4a2a3a' }); }
        // Wurzelkind
        b.teil(F.knolle(b.n(20, 8), weich([[0, -0.45, 0, 0.4], [0, 0.12, 0, 0.43], [0, 0.4, 0, 0.26]], 0.2)).translate(0, Y, 0), { s: 'boden' });
        for (const x of [-1, 1]) { const um = { art: 'wiege', t: 2.4, amp: 0.13, ph: x > 0 ? 0 : 3.14, piv: v3(x * 0.33, -0.12, 0), ax: v3(0, 0, 1) } as const; b.teil(wurst([v3(x * 0.28, -0.16, 0.02), v3(x * 0.58, -0.05, 0.08), v3(x * 0.72, 0.26, 0.1), v3(x * 0.8, 0.52, 0.06)], (t) => 0.13 - 0.085 * t, b.n(12, 6), b.n(10, 5)), { s: 'boden', um }); for (const [dx, dy] of [[0.1, 0.02], [-0.08, 0.16]] as const) b.teil(wurst([v3(x * 0.75, 0.36, 0.1), v3(x * (0.77 + dx), 0.48 + dy * 0.5, 0.1), v3(x * (0.78 + dx * 2), 0.58 + dy, 0.12)], (t) => 0.05 - 0.03 * t, b.n(6, 3), 5), { s: 'boden', um });
          auge(b, x * 0.17, Y + 0.2, 0.4, 0.075, '#3a1a2a'); b.teil(F.kugel(0.07, 2).scale(1, 0.65, 0.4).translate(x * 0.28, Y + 0.05, 0.36), { s: 'licht', c: '#ff8a8a', c2: '#ff6a7a' }); }
        b.teil(F.kugel(0.1, b.n(4, 2)).scale(0.85, 1.15, 0.5).translate(0, Y + 0.0, 0.415), { s: 'glanz', c: '#7a1a3a', c2: '#a83a5a' }).teil(F.kugel(0.055, 2).scale(1, 0.7, 0.5).translate(0, Y - 0.05, 0.445), { s: 'glanz', c: '#ff7a8a', c2: '#ff7a8a' });
        // Schopf
        for (let i = 0; i < 13; i++) { const a = i * 2.4, k = i < 6 ? 0.35 : 0.95, um = { art: 'wiege', t: 1.5, amp: 0.05, ph: i, piv: v3(0, 0.5, 0), ax: v3(1, 0, 0) } as const; b.teil(F.blatt(0.24, 0.35, b.n(5, 3)).scale(0.85 - 0.2 * k, 0.95 - 0.12 * k, 0.85).rotateX(k).rotateY(a).translate(0, 0.52, 0), { s: 'laub', c: i % 2 ? '#8af05a' : '#4ad86a', c2: '#138a5a', um }); }
        for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.4, x = Math.cos(a) * 0.34, z = Math.sin(a) * 0.34, y = 1.2 + 0.16 * (i % 2); b.teil(F.rohr([v3(x * 0.2, 0.55, z * 0.2), v3(x * 0.6, 0.9, z * 0.6), v3(x, y, z)], 0.018, b.n(6, 3), 5), { s: 'matt', c: '#5ae06a' }); for (let j = 0; j < 5; j++) b.teil(F.blatt(0.42, 0.2, b.n(2, 1)).scale(0.24, 0.24, 0.24).rotateX(0.85).rotateY(j * 1.257).translate(x, y, z), { s: 'licht', c: '#e88aff', c2: '#8a3ae0' }); b.teil(F.kugel(0.045, 2).translate(x, y + 0.03, z), { s: 'licht', c: '#fff08a', c2: '#ffc03a' }); }
        b.funken({ n: 22, c: '#fff08a', c2: '#d8a0ff', art: 'glueh', size: 1.3, r: 1.15 });
      },
    },
    sternmoerser: {
      f: ['#5ad8c8', '#1a7a9a', '#ffe08a', '#ffffff'], v: 4, bau: (b) => {
        b.neig = -0.1; b.kipp = 0.42; b.tempo = 0.25; const n = b.n(52, 22);
        b.teil(F.dreh([[0, -1.12], [0.62, -1.12], [0.66, -1.02], [0.5, -0.9], [0.42, -0.78], [0.62, -0.66], [0.86, -0.36], [0.98, 0.05], [1.04, 0.28], [1.0, 0.33], [0.9, 0.28], [0.82, 0.05], [0.66, -0.2], [0, -0.32]], n), { s: 'boden' }).teil(F.reif(1.0, 0.055, n).translate(0, 0.3, 0), GOLD).teil(F.reif(0.47, 0.05, n).translate(0, -0.8, 0), GOLD);
        for (const x of [-1, 1]) b.teil(F.rohr([v3(x * 0.92, 0.12, 0), v3(x * 1.2, 0.16, 0), v3(x * 1.22, -0.12, 0), v3(x * 0.86, -0.28, 0)], 0.05, b.n(14, 7), 7), GOLD);
        // Sternenstaub, halb zerstoßene Sterne, Stößel
        const w = vnoise(6); b.teil(F.knolle(b.n(16, 7), (v) => 1 + 0.1 * w(v.x * 3, v.y * 3, v.z * 3)).scale(0.88, 0.4, 0.88).translate(0, 0.1, 0), { s: 'boden2', glow: TRANK, c: '#c86aff', c2: '#5a2ad8' });
        for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.3, r = i % 2 ? 0.62 : 0.5, s = i % 2 ? 0.17 : 0.25; b.teil(F.stern(5, 0.52, 0.42).scale(s, s, s).rotateZ(i).rotateX(-1.05).rotateY(1.57 - a + (i % 3) * 0.3).translate(Math.cos(a) * r, 0.5 - r * 0.2, Math.sin(a) * r), { s: 'licht', c: i % 2 ? '#ffb84a' : '#ffe06a', c2: i % 2 ? '#ff5a7a' : '#ff9a2a' }); }
        const st = (g: G): G => g.rotateZ(-0.5).rotateX(-0.12).translate(0.12, 0.42, -0.1), um = { art: 'wiege', t: 1.4, amp: 0.1, piv: v3(0.12, 0.3, -0.1), ax: v3(0.4, 0, 1) } as const; b.teil(st(F.dreh([[0, -0.05], [0.2, 0], [0.23, 0.14], [0.13, 0.32], [0.1, 0.8], [0.13, 1.02], [0.18, 1.12], [0.13, 1.24], [0, 1.27]], b.n(24, 12))), { s: 'boden', um }).teil(st(F.reif(0.125, 0.035, b.n(20, 10)).translate(0, 0.98, 0)), { ...GOLD, um }).teil(st(F.reif(0.14, 0.03, b.n(20, 10)).translate(0, 0.33, 0)), { ...GOLD, um });
        for (let i = 0; i < 6; i++) b.mond(F.stern(5, 0.5, 0.4), { s: 'licht', c: '#fff6b8', c2: '#ffc04a' }, { r: 1.1 + 0.08 * (i % 3), size: 0.05 + 0.02 * (i % 3), t: 0.4, ph: i * 1.05, neig: 0.35 });
        b.funken({ n: 40, c: '#ffe88a', c2: '#8affe8', art: 'steig', size: 1.3, r: 1.2 });
      },
    },
    quecksprung: {
      f: ['#e8f4ff', '#4a5ac8', '#ff8ad8', '#6af0ff'], v: 5, bau: (b) => {
        b.neig = 0.14; b.kipp = 0.42; b.tempo = 0.3; const Z = 9, zack = (a: number): number => Math.max(0, Math.cos(a * Z)) ** 2.2;
        // Krone aus flüssigem Metall: außen hoch, über den Rand, innen hinab, in der Mitte steigt der Strahl
        b.teil(haut(b.n(126, 45), b.n(34, 16), (u, w) => {
          const a = u * 6.2832, k = zack(a + 0.35), h = 0.12 + 0.62 * k + 0.05 * Math.sin(a * 2); let r = 0, y = 0;
          if (w < 0.4) { const t = (w / 0.4) * 1.5; r = Math.sin(t) * 0.88 * (1 + 0.03 * Math.sin(a * 3)); y = -0.42 - Math.cos(t) * 0.72; } else if (w < 0.62) { const t = (w - 0.4) / 0.22; r = 0.88 + 0.3 * t * t; y = -0.37 + (h + 0.37) * t; } else if (w < 0.8) { const t = (w - 0.62) / 0.18; r = 1.13 - 0.36 * Math.sqrt(t); y = h - (h + 0.42) * t; } else { const t = (w - 0.8) / 0.2; r = 0.77 * (1 - t); y = -0.42 + 0.75 * t ** 5 + 0.04 * Math.sin(r * 20); }
          return v3(Math.cos(a) * r, y, Math.sin(a) * r);
        }), { s: 'boden' });
        for (let i = 0; i < Z; i++) { const a = (i / Z) * 6.2832 - 0.35, g = 0.1 + 0.03 * (i % 3); b.teil(F.kugel(g, b.n(6, 2)).translate(Math.cos(a) * 1.17, 0.76, Math.sin(a) * 1.17), { s: 'boden' }); if (i % 2) b.teil(F.kugel(g * 0.6, b.n(5, 2)).translate(Math.cos(a) * 1.28, 1.02, Math.sin(a) * 1.28), { s: 'boden', um: { art: 'schweb', t: 1.6, amp: 0.09, ph: i } }); }
        b.teil(F.kugel(0.24, b.n(9, 3)).scale(1, 1.08, 1).translate(0, 0.62, 0), { s: 'boden', um: { art: 'schweb', t: 1.6, amp: 0.1 } }).teil(F.kugel(0.12, b.n(6, 2)).translate(0.03, 1.08, 0), { s: 'boden', um: { art: 'schweb', t: 1.6, amp: 0.16, ph: 0.6 } }).teil(wurst([v3(0, -0.4, 0), v3(0, 0, 0), v3(0, 0.45, 0)], (t) => 0.2 - 0.14 * t ** 0.6, b.n(8, 4), b.n(16, 7)), { s: 'boden' });
        b.mond(F.kugel(1, b.n(5, 2)), { s: 'boden' }, { r: 1.5, size: 0.1, t: 0.6, neig: 0.2 }); b.mond(F.kugel(1, b.n(4, 2)), { s: 'boden' }, { r: 1.62, size: 0.06, t: 0.6, ph: 0.3, neig: 0.2 });
        b.funken({ n: 20, c: '#ffffff', c2: '#ffa0e8', art: 'glueh', size: 1.6, r: 1.15 });
      },
    },
    elementarium: {
      f: ['#ff7a2a', '#2a9aff', '#5ad84a', '#b8a0ff'], v: 6, bau: (b) => {
        b.neig = 0.16; b.kipp = 0.4; b.tempo = 0.25; const n = b.n(18, 8);
        for (let i = 0; i < 4; i++) { const a0 = i * 1.5708, m = a0 + 0.7854, o = v3(Math.cos(m) * 0.17, 0, Math.sin(m) * 0.17), um = { art: 'schweb', t: 0.9, amp: 0.06, ph: i * 1.57, ax: o.clone() } as const, R = 0.95, P = (a: number, t: number, r: number): V => v3(Math.cos(a) * Math.sin(t) * r, -Math.cos(t) * r, Math.sin(a) * Math.sin(t) * r);
          b.teil(haut(n, n * 2, (u, w) => P(a0 + u * 1.5708, w * 3.1416, R), false).translate(o.x, 0, o.z), { s: 'boden', um }); for (const a of [a0, a0 + 1.5708]) b.teil(doppelt(haut(b.n(8, 4), n, (u, w) => P(a, w * 3.1416, u * R), false)).translate(o.x, 0, o.z), { s: 'boden', um });
          const auf = (g: G, a: number, t: number, s: number, tief = 0.02): G => F.stelle(g, P(m + a, t, R - tief), P(m + a, t, 1), s).translate(o.x, 0, o.z), wo = [[0, 2.35], [-0.45, 1.85], [0.45, 1.9], [0, 1.45], [-0.4, 1.1], [0.42, 1.15], [0, 2.75]] as const;
          wo.forEach(([a, t], j) => { const s = j === 0 ? 1.5 : 0.85 + 0.12 * (j % 3);
            if (i === 0) for (let k = 0; k < 3; k++) b.teil(auf(F.dreh(tropfen(0.11, 0.42, b.n(8, 5)), b.n(10, 6)).scale(1 - k * 0.2, 1 - k * 0.22, 1 - k * 0.2).rotateZ((k - 1) * 0.4).translate((k - 1) * 0.08, 0, 0), a, t, s), { s: 'boden2', glow: FEUER, c: '#ffc03a', c2: '#ff3a1a', um: { art: 'puls', t: 3, amp: 0.1, ph: j + k, piv: P(m + a, t, R).add(o) } });
            else if (i === 1) { for (let k = 0; k < 3; k++) b.teil(auf(F.dreh(tropfen(0.1 - 0.02 * k, 0.4 - 0.1 * k, b.n(8, 5)), b.n(10, 6)).rotateZ((k - 1) * 0.55).translate((k - 1) * 0.1, 0.03, 0.02 * k), a, t, s), { s: 'boden2', glow: TRANK, c: '#5ad0ff', c2: '#1a4af0', um }); b.teil(auf(F.reif(0.2, 0.03, b.n(16, 8)).translate(0, 0.03, 0), a, t, s), { s: 'glanz', c: '#a8f0ff', c2: '#ffffff', um }); }
            else if (i === 2) { for (let k = 0; k < 3; k++) b.teil(auf(F.gem(5, 0.34 - 0.08 * k, 0.07).rotateZ((k - 1) * 0.5).translate((k - 1) * 0.09, 0, 0.03 * k), a, t, s), j % 2 ? { s: 'kristall', c: '#8affa0', c2: '#0f8a5a', um } : { s: 'laub', c: '#a8f05a', c2: '#2a7a3a', um }); }
            else { if (j % 4 === 0) b.teil(auf(F.rohr(Array.from({ length: 22 }, (_, k) => { const f = k / 21, w = f * 15; return v3(Math.cos(w) * (0.03 + 0.15 * f), f * 0.42, Math.sin(w) * (0.03 + 0.15 * f)); }), 0.032, b.n(46, 20), 5), a, t, s), { s: 'glanz', c: '#c8d0ff', c2: '#8a6aff', um }); else for (const [x, y, z, g] of [[0, 0.1, 0, 0.13], [0.15, 0.08, 0.02, 0.09], [-0.15, 0.08, 0, 0.1], [0.03, 0.08, 0.13, 0.09]] as const) b.teil(auf(F.kugel(g, b.gross ? 3 : 0).scale(1, 0.75, 1).translate(x, y, z), a, t, s), { s: 'matt', c: '#ffffff', c2: '#a8a0ff', um }); } }); }
        b.teil(F.kugel(0.34, b.n(5, 2)), { s: 'licht', c: '#fff8d0', c2: '#ffc86a', um: { art: 'puls', t: 1.5, amp: 0.08 } }); b.ring({ c: '#ffe8b0', c2: '#b88aff', art: 'bogen', r0: 1.5, r1: 1.68, neig: 0.15 }); b.funken({ n: 30, c: '#fff0b0', c2: '#8ad8ff', art: 'kreis', size: 1.1, r: 1.35 });
      },
    },
    troepfelwerk: {
      f: ['#ff9a6a', '#a8432f', '#4ad8b8', '#ffd08a'], v: 7, bau: (b0) => {
        b0.neig = 0.04; b0.kipp = 0.2; b0.tempo = 0.2; const b = stell(b0, 0, 0.95, v3(0, -0.1, 0)), n = b.n(40, 18), X = -0.55;
        // Kupferblase mit Zwiebelhelm und Schwanenhals
        b.teil(F.dreh([[0, -0.72], [0.38, -0.72], [0.62, -0.5], [0.66, -0.2], [0.5, 0.06], [0.25, 0.18], [0.23, 0.26], [0.36, 0.38], [0.4, 0.54], [0.28, 0.72], [0.13, 0.86]], n).translate(X, 0, 0), { s: 'boden' }); for (const [r, y] of [[0.25, 0.22], [0.665, -0.3], [0.14, 0.85]] as const) b.teil(F.reif(r, 0.04, n).translate(X, y, 0), GOLD); for (let i = 0; i < 10; i++) b.teil(F.kugel(0.03, 1).translate(X + Math.cos(i * 0.628) * 0.675, -0.3, Math.sin(i * 0.628) * 0.675), GOLD);
        b.teil(wurst([v3(X, 0.8, 0), v3(X + 0.02, 1.08, 0), v3(X + 0.3, 1.3, 0), v3(0.3, 1.16, 0), v3(0.62, 0.95, 0), v3(0.68, 0.72, 0)], (t) => 0.14 - 0.08 * t, b.n(30, 14), b.n(14, 7)), { s: 'boden' });
        // Kühlschlange im Wasserglas
        const sp: V[] = [v3(0.68, 0.76, 0)]; for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * 25; sp.push(v3(0.62 + Math.cos(a) * 0.24, 0.6 - 0.78 * t, Math.sin(a) * 0.24)); } sp.push(v3(0.9, -0.24, 0.12), v3(1.04, -0.3, 0.18), v3(1.05, -0.42, 0.18)); b.teil(F.rohr(sp, 0.045, b.n(130, 60), 6), KUPFER);
        b.teil(F.zyl(0.36, 0.36, 0.82, b.n(26, 12)).translate(0.62, -0.3, 0).scale(1, 1, 1), { s: 'boden2', c: '#3ab0ff', c2: '#8af0ff' });
        // Vorlage: leuchtender Tropfen Essenz
        b.teil(F.dreh([[0, -0.98], [0.2, -0.96], [0.25, -0.8], [0.2, -0.72], [0, -0.71]], b.n(20, 10)).translate(1.05, 0, 0.18), { s: 'boden2', glow: TRANK, c: '#ffe04a', c2: '#ff8a1a' }).teil(F.kugel(0.05, 2).scale(1, 1.4, 1).translate(1.05, -0.55, 0.18), { s: 'licht', c: '#fff6a0', c2: '#ffb02a', um: { art: 'schweb', t: 2.4, amp: 0.09 } });
        // Ofen, Flammen, Tisch
        b.teil(F.dreh([[0.56, -1.0], [0.6, -0.98], [0.56, -0.66], [0.5, -0.62]], n).translate(X, 0, 0), { s: 'fels', c: '#c88a7a', c2: '#6a3a4a' }); for (let i = 0; i < 7; i++) flamme(b, X + Math.cos(i * 0.9) * 0.56, -0.98, Math.sin(i * 0.9) * 0.56, 0.12, 0.42 + 0.1 * (i % 2), '#ffc03a', '#ff3a1a', i);
        b.teil(F.dreh([[0, -1.2], [1.1, -1.18], [1.3, -1.08], [1.3, -1.0], [0, -0.98]], b.n(44, 20)).scale(1.1, 1, 0.72).translate(0.12, 0, 0.02), { s: 'holz', c: '#a86a9a', c2: '#5a2a5a' }); b.teil(F.reif(1.31, 0.035, b.n(44, 20)).scale(1.1, 1, 0.72).translate(0.12, -1.04, 0.02), GOLD);
        for (const [x, z, c, c2] of [[0.1, 0.62, '#ff6ab8', '#8a2ad0'], [-0.12, 0.7, '#6aff9a', '#1a9a6a'], [0.28, -0.6, '#8ab8ff', '#4a3af0']] as const) b.teil(F.dreh([[0, 0], [0.13, 0.01], [0.15, 0.1], [0.06, 0.24], [0.055, 0.34], [0, 0.35]], b.n(14, 7)).translate(x, -0.98, z), { s: 'boden2', glow: TRANK, c, c2 }).teil(F.zyl(0.05, 0.06, 0.08, 7).translate(x, -0.64, z), { s: 'holz', c: '#e8b07a', c2: '#a06a3a' });
        b.teil(F.dreh([[0, -0.99], [0.24, -0.98], [0.3, -0.8], [0.22, -0.64], [0.1, -0.54], [0.1, -0.42], [0.14, -0.4]], b.n(22, 11)).translate(1.05, 0, 0.18), { s: 'boden2', c: '#fff0c8', c2: '#fff8e8' }).teil(F.zyl(0.42, 0.42, 1.0, b.n(30, 14), true).translate(0.62, -0.34, 0), { s: 'boden2', c: '#c8f0ff', c2: '#e8fbff' }).teil(F.reif(0.42, 0.03, b.n(30, 14)).translate(0.62, 0.66, 0), GOLD).teil(F.reif(0.42, 0.045, b.n(30, 14)).translate(0.62, -0.34, 0), GOLD); for (let i = 0; i < 3; i++) b.teil(F.zyl(0.05, 0.04, 0.64, 7).translate(0.62 + Math.cos(i * 2.1 + 0.5) * 0.34, -0.98, Math.sin(i * 2.1 + 0.5) * 0.34), GOLD);
        b0.funken({ n: 26, c: '#ffe08a', c2: '#8af0ff', art: 'steig', size: 1, r: 1.2 });
      },
    },
    bannkreis: {
      f: ['#ffb84a', '#3a1450', '#5a1e78', '#ff5ad8'], v: 8, bau: (b) => {
        b.neig = 0.1; b.kipp = 0.72; b.tempo = 0.12; const n = b.n(64, 26);
        b.teil(F.dreh([[0, -0.3], [0.7, -0.26], [1.2, -0.12], [1.3, -0.06], [1.3, 0.02], [1.26, 0.04], [0, 0.04]], n), { s: 'boden' }).teil(F.reif(1.3, 0.045, n), GOLD); const w = vnoise(5); for (let i = 0; i < 9; i++) b.teil(F.knolle(b.n(6, 2), (v) => 1 + 0.3 * w(v.x * 2 + i, v.y * 2, v.z * 2), true).scale(0.14, 0.22, 0.14).translate(Math.cos(i * 2.4) * (0.15 + 0.07 * i), -0.42 - 0.16 * (1 - i / 9) - 0.05 * (i % 2), Math.sin(i * 2.4) * (0.15 + 0.07 * i)), { s: 'fels', c: '#8a4aa8', c2: '#3a1450', um: { art: 'schweb', t: 1, amp: 0.04, ph: i } });
        // drei Reife kreisen um den Stein
        for (const [r, t, x, z, c] of [[0.86, 0.45, 0.5, 0.35, '#ffc84a'], [0.66, -0.6, 0.35, -0.75, '#ff7ae0']] as const) { const ax = v3(Math.sin(x), 0.4, Math.cos(z)).normalize(), piv = v3(0, 0.62, 0), um = { art: 'dreh', t, piv, ax } as const, o = (g: G): G => g.rotateX(x).rotateZ(z).translate(0, 0.62, 0); b.teil(o(F.reif(r, 0.036, n)), { ...GOLD, um }); for (let i = 0; i < 8; i++) b.teil(o((i % 2 ? F.stern(4, 0.35, 0.3).scale(0.08, 0.08, 0.08).rotateX(1.5708) : F.kugel(0.06, 2)).translate(r, 0, 0).rotateY(i * 0.785)), { s: 'licht', c, c2: '#ff8a3a', um }); }
        const S = { art: 'dreh', t: 0.8, piv: v3(0, 0.62, 0), ax: v3(0, 1, 0) } as const; for (const y of [1, -1]) b.teil(new THREE.ConeGeometry(0.3, y > 0 ? 0.3 : 0.52, 6, 1).rotateX(y > 0 ? 0 : 3.1416).translate(0, 0.62 + (y > 0 ? 0.15 : -0.26), 0), { s: 'kristall', c: '#ff5a7a', c2: '#a8104a', glow: 0.35, um: S });
        for (let i = 0; i < 6; i++) { const a = i * 1.0472 + 0.2, x = Math.cos(a) * 1.13, z = Math.sin(a) * 1.13; b.teil(F.dreh([[0, 0], [0.085, 0], [0.075, 0.03], [0.062, 0.05], [0.058, 0.24 + 0.06 * (i % 3)], [0, 0.25 + 0.06 * (i % 3)]], b.n(12, 6)).translate(x, 0.03, z), { s: 'matt', c: '#fff0dc', c2: '#e8a8d0' }); flamme(b, x, 0.29 + 0.06 * (i % 3), z, 0.062, 0.24, '#ffc84a', '#ff5a1a', i * 1.4); }
        b.funken({ n: 44, c: '#ffb84a', c2: '#ff6ae0', art: 'steig', size: 1.2, r: 1.25 });
      },
    },
    ewigschlange: {
      f: ['#2ad8a0', '#5a3af0', '#ffd86a', '#ffffff'], v: 9, bau: (b0) => {
        b0.neig = 0.1; b0.tempo = 0.14; const b = stell(b0, 0, 1.0, v3(0, -0.02, 0)), P = (t: number): V => { const a = t * 6.2832; return v3(Math.cos(a) * 1.3, Math.sin(2 * a) * 0.72, 0.4 * Math.sin(a + 0.35)); };
        // liegende Acht, der Kopf holt am rechten Bogen den eigenen Schwanz ein
        const T0 = 0.062, T1 = 1.0, pts = Array.from({ length: 70 }, (_, i) => P(T0 + ((T1 - T0) * i) / 69)), dick = (t: number): number => 0.035 + 0.175 * Math.min(1, t * 1.7) ** 0.75 * (t > 0.86 ? 1 - 0.3 * Math.sin(((t - 0.86) / 0.14) * 1.5708) : 1);
        b.teil(wurst(pts, dick, b.n(150, 62), b.n(20, 8)), { s: 'boden' }); const c = new THREE.CatmullRomCurve3(pts), k = c.getPointAt(1), d = P(0.075).sub(k).normalize(), oben = d.clone().cross(v3(0, 0, 1)).normalize(), o = (g: G): G => g.applyMatrix4(new THREE.Matrix4().makeBasis(oben.clone().cross(d), oben, d).scale(v3(1.45, 1.45, 1.45))).translate(k.x, k.y, k.z);
        // Rückenkamm
        for (let i = 0; i < b.n(44, 26); i++) { const N = b.n(44, 26), t = 0.1 + (0.84 * i) / N, q = c.getPointAt(t), g = c.getTangentAt(t), s = new THREE.Vector3().crossVectors(v3(0, 0, 1), g).normalize(); if (s.dot(v3(q.x > 0 ? q.x - 0.72 : q.x + 0.72, q.y, 0)) < 0) s.negate(); b.teil(F.stelle(F.kegel(0.055, 0.2, 4).translate(0, dick(t) - 0.03, 0), q, s, 0.55 + 0.6 * Math.min(1, t * 2)), GOLD); }
        // Kopf: schaut entlang der Bahn (+z im eigenen Raum), Schwanzspitze im Maul
        b.teil(o(F.knolle(b.n(16, 7), weich([[0, 0.03, 0, 0.21], [0, 0.03, 0.24, 0.155], [0.1, 0.12, 0.02, 0.1], [-0.1, 0.12, 0.02, 0.1]], 0.12)).translate(0, 0, 0.08)), { s: 'boden', c: '#000000' }).teil(o(F.knolle(b.n(10, 5), weich([[0, 0, 0, 0.16], [0, 0, 0.22, 0.1]], 0.1)).scale(1, 0.5, 1).rotateX(0.35).translate(0, -0.13, 0.13)), { s: 'boden', c: '#000000' });
        for (const x of [-1, 1]) { b.teil(o(F.kugel(0.08, b.n(4, 2)).translate(x * 0.15, 0.13, 0.2)), { s: 'licht', c: '#e8ff5a', c2: '#4ae08a' }).teil(o(F.kugel(0.045, 2).scale(0.6, 1.5, 0.7).translate(x * 0.212, 0.135, 0.215)), { s: 'glanz', c: '#2a0a20' }).teil(o(wurst([v3(x * 0.1, 0.16, 0.02), v3(x * 0.2, 0.3, -0.12), v3(x * 0.2, 0.36, -0.34)], (t) => 0.045 * (1 - t) + 0.004, b.n(8, 4), 6)), GOLD).teil(o(F.kugel(0.02, 1).translate(x * 0.06, 0.09, 0.47)), { s: 'glanz', c: '#1a4a3a' }); }
        // Sonne und Mond in den Schlaufen
        const so = v3(0.76, 0, 0), mo = v3(-0.76, 0, 0); b.teil(F.kugel(0.24, b.n(6, 3)).translate(0.76, 0, 0), { s: 'licht', c: '#ffd04a', c2: '#ff8a1a' }); for (let i = 0; i < 10; i++) b.teil(F.kegel(0.05, i % 2 ? 0.1 : 0.17, 4).translate(0, 0.25, 0).rotateZ(i * 0.628).translate(0.76, 0, 0), { s: 'licht', c: '#ffc84a', c2: '#ff7a1a', um: { art: 'dreh', t: 0.4, piv: so, ax: v3(0, 0, 1) } });
        b.teil(F.knolle(b.n(12, 5), (v) => 0.25 - 0.012 * Math.max(0, Math.sin(v.x * 9) * Math.sin(v.y * 8) * Math.sin(v.z * 7)) * 3).translate(-0.76, 0, 0), { s: 'licht', c: '#a8b4f0', c2: '#5a5ae8' }); for (let i = 0; i < 4; i++) b.teil(F.kugel(0.03, 2).translate(-0.76 + Math.cos(i * 1.57) * 0.35, Math.sin(i * 1.57) * 0.35, 0), { s: 'licht', c: '#ffffff', c2: '#a8c0ff', um: { art: 'dreh', t: -0.5, piv: mo, ax: v3(0, 0.4, 1) } });
        b0.funken({ n: 46, c: '#ffe08a', c2: '#a8a0ff', art: 'kreis', size: 1.4, r: 1.25 });
      },
    },
    sonnenwaage: {
      f: ['#ffa02a', '#e8203a', '#ffe88a', '#4a5aff'], v: 10, bau: (b) => {
        b.neig = 0; b.kipp = 0.1; b.tempo = 0.13; const n = b.n(44, 15), X = 1.02, Y = 0.72, T = 0.9, A = 0.075, w = vnoise(8), balken = { art: 'wiege', t: T, amp: A, piv: v3(0, Y, 0), ax: v3(0, 0, 1) } as const;
        // Sockel mit sieben Steinen, Säule mit leuchtendem Trank im Glas
        b.teil(F.dreh([[0, -1.5], [0.74, -1.5], [0.76, -1.38], [0.62, -1.34], [0.6, -1.22], [0.42, -1.18], [0.3, -1.04], [0, -1.02]], n), { s: 'glanz', c: '#6a3ae0', c2: '#2a1080' }); for (const [r, y] of [[0.75, -1.44], [0.61, -1.28], [0.37, -1.12]] as const) b.teil(F.reif(r, 0.03, n).translate(0, y, 0), GOLD); for (let i = 0; i < 7; i++) b.teil(F.gem(6, 0.09, 0.055).rotateX(1.5708).translate(0, -1.3, 0.62).rotateY(i * 0.8976), { s: 'kristall', c: ['#ff5a6a', '#ffb03a', '#fff07a', '#5af08a', '#5ad8ff', '#7a7aff', '#e07aff'][i]!, c2: '#ffffff', glow: 0.35 });
        b.teil(F.dreh([[0, -1.04], [0.24, -1.0], [0.15, -0.9], [0.24, -0.8], [0.2, -0.75], [0, -0.75]], n), GOLD).teil(F.dreh([[0, 0.24], [0.2, 0.24], [0.25, 0.3], [0.13, 0.42], [0.1, 0.58], [0.16, 0.64], [0, 0.66]], n), GOLD); b.teil(F.dreh([[0, -0.75], [0.13, -0.73], [0.17, -0.5], [0.11, -0.25], [0.17, 0.0], [0.13, 0.22], [0, 0.24]], b.n(24, 12)), { s: 'boden2', glow: TRANK, c: '#4af0ff', c2: '#a02aff' }); for (const o of [0, 3.1416]) b.teil(F.rohr(Array.from({ length: 40 }, (_, i) => { const t = i / 39, a = o + t * 12.566; return v3(Math.cos(a) * 0.215, -0.77 + 1.03 * t, Math.sin(a) * 0.215); }), 0.026, b.n(80, 28), b.n(7, 4)), GOLD);
        // Balken mit Schnecken, großer Stein mit Strahlenkranz
        b.teil(wurst([v3(-X - 0.02, Y - 0.06, 0), v3(-X + 0.12, Y + 0.12, 0), v3(-0.62, Y + 0.1, 0), v3(-0.3, Y - 0.03, 0), v3(0, Y + 0.03, 0), v3(0.3, Y - 0.03, 0), v3(0.62, Y + 0.1, 0), v3(X - 0.12, Y + 0.12, 0), v3(X + 0.02, Y - 0.06, 0)], (t) => 0.04 + 0.05 * Math.exp(-((t - 0.5) ** 2) * 60), b.n(60, 28), b.n(12, 6)), { ...GOLD, um: balken });
        b.teil(F.kugel(0.13, b.n(6, 3)).translate(0, Y, 0), GOLD).teil(F.gem(8, 0.42, 0.21).translate(0, 1.0, 0), { s: 'kristall', c: '#ff4a8a', c2: '#ffd0f0', glow: 0.35, um: { art: 'dreh', t: 0.7 } }).teil(F.gem(8, 0.24, 0.21).rotateX(3.1416).translate(0, 1.02, 0), { s: 'kristall', c: '#c82a9a', c2: '#ff8ad0', glow: 0.3, um: { art: 'dreh', t: 0.7 } }).teil(F.reif(0.42, 0.024, b.n(48, 22)).rotateX(1.5708).translate(0, 1.12, 0), GOLD); for (let i = 0; i < 16; i++) b.teil(F.kegel(i % 2 ? 0.03 : 0.045, i % 2 ? 0.13 : 0.24, 5).translate(0, 0.45, 0).rotateZ(i * 0.3927).translate(0, 1.12, 0), i % 2 ? { s: 'licht', c: '#ffd84a', c2: '#ff8a2a' } : GOLD);
        // zwei Schalen an Ketten, sie wippen mit dem Balken
        for (const s of [-1, 1]) { const x = s * X, um = { art: 'schweb', t: T, amp: X * A, ph: s > 0 ? 0 : 3.1416 } as const, P = -0.5;
          b.teil(F.dreh([[0, P - 0.2], [0.22, P - 0.17], [0.4, P - 0.06], [0.48, P + 0.05], [0.45, P + 0.06], [0.36, P - 0.02], [0, P - 0.12]], n).translate(x, 0, 0), { ...GOLD, um }).teil(F.reif(0.47, 0.028, n).translate(x, P + 0.06, 0), { ...GOLD, um }).teil(F.kugel(0.06, b.n(4, 2)).translate(x, P - 0.24, 0), { s: 'licht', c: s < 0 ? '#ffb03a' : '#8a9aff', c2: s < 0 ? '#ff3a4a' : '#5a3aff', um }).teil(F.reif(0.07, 0.022, b.n(18, 9)).rotateX(1.5708).translate(x, Y - 0.12, 0), { ...GOLD, um });
          for (let i = 0; i < 3; i++) { const a = i * 2.0944 + (s < 0 ? 0.52 : 2.62), e = v3(x + Math.cos(a) * 0.46, P + 0.07, Math.sin(a) * 0.46), o = v3(x, Y - 0.18, 0); for (let j = 0; j < b.n(14, 4); j++) b.teil(F.kugel(0.023, 0).translate(...o.clone().lerp(e, (j + 0.5) / b.n(14, 4)).toArray()), { ...GOLD, um }); } }
        const L = { art: 'schweb', t: T, amp: X * A, ph: 3.1416 } as const, R = { art: 'schweb', t: T, amp: X * A, ph: 0 } as const, S = v3(-X, -0.2, 0);
        // links die Sonne mit züngelnder Krone
        b.teil(F.kugel(0.33, b.n(12, 3)).translate(S.x, S.y, 0), { s: 'boden', c: '#ffffff', um: L }); for (let i = 0; i < b.n(26, 14); i++) { const y = 1 - (2 * (i + 0.5)) / b.n(26, 14), a = i * 2.4, r = Math.sqrt(1 - y * y), d = v3(Math.cos(a) * r, y, Math.sin(a) * r); if (y < -0.55) continue; b.teil(F.stelle(F.dreh(tropfen(0.075, 0.2 + 0.1 * (i % 3), b.n(6, 3)), b.n(9, 4)), S.clone().addScaledVector(d, 0.27), d), { s: 'licht', c: '#ffb02a', c2: '#ff3a2a', um: L }); }
        // rechts ein Häufchen Sternenstaub
        b.teil(F.knolle(b.n(12, 4), (v) => (v.y < 0 ? 0.3 : 1 + 0.12 * w(v.x * 4, v.y * 4, v.z * 4) + 0.25 * v.y ** 3)).scale(0.41, 0.36, 0.41).translate(X, -0.48, 0), { s: 'boden', c: '#000000', um: R });
        for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.07 + 0.1 * Math.sqrt(i), g = i % 3 === 2 ? F.gem(6, 0.2, 0.05).rotateZ(-Math.cos(a) * 0.5).rotateX(Math.sin(a) * 0.5) : F.stern(5, 0.5, 0.4).scale(0.085, 0.085, 0.085).rotateY(-a + 1.57); b.teil(g.translate(X + Math.cos(a) * r, -0.06 - r * 0.72, Math.sin(a) * r), i % 3 === 2 ? { s: 'kristall', c: '#6af0ff', c2: '#ffffff', glow: 0.35, um: R } : { s: 'licht', c: i % 2 ? '#ffe07a' : '#ff9ae8', c2: '#ffa04a', um: R }); }
        for (let i = 0; i < 6; i++) b.teil(F.stern(5, 0.5, 0.4).scale(0.05, 0.05, 0.05).rotateY(i).translate(X + 0.12 * Math.sin(i * 2), 0.06 + 0.1 * i, 0.12 * Math.cos(i * 2.7)), { s: 'licht', c: ['#ffe07a', '#8af0ff', '#ff9ae8'][i % 3]!, um: R });
        // die sieben Metalle ziehen ihre Bahn
        for (let i = 0; i < 7; i++) b.mond(F.kugel(1, b.n(5, 0)), { s: 'metall', c: ['#ffd84a', '#f0f4ff', '#ff9a6a', '#8ab0ff', '#c8a0ff', '#7ae0c0', '#ff7a8a'][i]!, c2: '#5a3a9a' }, { r: 1.55, size: 0.06 + 0.02 * (i % 3), t: 0.4, ph: i * 0.8976, neig: 0.3 });
        b.ring({ c: '#ffd88a', c2: '#a86aff', art: 'staub', r0: 1.4, r1: 1.75, neig: 0.3, alpha: 0.5 }); b.funken({ n: 70, c: '#ffe08a', c2: '#a8b0ff', art: 'steig', size: 1.5, r: 1.35 });
      },
    },
    weltenkeim: {
      f: ['#a8f05a', '#2aa85a', '#2ab0ff', '#ffffff'], v: 11, bau: (b) => {
        b.neig = 0.08; b.kipp = 0.12; b.tempo = 0.18; const n = b.n(52, 22), no = vnoise(7);
        // Sockel
        b.teil(F.dreh([[0, -1.42], [0.95, -1.42], [1.12, -1.34], [1.08, -1.22], [0.98, -1.14], [1.05, -1.06], [1.04, -0.98], [0, -0.96]], n), { s: 'holz', c: '#8a4ab8', c2: '#3a1a6a' }); for (const [r, y] of [[1.1, -1.31], [1.04, -1.03]] as const) b.teil(F.reif(r, 0.04, n).translate(0, y, 0), GOLD); for (let i = 0; i < 12; i++) b.teil(F.kugel(0.045, b.n(2, 1)).translate(Math.cos(i * 0.5236) * 1.05, -1.19, Math.sin(i * 0.5236) * 1.05), { s: 'licht', c: i % 2 ? '#8af0ff' : '#ffe08a', c2: i % 2 ? '#3a8aff' : '#ff9a3a' });
        // der kleine Planet mit Baum, Häuschen, Wolken, Ring und Mond
        const f = (v: V): number => 0.6 + 0.025 * no(v.x * 2, v.y * 2, v.z * 2); b.teil(F.knolle(b.n(22, 9), f), { s: 'boden' }); const auf = (g: G, d: V, s = 1.45): G => F.stelle(g, d.clone().normalize().multiplyScalar(0.59), d, s);
        const B = v3(-0.1, 1, 0.25); b.teil(auf(F.zyl(0.05, 0.03, 0.2, 7), B), { s: 'holz', c: '#a86a4a', c2: '#5a2a3a' }); for (const [x, y, z, r] of [[0, 0.27, 0, 0.14], [0.11, 0.2, 0.02, 0.1], [-0.1, 0.21, 0.05, 0.1], [0, 0.2, -0.1, 0.09]] as const) b.teil(auf(F.kugel(r, b.n(4, 2)).translate(x, y, z), B), { s: 'laub', c: '#ffa8dc', c2: '#d04a9a' });
        const H = v3(0.55, 0.6, 0.55); b.teil(auf(F.box(0.14, 0.11, 0.12), H), { s: 'matt', c: '#fff0d8', c2: '#e8b8a0' }).teil(auf(F.kegel(0.13, 0.12, 4).rotateY(0.785).translate(0, 0.11, 0), H), { s: 'glanz', c: '#ff5a5a', c2: '#ffa08a' }).teil(auf(F.box(0.04, 0.05, 0.13).translate(0.01, 0.03, 0.004), H), { s: 'licht', c: '#ffe07a', c2: '#ffb03a' });
        for (const [x, y, z] of [[-0.8, 0.3, 0.5], [0.9, 0, 0.3], [-0.3, -0.5, 0.8], [0.2, 0.3, 1], [-0.7, 0.5, -0.6], [0.6, 0.2, -0.8]] as const) b.teil(auf(F.kegel(0.05, 0.13, 6), v3(x, y, z), 1.1), { s: 'laub', c: '#5af08a', c2: '#0f7a5a' });
        for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const a = i * 1.05 + j * 0.13, y = 0.32 * Math.sin(i * 2.3); b.teil(F.kugel(0.085 - 0.02 * Math.abs(j - 1), b.n(3, 1)).scale(1, 0.6, 1).translate(Math.cos(a) * 0.7, y, Math.sin(a) * 0.7), { s: 'matt', c: '#ffffff', c2: '#a8c8ff', um: { art: 'dreh', t: 0.3 } }); }
        b.teil(haut(n, 1, (u, w) => { const a = u * 6.2832, r = 0.93 - w * 0.09; return v3(Math.cos(a) * r, 0.02 + Math.sin(a) * 0.22, Math.sin(a) * r); }), { s: 'licht', c: '#ff9a4a', c2: '#ff5a9a' }).teil(haut(n, 1, (u, w) => { const a = u * 6.2832, r = 0.8 + w * 0.09; return v3(Math.cos(a) * r, 0.018 + Math.sin(a) * 0.22, Math.sin(a) * r); }), { s: 'licht', c: '#e05ad0', c2: '#8a4af0' });
        b.mond(F.kugel(1, b.n(5, 2)), { s: 'licht', c: '#e8f0ff', c2: '#a8a8ff' }, { r: 0.8, size: 0.08, t: 0.7, ph: 1, neig: 0.7 });
        // schwebt über einem Lichtkegel aus Kristallen
        for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.13 * Math.sqrt(i) + 0.05; b.teil(F.gem(5, 0.32 - 0.05 * Math.sqrt(i), 0.07).rotateZ(-r * 0.9).rotateY(-a).translate(Math.cos(a) * r, -0.99, Math.sin(a) * r), { s: 'kristall', c: i % 2 ? '#8af0ff' : '#d8a0ff', c2: '#5a2ae0', glow: 0.25 }); }
        // Knauf, dann ganz zuletzt das Sternenglas
        b.teil(F.kugel(0.1, 3).translate(0, 1.33, 0), GOLD).teil(F.reif(0.13, 0.035, b.n(18, 9)).translate(0, 1.22, 0), GOLD);
        b.teil(F.dreh([[0.97, -0.98], [0.98, -0.5], ...Array.from({ length: b.n(16, 8) + 1 }, (_, i): [number, number] => { const a = (i / b.n(16, 8)) * 1.5708; return [Math.cos(a) * 0.98, 0.24 + Math.sin(a) * 0.98]; })], n), { s: 'boden2', glow: STERNGLAS, c: '#a8c8ff', c2: '#c8f0ff' });
        b.funken({ n: 50, c: '#ffe8a0', c2: '#8ad8ff', art: 'glueh', size: 1.7, r: 1.25 });
      },
    },
  },
});
