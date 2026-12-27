import * as THREE from 'three';
import { doppelt, F, familie, fuege, v3, vnoise, type Anstrich, type Bau, type G } from './kit';
import { ei, flach, glied, quader, schlauch, tuch } from './lava';

type P = THREE.Vector3;
const pol = (a: number, r: number, y = 0): P => v3(Math.cos(a) * r, y, Math.sin(a) * r);
const KN: Anstrich = { s: 'boden' }, GRUEN: Anstrich = { s: 'laub', c: '#8af05a', c2: '#1a7a5a' };
/** Farnwedel: gebogener Stiel mit Fiederblättchen links und rechts, wächst nach oben */
const wedel = (b: Bau, l: number, m = 8): G => {
  const c = new THREE.CatmullRomCurve3([v3(0, 0, 0), v3(0, l * 0.5, l * 0.08), v3(0, l * 0.8, l * 0.34), v3(0, l * 0.78, l * 0.68)]), g: G[] = [schlauch(c.points, (t) => l * 0.028 * (1.1 - t), b.n(8, 3), b.gross ? 4 : 3)], n = b.n(m, 3);
  for (let i = 0; i < n; i++) { const t = 0.16 + (0.8 * i) / (n - 1), o = c.getPointAt(t), w = l * 0.36 * Math.sin(0.5 + t * 2.4); for (const s of [-1, 1]) g.push(doppelt(F.netz([o.x, o.y, o.z, o.x + s * w * 0.55, o.y + w * 0.3, o.z + w * 0.02, o.x + s * w, o.y + w * 0.08, o.z + w * 0.16, o.x + s * w * 0.5, o.y - w * 0.08, o.z + w * 0.12], s > 0 ? [0, 3, 1, 1, 3, 2] : [0, 1, 3, 1, 2, 3]))); }
  return fuege(...g);
};
const farnbusch = (b: Bau, l: number, n: number, m = 7): G => fuege(...Array.from({ length: n }, (_, i) => wedel(b, l * (0.85 + 0.3 * ((i * 0.618) % 1)), m).rotateX(0.35).rotateY((i / n) * 6.283)));
/** Palmfarn: Stamm mit Blattschopf */
const zapfen = (l: number): { g: G; a: Anstrich }[] => [{ g: F.zyl(l * 0.12, l * 0.09, l * 0.6, 6), a: { s: 'holz', c: '#c08a6a', c2: '#5a3048' } }, { g: fuege(...Array.from({ length: 6 }, (_, i) => F.blatt(0.16, -0.5, 2).scale(l * 0.7, l * 0.7, l * 0.7).rotateX(0.95).rotateY(i * 1.047).translate(0, l * 0.55, 0))), a: GRUEN }];
const auge = (b: Bau, o: P, r: number, blick: P, um?: Anstrich['um'], c = '#1a1030'): void => { const v = blick.clone().normalize(); b.teil(ei(o, r, r * 1.12, r, b.n(5, 2)), { s: 'glanz', c: '#ffffff', c2: '#d8f0ff', um }); b.teil(ei(o.clone().addScaledVector(v, r * 0.45), r * 0.68, r * 0.8, r * 0.68, b.n(4, 2)), { s: 'glanz', c, c2: '#3a2a6a', um }); b.teil(F.kugel(r * 0.2, 1).translate(o.x + v.x * r * 1.06, o.y + v.y * r + r * 0.42, o.z + v.z * r * 1.06), { s: 'licht', c: '#ffffff', um }); };

/** Urzeit: Versteinertes, Schalen, Fell und Haut. Zweiter Stoff: Teer, Bernstein und die grüne Welt im Brustkorb */
export default familie({
  hoehe: `if(v<1.5) return .05*f3(p*4.); if(v<2.5) return .006*n3(p*30.); if(v<3.5) return .02*n3(p*14.); if(v<4.5) return .05*(.5+.5*sin(atan(p.y,p.x)*30.)); if(v<5.5) return .05*smoothstep(.0,.2,vor(p*4.).y);
    if(v>6.5&&v<7.5) return .10*n3(p*vec3(13.,2.6,13.)+n3(p*3.)*2.); if(v>8.5&&v<9.5) return .02*n3(p*18.); if(v>10.5) return .16*f3(p*3.4); return .03*f3(p*8.)+.03*smoothstep(.0,.03,abs(f3(p*2.6+v)-.5));`,
  boden: `if(v<1.5){ vec3 w=vor(p*2.9+4.); float m=f3(p*4.6); base=mix(uB,uA,smoothstep(.32,.62,m)); float fo=step(.55,w.z)*(1.-smoothstep(.30,.33,w.x)); float ri=.5+.5*sin(w.x*62.); base=mix(base,mix(uC,uD,ri),fo); base*=.8+.3*smoothstep(.0,.16,w.y); gl=.15+.4*fo; }
    else if(v<2.5){ vec3 w=vor(p*3.1+2.); float R=.14+.26*fract(w.z*7.),s=1.-smoothstep(R,R+.04,w.x+.09*n3(p*13.)); base=mix(uB,uA,smoothstep(-1.1,.5,p.y)); base=mix(base,mix(uC,uD,step(.5,fract(w.z*13.))),s); gl=.7; }
    else if(v<3.5){ float s=p.z>.62?.5+.4*sin(length(p.xz-vec2(.0,.6))*22.):fract(p.z*5.2),m=smoothstep(.25,.5,abs(p.x)); base=mix(uA,uB,smoothstep(.1,1.,s)); base=mix(base,uC,(1.-smoothstep(.0,.16,s))*.85); base=mix(base,uD,smoothstep(.62,.7,n3(p*8.))*.4*m); em=uD*(1.-smoothstep(.0,.05,abs(abs(p.x)-.27)))*.35; gl=.95; me=.1; }
    else if(v<4.5){ float an=atan(p.y,p.x),R=length(p.xy),k=.5+.5*sin(an*30.); vec3 ir=.5+.5*cos(6.283*(vec3(.0,.33,.67)+R*.9+n3(p*2.4)*.7+nv*.5)); base=mix(uB,uA,k); base=mix(base,uC,smoothstep(.5,.62,n3(vec3(R*7.,an*2.,2.)))*.6); base=mix(base,ir*1.05,.34); em=ir*pow(1.-nv,2.)*.35; gl=1.; me=.15; }
    else if(v<5.5){ vec3 w=vor(p*4.); float g=smoothstep(.46,.56,f3(p*3.)+.35*(p.y+.1)); base=mix(uB,uD,smoothstep(.05,.3,w.y)*(.6+.4*w.z)); base=mix(base,mix(uC*.6,uC,n3(p*9.)),g); gl=.15; }
    else if(v>6.5&&v<7.5){ float w=n3(p*vec3(13.,2.6,13.)+n3(p*3.)*2.),x=n3(p*vec3(30.,4.,30.)); base=mix(uB,uA,smoothstep(.2,.75,w*.65+x*.35)); base=mix(base,uC,smoothstep(.62,.9,w)*.45); float sn=smoothstep(.50,.62,p.y+.22*n3(p*5.)); base=mix(base,vec3(.90,.96,1.),sn); gl=.1; }
    else if(v>8.5&&v<9.5){ vec3 w=vor(p*4.2); base=mix(uB,uA,smoothstep(-.5,.5,p.y+.4*n3(p*4.))); float rg=1.-smoothstep(.0,.045,abs(w.x-.26)); base=mix(base,uC,step(.4,w.z)*(1.-smoothstep(.24,.28,w.x))*.65); em=uD*rg*step(.4,w.z)*(.55+.3*sin(uT*1.6+w.z*20.)); gl=.55; }
    else if(v>10.5){ float w=f3(p*5.),zu=smoothstep(.7,.0,length(p-vec3(0.,-.1,0.))); base=mix(uB,uA,smoothstep(.3,.62,w)); vec3 k=vor(p*5.); float pt=(1.-smoothstep(.13,.17,k.x))*step(.55,k.z); base=mix(base,uC,pt*.9); em=uD*.8*(1.-smoothstep(.15,1.2,length(p-vec3(0.,-.15,0.))))+uC*pt*.25; gl=.15; }
    else { float w=f3(p*6.),r2=abs(f3(p*2.6+v)-.5); base=mix(uB,uA,smoothstep(.28,.6,w)); base*=.55+.45*smoothstep(.0,.035,r2); base=mix(base,uC,smoothstep(.35,.8,n.y+.9*(f3(p*3.)-.5))*(v<6.5?.75:.0)); if(v>9.5) em=uD*(1.-smoothstep(.0,.03,r2))*(.5+.25*sin(uT*1.5+p.y*5.)); gl=.4; }`,
  boden2: `if(v<5.5){ float w=n3(p*1.8+vec3(0.,uT*.05,uT*.03)); vec3 ir=.5+.5*cos(6.283*(vec3(.0,.33,.67)+w*2.6+nv*.8)); float sl=n3(p*2.6+4.-uT*.04); base=mix(vec3(.10,.04,.20),vec3(.26,.10,.42),w); em=ir*(.10+.5*smoothstep(.38,.72,sl))+vec3(.5,.6,1.)*(1.-smoothstep(.0,.03,abs(sl-.5)))*.25; gl=1.; me=.1; }
    else if(v<8.5){ vec3 d=normalize(transpose(vRot)*(vW-cameraPosition)); d=normalize(d-.22*q); vec3 a[10]=vec3[10](vec3(-.02,.10,.0),vec3(.0,.0,.0),vec3(.13,.17,.0),vec3(.03,.06,.03),vec3(.03,.06,-.03),vec3(.0,.02,.03),vec3(.0,.02,-.03),vec3(-.06,-.03,.03),vec3(-.06,-.03,-.03),vec3(.17,.17,.0)); vec3 b[10]=vec3[10](vec3(.06,.10,.0),vec3(-.34,-.20,.0),vec3(.14,.17,.0),vec3(.26,-.18,.26),vec3(.26,-.18,-.26),vec3(.05,-.30,.34),vec3(.05,-.30,-.34),vec3(-.28,-.40,.26),vec3(-.28,-.40,-.26),vec3(.30,-.04,.0)); float R[10]=float[10](.115,.062,.085,.014,.014,.014,.014,.014,.014,.014);
      float s=1.; vec3 o=(p-vec3(.0,-.2,0.))*.66; for(int i=0;i<10;i++){ vec3 ba=b[i]-a[i],oa=o-a[i]; float bd=dot(ba,d),t=clamp((dot(ba,oa)-bd*dot(oa,d))/(dot(ba,ba)-bd*bd+1e-4),0.,1.); s=min(s,length(cross(a[i]+ba*t-o,d))-R[i]); }
      float fl=0.; for(int i=0;i<2;i++){ float z=i==0?1.:-1.; vec3 c=vec3(-.17,.17+.05*z,.15*z),k=vec3(3.6,8.5,7.),u=(c-o)*k,e=normalize(d*k); float x=length(cross(u,e)); fl=max(fl,(1.-smoothstep(.93,1.,x))*(.55+.45*smoothstep(.72,.92,x))); }
      vec3 w=vor(p*2.6-d*.5); float bl=1.-smoothstep(.06,.10,w.x),sw=f3(p*2.-d*.7); vec3 am=mix(uC,uA,smoothstep(.15,.9,nv*.75+.45*(sw-.3))); am=mix(am,uB,smoothstep(.5,.75,sw)*.35); base=mix(am,vec3(.72,.24,.10),fl*.6); base=mix(base,vec3(.20,.03,.05),1.-smoothstep(-.004,.014,s)); em=am*(.02+.16*smoothstep(.2,.95,nv))*smoothstep(-.01,.05,s)*(1.-fl*.7)+uB*bl*.3; em+=uA*pow(1.-nv,3.)*.4; glow=.3; gl=1.; }
    else if(v>10.5&&length(p.xz)>.8){ float w=f3(p*6.+vec3(0.,uT*.35,0.)),x=n3(p*vec3(5.,16.,5.)); base=mix(vec3(.80,.10,.12),vec3(1.,.46,.10),smoothstep(.3,.6,w)); base=mix(base,vec3(1.,.86,.42),smoothstep(.58,.74,w+.12*x)); em=vec3(1.,.55,.2)*pow(1.-nv,2.)*.5; glow=.75; }
    else if(v>10.5){ float h=clamp((p.y+.3)/.9,0.,1.),x=length(p.xz-vec2(.02,.0))*3.2+h*.8+.35*(n3(p*vec3(9.,4.,9.)-vec3(0.,uT*2.4,0.))-.5); base=mix(vec3(1.,.95,.55),vec3(1.,.62,.12),smoothstep(.15,.55,x)); base=mix(base,vec3(.95,.16,.14),smoothstep(.6,1.15,x)); glow=.8; }
    else { float h=f3(p*3.6),l=smoothstep(.47,.49,h); base=mix(mix(uD*.3,uD,smoothstep(.3,.47,h)),mix(vec3(.05,.42,.30),vec3(.55,.95,.30),smoothstep(.5,.68,h+.1*n3(p*20.))),l); em=uD*(1.-l)*.35+vec3(.7,1.,.4)*(1.-smoothstep(.0,.012,abs(h-.48)))*.5; gl=.9-.7*l; }`,
  welten: {
    farnwiege: {
      f: ['#a0f06a', '#1a8a6a', '#ffe0a0', '#c8703a'], v: 1, bau: (b) => {
        b.neig = 0.2; b.luft = ['#8affb0', 0.4]; const k = vnoise(9); b.koerper((v) => 0.8 + 0.05 * k(v.x * 2, v.y * 2, v.z * 2), 18);
        // Farnschnecken: eine riesige am Pol, zwei kleinere
        const schnecke = (d: P, h: number, dr: number, um: number): void => { const p: P[] = [v3(0, -0.04, 0), v3(-0.05 * h, h * 0.35, 0), v3(-0.02 * h, h * 0.68, 0)]; for (let i = 0; i <= 18; i++) { const a = Math.PI - i * 0.74, r = h * 0.36 * (1 - i / 21); p.push(v3(h * 0.34 + Math.cos(a) * r, h * 0.92 + Math.sin(a) * r, 0)); } const c = new THREE.CatmullRomCurve3(p), w: Anstrich['um'] = { art: 'wiege', t: 0.9, amp: 0.05, ph: um, piv: b.punkt(d), ax: v3(0, 0, 1) }; b.teil(b.auf(schlauch(p, (t) => h * (0.1 - 0.05 * t), b.n(70, 28), b.n(8, 5)), d, 1, 0.02, dr), { s: 'laub', c: '#b8ff6a', c2: '#2a9a5a', um: w });
          const m = b.n(30, 14); for (let i = 3; i < m; i++) { const t = i / m, o = c.getPointAt(t), tg = c.getTangentAt(t), aus = v3(-tg.y, tg.x, 0); for (const s of [-1, 1]) b.teil(b.auf(F.stelle(F.kegel(h * 0.035, h * 0.2 * (1 - t * 0.75), 4), o.clone().addScaledVector(aus, h * 0.05), aus.clone().add(v3(0, 0, s * 0.9))), d, 1, 0.02, dr), { s: 'laub', c: '#f0ff8a', c2: '#5ae06a', um: w }); } };
        schnecke(v3(0.1, 1, 0.1), 0.8, 0.2, 0); schnecke(v3(-0.8, 0.5, 0.55), 0.5, 2.6, 1); schnecke(v3(0.85, 0.4, 0.45), 0.5, 0.2, 2); schnecke(v3(0.1, 0.2, -1), 0.5, 0.4, 3); schnecke(v3(0.2, -0.95, 0.3), 0.42, 1, 4);
        b.streu(18, (z, i) => i % 3 === 0 ? zapfen(0.26 + 0.1 * z.next()) : [{ g: farnbusch(b, 0.4, b.n(6, 3), 6), a: i % 2 ? { s: 'laub', c: '#b0ff6a', c2: '#2aa85a', glow: 0.15 } : { s: 'laub', c: '#6affb8', c2: '#1a9a80', glow: 0.15 } }], { wo: (v) => v.y < 0.8, tief: 0.015 });
        // Urlibelle als Trabant
        const li = fuege(F.stab(0.1, 1.3).rotateZ(Math.PI / 2).translate(-0.5, 0, 0), F.kugel(0.24, 2).translate(0.35, 0, 0), F.kugel(0.17, 2).translate(0.62, 0.05, 0.1), F.kugel(0.17, 2).translate(0.62, 0.05, -0.1)); b.mond(li.rotateY(Math.PI / 2), { s: 'glanz', c: '#ff5a8a', c2: '#7a2ae0' }, { r: 1.38, size: 0.2, t: -0.6, neig: 0.35 });
        b.mond(fuege(...[-1, 1].flatMap((s) => [0.3, 0.05].map((x) => F.blatt(0.16, 0, 2).scale(1.1, 1.1, 1.1).rotateX(s * 1.5).rotateY(-s * 0.15).translate(x, 0.08, 0)))).rotateY(Math.PI / 2), { s: 'licht', c: '#c8fff4', c2: '#6ad8ff' }, { r: 1.38, size: 0.2, t: -0.6, neig: 0.35 });
        b.funken({ n: 22, c: '#f0ffa0', c2: '#8affc0', art: 'glueh', size: 1, r: 1.05 });
      },
    },
    schluepfling: {
      f: ['#fff6dc', '#ffc8b0', '#2ac0b0', '#ff8a5a'], v: 2, bau: (b) => {
        b.neig = -0.12; b.kipp = 0.12; b.tempo = 0.2; const n = b.n(56, 28), zack = 14, schale = (u: number, w: number, s: number): P => { const a = -u * 6.2832, zz = Math.abs(((u * zack) % 1) - 0.5) * 2, h0 = s > 0 ? 0.24 + 0.26 * zz + 0.05 * Math.sin(u * 19) : 1.571, e = s > 0 ? -1.571 + (h0 * 0.62 + 1.571) * w : 0, r = 0.98; return v3(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * 1.02 - 0.42, Math.sin(a) * Math.cos(e) * r); };
        b.teil(tuch((u, w) => schale(u, w, 1), n, b.n(16, 8)), { s: 'boden' }); b.teil(tuch((u, w) => schale(1 - u, w, 1).multiplyScalar(1).sub(v3(0, -0.42, 0)).multiplyScalar(0.94).add(v3(0, -0.41, 0)), n, b.n(8, 4)), { s: 'matt', c: '#ffe8c8', c2: '#c8708a' });
        // der Kleine: Kopf, Schnauze, große Augen, Pfoten auf dem Rand
        const ha: Anstrich = { s: 'fels', c: '#7af07a', c2: '#2aa87a' }, um = { art: 'schweb' as const, t: 1.3, amp: 0.05 }, H = (a: Anstrich): Anstrich => ({ ...a, um }), d = b.n(9, 4);
        b.teil(ei(v3(0, -0.15, 0), 0.68, 0.7, 0.62, d), H(ha)); b.teil(ei(v3(0, 0.52, 0.06), 0.58, 0.5, 0.52, d), H(ha)); b.teil(ei(v3(0, 0.38, 0.46), 0.4, 0.26, 0.34, d), H({ s: 'fels', c: '#b8ff9a', c2: '#5ad08a' }));
        for (const s of [-1, 1]) {
          auge(b, v3(s * 0.3, 0.66, 0.42), 0.17, v3(s * 0.25, 0.05, 1), um); b.teil(F.kugel(0.03, 1).translate(s * 0.13, 0.52, 0.76), H({ s: 'matt', c: '#1a6a5a' })); b.teil(ei(v3(s * 0.42, 0.4, 0.5), 0.09, 0.05, 0.05, 3), H({ s: 'matt', c: '#ff9ab0' }));
          b.teil(ei(v3(s * 0.46, 0.1, 0.72), 0.13, 0.1, 0.13, b.n(4, 2)), H(ha)); for (let i = -1; i <= 1; i++) b.teil(ei(v3(s * 0.46 + i * 0.075, 0.06, 0.84), 0.03, 0.055, 0.03, 2), H({ s: 'glanz', c: '#fff2c8', c2: '#ffc88a' }));
        }
        b.teil(schlauch([v3(-0.24, 0.32, 0.72), v3(0, 0.24, 0.81), v3(0.24, 0.32, 0.72)], () => 0.018, b.n(10, 5), 5), H({ s: 'matt', c: '#1a6a5a' })); b.teil(F.kegel(0.04, 0.09, 5).rotateX(Math.PI).translate(0.1, 0.28, 0.79), H({ s: 'glanz', c: '#ffffff' }));
        // Schalenhut mit Zacken und kleine Kammstacheln
        b.teil(tuch((u, w) => { const a = -u * 6.2832, zz = Math.abs(((u * 11) % 1) - 0.5) * 2, e = 0.05 + 0.34 * zz * (1 - w) + w * 1.52; return v3(Math.cos(a) * Math.cos(e) * 0.6, Math.sin(e) * 0.56, Math.sin(a) * Math.cos(e) * 0.6); }, b.n(44, 22), b.n(9, 5)).rotateZ(-0.24).rotateX(-0.16).translate(0.05, 0.84, -0.04), H({ s: 'boden' }));
        for (let i = 0; i < 4; i++) b.teil(F.stelle(F.kegel(0.09, 0.2, 5), v3(0, 0.5 - i * 0.22, -0.46 - 0.06 * i), v3(0, 0.3, -1)), H({ s: 'glanz', c: '#ffb04a', c2: '#ff6a5a' }));
        // Schalensplitter schweben daneben
        for (let i = 0; i < 7; i++) { const p = pol(i * 0.9 + 0.4, 1.15 + 0.2 * b.z.next(), -0.1 + 0.6 * b.z.next()); b.teil(F.platte([[-0.1, -0.05], [0.08, -0.08], [0.11, 0.04], [0, 0.1]], 0.03).rotateX(i).rotateY(i * 2).translate(p.x, p.y, p.z), { s: 'glanz', c: i % 2 ? '#fff6dc' : '#2ac0b0', c2: '#ffc8b0', um: { art: 'schweb', t: 1, amp: 0.06, ph: i * 2 } }); }
        b.funken({ n: 20, c: '#fff6c0', c2: '#8affd8', art: 'glueh', size: 1.2, r: 1.25 });
      },
    },
    trilobit: {
      f: ['#3ad8d0', '#3a2aa8', '#ffc04a', '#ff6ab0'], v: 3, bau: (b) => {
        b.neig = 0.18; b.kipp = 0.72; b.tempo = 0.25;
        // Panzer: Umriss über die Länge, drei Lappen quer, Stufen je Glied
        const br = (t: number): number => 0.98 * Math.sin(Math.PI * Math.min(1, 0.09 + t * 0.9)) ** 0.55 * (1 - 0.18 * t), S = 5.2;
        const pan = (s: number) => (u: number, w: number): P => { const z = 1.28 - 2.56 * u, x = (w * 2 - 1) * s, a = Math.abs(x), B = br(u), lap = 0.24 * Math.exp(-((a / 0.26) ** 4)) + 0.26 * (1 - a * a) ** 0.6, kopf = Math.max(0, Math.min(1, (z - 0.52) * 6)), st = kopf < 1 ? 0.12 * (1 - ((z * S) % 1 + 1) % 1) * (1 - kopf) : 0; return v3(x * B, (lap + st * (1 - a * a * 0.5) + 0.1 * kopf * Math.exp(-(a * a) / 0.09)) * Math.min(1, B * 1.6) * Math.min(1, u * 7, (1 - u) * 9) ** 0.5, z - 0.16 * a * a * (1 - kopf)); };
        b.teil(tuch((u, w) => pan(1)(u, 1 - w), b.n(92, 40), b.n(30, 12)), { s: 'boden' }); b.teil(tuch((u, w) => { const p = pan(1)(u, w); p.y *= -0.22; return p; }, b.n(20, 10), b.n(8, 4)), { s: 'fels', c: '#ffb08a', c2: '#a04a8a' });
        for (const s of [-1, 1]) {
          for (let i = 0; i < 9; i++) { const z = 0.42 - i / S, B = br((1.28 - z) / 2.56); b.teil(F.stelle(F.kegel(0.065, 0.32 - 0.01 * i, 5), v3(s * B * 0.95, 0.03, z - 0.14), v3(s, -0.1, -0.75 - i * 0.05)), { s: 'glanz', c: '#ffd06a', c2: '#ff7a5a' }); if (i < 11) b.teil(schlauch([v3(s * B * 0.6, -0.05, z), v3(s * B * 1.08, 0.02, z + 0.05), v3(s * (B * 1.2 + 0.05), -0.2, z + 0.03)], (t) => 0.034 * (1.1 - t), b.n(6, 4), 5), { s: 'fels', c: '#ff9ab0', c2: '#a03a8a', um: { art: 'wiege', t: 2, amp: 0.14, ph: i * 0.8 + s, piv: v3(s * B * 0.6, 0, z), ax: v3(0, 1, 0) } }); }
          // Wangenstachel, Facettenauge, Fühler
          b.teil(schlauch([v3(s * 0.86, 0.05, 0.86), v3(s * 1.05, 0.03, 0.45), v3(s * 1.12, 0, -0.1)], (t) => 0.085 * (1 - t) + 0.004, b.n(12, 6), 6), { s: 'glanz', c: '#ffd06a', c2: '#ff7a5a' });
          b.teil(ei(v3(s * 0.45, 0.36, 0.86), 0.12, 0.17, 0.17, b.n(5, 2)), { s: 'kristall', c: '#ffe88a', c2: '#ff5a2a', glow: 0.25 });
          b.teil(schlauch([v3(s * 0.18, 0.05, 1.18), v3(s * 0.4, 0.22, 1.48), v3(s * 0.75, 0.34, 1.52), v3(s * 0.96, 0.2, 1.36)], (t) => 0.028 * (1.15 - t), b.n(16, 8), 5), { s: 'fels', c: '#ff9ab0', c2: '#a03a8a', um: { art: 'wiege', t: 1.2, amp: 0.09, ph: s, piv: v3(s * 0.18, 0.05, 1.18), ax: v3(0, 1, 0) } });
        }
        b.funken({ n: 24, c: '#8afff0', c2: '#ffb0e0', art: 'steig', size: 1, r: 1.25 });
      },
    },
    ammonshorn: {
      f: ['#fff0e0', '#ff8aa8', '#4ad0e0', '#a06aff'], v: 4, bau: (b) => {
        b.neig = 0.05; b.kipp = 0.12; b.tempo = 0.2; const p: P[] = [], N = 46, W = 17.4, R = (a: number): number => 0.92 * Math.exp((a - W) * 0.142);
        for (let i = 0; i <= N; i++) { const a = (i / N) * W, r = R(a); p.push(v3(Math.cos(a) * r, Math.sin(a) * r, 0)); }
        const c = new THREE.CatmullRomCurve3(p), wink = (t: number): number => { const q = c.getPointAt(t); return Math.hypot(q.x, q.y); };
        b.teil(schlauch(p, (t) => wink(t) * 0.44, b.n(170, 70), b.n(14, 8)), { s: 'boden' });
        // Tier schaut aus der Öffnung: Kopf, Auge, Fangarme
        const e = c.getPointAt(1), dir = c.getTangentAt(1), ra = 0.92 * 0.44; b.teil(F.stelle(F.reif(ra * 0.98, 0.05, b.n(28, 14)), e, dir), { s: 'glanz', c: '#ffe0b0', c2: '#ff8a7a' });
        const ha: Anstrich = { s: 'glanz', c: '#ff7a3a', c2: '#d02a7a' }; b.teil(F.stelle(ei(v3(0, 0.12, 0), 0.33, 0.36, 0.33, b.n(7, 3)), e, dir), ha); for (const s of [-1, 1]) auge(b, e.clone().addScaledVector(dir, 0.2).add(v3(0.0, 0, s * 0.29)), 0.105, v3(dir.x * 0.4, dir.y * 0.4, s));
        const q1 = v3(0, 0, 1), q2 = dir.clone().cross(q1); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, o = q1.clone().multiplyScalar(Math.cos(a)).addScaledVector(q2, Math.sin(a)), l = 0.5 + 0.25 * ((i * 0.618) % 1), m = e.clone().addScaledVector(dir, 0.32); b.teil(schlauch([m.clone().addScaledVector(o, 0.12), m.clone().addScaledVector(o, 0.26).addScaledVector(dir, l * 0.4), m.clone().addScaledVector(o, 0.38).addScaledVector(dir, l * 0.8), m.clone().addScaledVector(o, 0.24).addScaledVector(dir, l * 1.05)], (t) => 0.065 * (1.08 - t), b.n(12, 6), 6), { ...ha, um: { art: 'wiege', t: 1.3, amp: 0.13, ph: i * 1.3, piv: m, ax: o } }); }
        b.teil(F.kugel(0.13, b.n(5, 2)).scale(1, 1, 1.3), { s: 'glanz', c: '#ffb0c8', c2: '#a06aff' }); b.ring({ c: '#7af8ff', c2: '#ff7ac8', art: 'bogen', r0: 1.45, r1: 1.75, neig: 0.12, alpha: 0.65 }); b.funken({ n: 26, c: '#b0fff8', c2: '#ffd0f0', art: 'steig', size: 1.2, r: 1.2 });
      },
    },
    teergrube: {
      f: ['#7a5a8a', '#4a3060', '#7aea8a', '#a87ab0'], v: 5, bau: (b) => {
        b.neig = 0.1; b.kipp = 0.5; b.tempo = 0.2; const k = vnoise(31), kn: Anstrich = { s: 'fels', c: '#fff6dc', c2: '#d8b0a0' };
        // Scholle mit Uferwulst, darin der Teersee
        const pr = new THREE.CatmullRomCurve3([v3(0.01, -0.92, 0), v3(0.5, -0.78, 0), v3(1.0, -0.4, 0), v3(1.34, -0.02, 0), v3(1.3, 0.14, 0), v3(1.1, 0.17, 0), v3(0.95, 0.08, 0), v3(0.9, -0.06, 0)]);
        b.teil(tuch((u, w) => { const a = -u * 6.2832, q = pr.getPoint(w), f = 1 + 0.11 * k(Math.cos(a) * 2, Math.sin(a) * 2, 4) + 0.08 * (w < 0.6 ? k(Math.cos(a) * 4, q.y * 5, Math.sin(a) * 4) : 0); return v3(Math.cos(a) * q.x * f, q.y, Math.sin(a) * q.x * f); }, b.n(56, 22), b.n(22, 10)), { s: 'boden' });
        b.teil(tuch((u, w) => { const a = -u * 6.2832, r = 1.02 * (1 - w); return v3(Math.cos(a) * r, 0.06 + 0.03 * w, Math.sin(a) * r); }, b.n(40, 20), b.n(8, 4)), { s: 'boden2' });
        for (let i = 0; i < 17; i++) { const a = i * 0.3696, r = 1.05 + 0.1 * b.z.next(); const o = pol(a, r + 0.09, 0.1); if (i % 3) b.teil(flach(F.dreh([[0.15, -0.05], [0.13, 0.08], [0.07, 0.14 + 0.1 * b.z.next()], [0.001, 0.17 + 0.1 * b.z.next()]], 5)).rotateY(i).translate(o.x, o.y, o.z), { s: 'fels', c: '#d8a0f0', c2: '#6a3a90' }); else b.teil(farnbusch(b, 0.42, b.n(6, 3), 6).translate(o.x, o.y, o.z), GRUEN); }
        // Gerippe: Wirbelsäule mit Rippenbögen, Schädel mit Stoßzähnen
        b.teil(schlauch([v3(0.82, 0.1, -0.2), v3(0.5, 0.48, -0.16), v3(0.05, 0.62, -0.05), v3(-0.32, 0.42, 0.02)], () => 0.055, b.n(16, 8), 6), kn);
        for (let i = 0; i < 6; i++) { const x = 0.62 - i * 0.16, y = 0.42 + 0.2 * Math.sin((i + 0.6) * 0.55), h = 0.34 + 0.12 * Math.sin((i + 0.5) * 0.6), z0 = -0.18 + i * 0.03; for (const s of [-1, 1]) b.teil(schlauch([v3(x, y, z0), v3(x, y + 0.06, z0 + s * h * 0.6), v3(x - 0.03, y - 0.14, z0 + s * h), v3(x - 0.05, 0.08, z0 + s * h * 0.82)], (t) => 0.042 - 0.012 * t, b.n(12, 6), 5), kn); b.teil(F.kegel(0.045, 0.16, 5).translate(x, y + 0.02, z0), kn); }
        b.teil(ei(v3(-0.52, 0.38, 0.05), 0.24, 0.27, 0.22, b.n(6, 3)), kn); b.teil(ei(v3(-0.7, 0.22, 0.05), 0.17, 0.18, 0.15, b.n(4, 2)), kn);
        for (const s of [-1, 1]) { b.teil(ei(v3(-0.66, 0.42, 0.05 + s * 0.14), 0.07, 0.08, 0.07, 3), { s: 'glanz', c: '#2a1040', c2: '#6a2a9a' }); b.teil(schlauch([v3(-0.72, 0.18, 0.05 + s * 0.12), v3(-0.98, 0.2, 0.05 + s * 0.3), v3(-1.1, 0.52, 0.05 + s * 0.34), v3(-0.95, 0.8, 0.05 + s * 0.2)], (t) => 0.062 * (1 - t) + 0.006, b.n(14, 7), 7), { s: 'glanz', c: '#ffffff', c2: '#ffd8b0' }); }
        // Blasen, eine riesige
        for (let i = 0; i < 11; i++) { const p = pol(i * 2.4, 0.3 + 0.55 * b.z.next(), 0.14), g = i ? 0.05 + 0.06 * b.z.next() : 0.2; if (!i) p.set(0.3, 0.14, 0.62); b.teil(ei(p, g, g * 0.85, g, b.n(i ? 3 : 7, 2)), { s: 'boden2', um: { art: 'puls', t: 1 + 0.6 * b.z.next(), amp: 0.3, ph: i * 2, piv: p } }); }
        b.funken({ n: 20, c: '#c8a0ff', c2: '#8affc8', art: 'steig', size: 1.2, r: 1.1 });
      },
    },
    urschaedel: {
      f: ['#fff8e4', '#e0a890', '#6ae07a', '#5af0ff'], v: 6, bau: (b) => {
        b.neig = -0.06; b.kipp = 0.14; b.tempo = 0.2; const d = b.n(10, 3), dk: Anstrich = { s: 'matt', c: '#3a1a4a', c2: '#1a0a2a' }, li: Anstrich = { s: 'licht', c: '#4ae0ff', c2: '#1a6aff', um: { art: 'puls', t: 1.6, amp: 0.12, piv: v3(0.05, 0.42, 0) } };
        // Schädel aus Hirnkapsel, Schnauze, Jochbogen; Nasenrücken etwas höher
        b.teil(ei(v3(0.52, 0.28, 0), 0.62, 0.55, 0.52, d), KN); b.teil(ei(v3(-0.42, 0.2, 0), 0.9, 0.4, 0.34, d), KN); b.teil(ei(v3(-1.0, 0.2, 0), 0.38, 0.34, 0.3, d), KN); b.teil(ei(v3(0.98, 0.35, 0), 0.24, 0.42, 0.5, d), KN);
        for (const s of [-1, 1]) {
          b.teil(schlauch([v3(1.1, 0.0, s * 0.42), v3(0.6, -0.08, s * 0.56), v3(0.05, 0.02, s * 0.46), v3(-0.5, 0.06, s * 0.3)], () => 0.09, b.n(14, 7), 7), KN); b.teil(ei(v3(0.1, 0.62, s * 0.36), 0.32, 0.1, 0.12, b.n(5, 3)).rotateZ(-0.05), KN);
          // Augenhöhlen mit Leuchten, Schläfen- und Nasenöffnung
          b.teil(ei(v3(0.1, 0.4, s * 0.36), 0.2, 0.18, 0.14, b.n(6, 2)), dk); b.teil(ei(v3(0.05, 0.4, s * 0.47), 0.11, 0.11, 0.05, b.n(4, 2)), { ...li, um: { ...li.um!, piv: v3(0.05, 0.4, s * 0.47) } }); b.teil(ei(v3(0.62, 0.28, s * 0.46), 0.17, 0.24, 0.1, b.n(5, 2)).rotateZ(0.08), dk); b.teil(ei(v3(-0.42, 0.32, s * 0.28), 0.2, 0.11, 0.09, b.n(5, 2)), dk); b.teil(ei(v3(-1.12, 0.38, s * 0.2), 0.1, 0.075, 0.08, b.n(4, 2)), dk);
        }
        // Unterkiefer, weit offen
        const um = { art: 'wiege' as const, t: 0.9, amp: 0.05, piv: v3(1.0, -0.1, 0), ax: v3(0, 0, 1) };
        for (const s of [-1, 1]) b.teil(schlauch([v3(1.05, -0.02, s * 0.4), v3(0.75, -0.42, s * 0.42), v3(0.1, -0.72, s * 0.32), v3(-0.62, -0.88, s * 0.2), v3(-0.98, -0.84, 0)], (t) => 0.15 - 0.03 * t, b.n(20, 9), 8), { ...KN, um }); b.teil(ei(v3(-0.9, -0.83, 0), 0.24, 0.13, 0.19, b.n(6, 3)), { ...KN, um });
        // Zähne
        const n = b.n(11, 8); for (let i = 0; i < n; i++) { const t = i / (n - 1), x = 0.05 - 1.22 * t, z = 0.3 - 0.13 * t * t, l = 0.2 + 0.13 * Math.sin(t * 9) ** 2; for (const s of [-1, 1]) { b.teil(F.stelle(F.kegel(0.055, l, 6), v3(x, -0.07 + 0.05 * t, s * z), v3(0.18, -1, s * 0.05)), { s: 'glanz', c: '#ffffff', c2: '#ffe0b0' }); if (i < n - 2) b.teil(F.stelle(F.kegel(0.045, l * 0.8, 6), v3(x + 0.18, -0.63 - 0.16 * t, s * (z - 0.02)), v3(0.25, 1, 0)), { s: 'glanz', c: '#ffffff', c2: '#ffe0b0', um }); } }
        // Urwald auf dem Scheitel, Ranke aus dem Auge
        for (let i = 0; i < 11; i++) { const x = 0.95 - i * 0.17, y = 0.78 - 0.26 * Math.max(0, i - 5) * 0.32 - (i < 1 ? 0.05 : 0), z = 0.22 * Math.sin(i * 2.4); if (i % 3 === 1) for (const t of zapfen(0.42)) b.teil(t.g.translate(x, y - 0.03, z), t.a); else b.teil(farnbusch(b, 0.3 + 0.08 * (i % 2), b.n(6, 3), 6).translate(x, y - 0.06, z), i % 2 ? GRUEN : { s: 'laub', c: '#5af0b0', c2: '#0f7a7a' }); }
        for (let i = 0; i < 5; i++) { const p = v3(0.6 - i * 0.3, 0.86 - 0.05 * i, 0.3 - 0.1 * (i % 3)); b.teil(F.stern(5, 0.4, 0.03).scale(0.075, 0.075, 1).rotateX(-0.6).translate(p.x, p.y, p.z), { s: 'glanz', c: '#ff7ab8', c2: '#ffd0e8' }); }
        b.funken({ n: 26, c: '#8af4ff', c2: '#c8ffa0', art: 'glueh', size: 1.2, r: 1.2 });
      },
    },
    zottelberg: {
      f: ['#ff9a5a', '#8a2a5a', '#ffd08a', '#ffffff'], v: 7, bau: (b) => {
        b.neig = 0.02; b.kipp = 0.12; b.tempo = 0.2; const d = b.n(10, 3), k = vnoise(14), stz: Anstrich = { s: 'glanz', c: '#fffaf0', c2: '#ffd0a8' };
        // Rumpf mit hohem Buckel, Kopfkuppel
        b.teil(F.knolle(b.n(18, 6), (v) => 1 + 0.05 * k(v.x * 4, v.y * 4, v.z * 4) + (v.y > 0 && v.x < 0.1 ? 0.12 * v.y : 0)).scale(0.95, 0.78, 0.7).translate(0.32, 0.12, 0), { s: 'boden' }); const um = { art: 'wiege' as const, t: 1, amp: 0.05, piv: v3(-0.4, 0.25, 0), ax: v3(0, 0, 1) };
        b.teil(ei(v3(-0.72, 0.34, 0), 0.44, 0.5, 0.42, d), { s: 'boden', um }); b.teil(ei(v3(-0.72, 0.76, 0), 0.25, 0.2, 0.24, b.n(6, 3)), { s: 'boden', um });
        b.teil(schlauch([v3(-1.0, 0.3, 0), v3(-1.22, 0.0, 0), v3(-1.24, -0.42, 0), v3(-1.38, -0.72, 0), v3(-1.6, -0.66, 0)], (t) => 0.2 - 0.13 * t, b.n(20, 9), b.n(10, 6)), { s: 'boden', um });
        const strahn = (o: P, dir: P, l: number, w: number, a: Anstrich): void => { b.teil(F.stelle(F.kegel(w, l, 5).scale(1, 1, 0.55), o, dir), a); };
        for (const s of [-1, 1]) {
          b.teil(schlauch([v3(-0.96, 0.08, s * 0.24), v3(-1.3, -0.3, s * 0.52), v3(-1.72, -0.22, s * 0.58), v3(-1.84, 0.22, s * 0.36), v3(-1.7, 0.5, s * 0.16)], (t) => 0.105 * (1 - t) ** 0.7 + 0.008, b.n(24, 11), b.n(9, 6)), { ...stz, um }); b.teil(ei(v3(-0.5, 0.36, s * 0.46), 0.17, 0.23, 0.06, b.n(5, 3)), { s: 'boden', um }); auge(b, v3(-1.0, 0.44, s * 0.29), 0.06, v3(-0.7, 0, s * 0.7), um);
          for (const x of [-0.3, 0.92]) { const w = { art: 'wiege' as const, t: 1, amp: 0.09, ph: x * 4 + s * 1.5, piv: v3(x, -0.2, s * 0.36), ax: v3(0, 0, 1) }; b.teil(glied(v3(x, -0.95, s * 0.37), v3(x, -0.2, s * 0.36), 0.23, 0.27, b.n(12, 7)), { s: 'boden', um: w }); b.teil(ei(v3(x, -0.2, s * 0.36), 0.29, 0.25, 0.29, b.n(6, 2)), { s: 'boden', um: w }); for (let i = 0; i < 4; i++) b.teil(F.kugel(0.065, b.n(2, 1)).translate(x - 0.2 + 0.03 * Math.abs(i - 1.5), -0.91, s * 0.37 + (i - 1.5) * 0.1), { s: 'glanz', c: '#ffe8d0', c2: '#ffb0a0', um: w }); }
          // Zottelfransen an Bauch und Kinn
          const m = b.n(13, 8); for (let i = 0; i < m; i++) { const t = i / (m - 1); strahn(v3(-0.45 + 1.55 * t, -0.2 + 0.12 * Math.abs(t - 0.5), s * (0.6 - 0.35 * Math.abs(t - 0.5))), v3(0.06 * Math.sin(i * 3), -1, s * 0.1), 0.42 + 0.14 * Math.sin(i * 2.1), 0.12, { s: 'boden' }); }
          for (let i = 0; i < 4; i++) strahn(v3(-0.66 + 0.1 * i, 0.02, s * 0.33), v3(0.1, -1, s * 0.15), 0.34, 0.09, { s: 'boden', um });
        }
        for (let i = 0; i < 7; i++) strahn(v3(-0.72 + 0.09 * Math.cos(i * 0.9), 0.9, 0.12 * Math.sin(i * 0.9)), v3(Math.cos(i * 0.9), 0.75, Math.sin(i * 0.9)), 0.24, 0.07, { s: 'laub', c: '#ffb06a', c2: '#c04a5a', um }); b.teil(schlauch([v3(1.2, 0.2, 0), v3(1.4, 0.05, 0), v3(1.44, -0.3, 0)], (t) => 0.06 + 0.04 * t - 0.08 * Math.max(0, t - 0.8) * 5 * 0.9, b.n(8, 4), 6), { s: 'boden' });
        // Tannen und Hütte im Schnee auf dem Rücken
        const tanne = (x: number, z: number, h: number): void => { const y = 0.12 + 0.86 * Math.sqrt(Math.max(0, 1 - ((x - 0.32) / 0.98) ** 2 - (z / 0.72) ** 2)) - 0.03; for (const [i, r] of [[0, 0.3], [1, 0.23], [2, 0.15]] as const) { b.teil(flach(F.kegel(h * r, h * 0.45, 7)).translate(x, y + h * (0.1 + i * 0.26), z), { s: 'laub', c: '#3ae0a0', c2: '#0a5a6a' }); b.teil(flach(F.kegel(h * r * 0.6, h * 0.24, 7)).translate(x, y + h * (0.32 + i * 0.26), z), { s: 'matt', c: '#ffffff', c2: '#b0d8ff' }); } };
        for (const [x, z, h] of [[0.55, 0.1, 0.5], [0.8, -0.12, 0.42], [0.02, -0.18, 0.44], [0.3, 0.34, 0.32], [0.98, 0.16, 0.3], [-0.12, 0.16, 0.34]] as const) tanne(x, z, h);
        b.teil(quader(0.2, 0.15, 0.16, 0.02).translate(0.27, 1.04, 0.03), { s: 'holz', c: '#ffb06a', c2: '#a04a5a' }); b.teil(F.platte([[-0.15, 0], [0.15, 0], [0, 0.14]], 0.22).translate(0.27, 1.11, 0.03), { s: 'matt', c: '#ffffff', c2: '#b0d8ff' }); b.teil(F.box(0.05, 0.06, 0.02).translate(0.27, 0.99, 0.115), { s: 'licht', c: '#fff0a0', c2: '#ffb04a' });
        b.funken({ n: 40, c: '#ffffff', c2: '#c8e8ff', art: 'fall', size: 0.9, r: 1.3 });
      },
    },
    bernstein: {
      f: ['#ffb01a', '#ffe88a', '#d8380a', '#6ae0a0'], v: 8, bau: (b) => {
        b.neig = 0.12; b.kipp = 0; b.tempo = 0.28; b.luft = ['#ffb03a', 0.45]; const k = vnoise(17);
        // Tropfen, hängt an einem Zweig
        b.teil(F.knolle(b.n(24, 8), (v) => { const y = v.y; return (0.98 + 0.03 * k(v.x * 2, v.y * 2, v.z * 2)) * (y > 0 ? 1 + 0.34 * y ** 5 : 1 - 0.02 * y * y); }).translate(0, -0.22, 0), { s: 'boden2' });
        b.teil(schlauch([v3(-1.3, 1.1, -0.2), v3(-0.8, 1.02, -0.1), v3(0, 1.12, 0), v3(0.7, 1.24, 0.08), v3(1.12, 1.18, 0.2)], (t) => 0.15 - 0.09 * t, b.n(30, 12), b.n(9, 6)), { s: 'holz', c: '#d0825a', c2: '#5a2448' }); b.teil(schlauch([v3(0.55, 1.22, 0.05), v3(0.72, 1.36, -0.1), v3(0.82, 1.5, -0.16)], (t) => 0.06 * (1.1 - t), b.n(8, 4), 6), { s: 'holz', c: '#d0825a', c2: '#5a2448' }); b.teil(schlauch([v3(-0.95, 1.04, -0.1), v3(-1.1, 0.8, 0.05), v3(-1.22, 0.55, 0.12)], (t) => 0.06 * (1.1 - t), b.n(8, 4), 6), { s: 'holz', c: '#d0825a', c2: '#5a2448' });
        // Harz läuft über die Rinde und tropft
        for (const [x, y, l, r] of [[-0.62, 1.0, 0.34, 0.085], [0.52, 1.1, 0.42, 0.1], [0.98, 1.16, 0.24, 0.07], [-1.16, 0.56, 0.2, 0.06]] as const) { b.teil(schlauch([v3(x, y + 0.12, 0.02), v3(x, y - l * 0.4, 0.05), v3(x, y - l, 0.05)], (t) => r * (t < 0.6 ? 0.75 - 0.4 * t : 0.5 + 1.6 * (t - 0.6) - 6 * Math.max(0, t - 0.88)), b.n(12, 6), 8), { s: 'kristall', c: '#ffd04a', c2: '#ff7a1a', glow: 0.3 }); }
        // Nadelbüschel
        for (const [o, r] of [[v3(1.1, 1.18, 0.2), v3(1, 0.2, 0.3)], [v3(0.82, 1.5, -0.16), v3(0.3, 1, -0.2)], [v3(-1.22, 0.55, 0.12), v3(-0.4, -1, 0.3)], [v3(-0.25, 1.2, 0), v3(-0.3, 1, 0.3)], [v3(-1.28, 1.12, -0.19), v3(-1, 0.4, 0)]] as const) for (let i = 0; i < b.n(13, 8); i++) { const a = i * 2.4, h = 0.25 + 0.55 * ((i * 0.618) % 1); b.teil(F.stelle(F.kegel(0.018, 0.36, 4), o, r.clone().normalize().add(v3(Math.cos(a) * h, Math.sin(a) * h, Math.sin(a * 1.7) * h))), { s: 'laub', c: '#7af0a0', c2: '#0f7a6a' }); }
        b.funken({ n: 34, c: '#ffe08a', c2: '#ffb03a', art: 'glueh', size: 1.4, r: 1.2 });
      },
    },
    langhals: {
      f: ['#4ad8d8', '#6a3ac8', '#a8fff0', '#ffe07a'], v: 9, bau: (b) => {
        b.neig = 0.03; b.kipp = 0.14; b.tempo = 0.18; const k = vnoise(23);
        b.teil(ei(v3(0.18, -0.34, 0), 0.78, 0.5, 0.54, b.n(12, 5)), { s: 'boden' });
        const um = { art: 'wiege' as const, t: 0.7, amp: 0.05, piv: v3(-0.4, -0.2, 0), ax: v3(0, 0, 1) }, hals = [v3(-0.2, -0.3, 0), v3(-0.62, -0.02, 0), v3(-0.86, 0.5, 0), v3(-0.92, 1.02, 0), v3(-1.1, 1.4, 0)];
        b.teil(schlauch(hals, (t) => 0.34 - 0.24 * Math.min(1, t * 1.25) + 0.02 * t, b.n(34, 14), b.n(14, 8)), { s: 'boden', um }); b.teil(ei(v3(-1.12, 1.36, 0), 0.21, 0.16, 0.15, b.n(7, 3)), { s: 'boden', um }); b.teil(ei(v3(-1.32, 1.3, 0), 0.17, 0.1, 0.12, b.n(6, 2)), { s: 'boden', um }); b.teil(ei(v3(-1.14, 1.5, 0), 0.09, 0.07, 0.08, b.n(4, 1)), { s: 'boden', um });
        for (const s of [-1, 1]) { auge(b, v3(-1.18, 1.42, s * 0.11), 0.055, v3(-0.4, 0, s), um); for (const x of [-0.24, 0.62]) { const w = { art: 'wiege' as const, t: 0.9, amp: 0.1, ph: x * 4 + s * 1.5, piv: v3(x, -0.5, s * 0.3), ax: v3(0, 0, 1) }; b.teil(glied(v3(x - 0.02, -1.24, s * 0.36), v3(x, -0.4, s * 0.3), 0.16, 0.23, b.n(12, 7)), { s: 'boden', um: w }); for (let i = -1; i <= 1; i++) b.teil(F.kugel(0.05, b.n(2, 1)).translate(x - 0.16, -1.2, s * 0.36 + i * 0.09), { s: 'glanz', c: '#fff2c0', c2: '#ffb08a', um: w }); } }
        b.teil(schlauch([v3(0.75, -0.3, 0), v3(1.05, -0.38, 0.06), v3(1.3, -0.12, 0.16), v3(1.36, 0.32, 0.12), v3(1.22, 0.62, 0)], (t) => 0.3 * (1 - t) ** 1.2 + 0.012, b.n(24, 10), b.n(10, 6)), { s: 'boden', um: { art: 'wiege', t: 0.8, amp: 0.06, ph: 1, piv: v3(0.8, -0.3, 0), ax: v3(0, 0, 1) } });
        // Insel auf dem Rücken: Fels, See, Wasserfall, Urwald, kleiner Vulkan
        b.teil(F.knolle(b.n(13, 5), (v) => (1 + 0.13 * k(v.x * 3, v.y * 3, v.z * 3)) * (v.y > 0.1 ? 0.5 : 1)).scale(0.76, 0.5, 0.6).translate(0.24, 0.12, 0), { s: 'fels', c: '#c88ae0', c2: '#5a2a8a' }); b.teil(F.knolle(b.n(9, 4), (v) => 1 + 0.12 * k(v.x * 3 + 4, v.y * 3, v.z * 3)).scale(0.72, 0.16, 0.56).translate(0.24, 0.24, 0), GRUEN);
        b.teil(ei(v3(0.05, 0.355, 0.22), 0.27, 0.05, 0.2, b.n(6, 3)), { s: 'wasser', c: '#b0fff8', c2: '#1a9ae0' }); b.teil(schlauch([v3(0.02, 0.37, 0.36), v3(-0.02, 0.36, 0.6), v3(-0.04, 0.1, 0.68), v3(-0.05, -0.42, 0.66)], (t) => 0.075 + 0.03 * t, b.n(14, 7), 7), { s: 'wasser', c: '#e8ffff', c2: '#3ab8f0' }); for (let i = 0; i < 4; i++) { const p = v3(-0.05 + (i - 1.5) * 0.08, -0.44, 0.66); b.teil(F.kugel(0.075, b.n(2, 1)).translate(p.x, p.y, p.z), { s: 'licht', c: '#ffffff', c2: '#a8f0ff', um: { art: 'puls', t: 2, amp: 0.3, ph: i * 2, piv: p } }); }
        b.teil(F.dreh([[0.36, 0], [0.22, 0.26], [0.13, 0.52], [0.08, 0.48]], b.n(12, 7)).translate(0.48, 0.3, -0.12), { s: 'fels', c: '#e08ab0', c2: '#6a2a7a' }); b.teil(F.kugel(0.1, 2).translate(0.48, 0.79, -0.12), { s: 'licht', c: '#fff0a0', c2: '#ff7a3a', um: { art: 'puls', t: 2, amp: 0.15, piv: v3(0.48, 0.79, -0.12) } });
        for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.3 + 0.32 * ((i * 0.618) % 1), x = 0.24 + Math.cos(a) * r, z = Math.sin(a) * r * 0.8; if (Math.hypot(x - 0.05, z - 0.22) < 0.24 || Math.hypot(x - 0.48, z + 0.12) < 0.2) continue; if (i % 2) for (const t of zapfen(0.34)) b.teil(t.g.translate(x, 0.32, z), t.a); else b.teil(farnbusch(b, 0.26, b.n(6, 3), 5).translate(x, 0.32, z), i % 4 ? GRUEN : { s: 'laub', c: '#ff9ad0', c2: '#a02a8a' }); }
        // Wolkenkranz um den Kopf, Flugsaurier kreisen
        for (let i = 0; i < 9; i++) { const a = i * 0.698, p = pol(a, 0.36, 1.06).add(v3(-0.93, 0.04 * Math.sin(i * 2), 0)); b.teil(ei(p, 0.13, 0.085, 0.13, b.n(4, 1)), { s: 'matt', c: '#ffffff', c2: '#d8c8ff', glow: 0.35, um: { art: 'dreh', t: 0.25, piv: v3(-0.93, 1, 0) } }); }
        for (let i = 0; i < 3; i++) b.mond(fuege(doppelt(F.netz([0, 0, 0.35, 1.3, 0.35, -0.2, 0, 0, -0.35, -1.3, 0.35, -0.2], [0, 1, 2, 0, 2, 3])), F.stelle(F.kegel(0.12, 0.8, 4), v3(0, 0.05, 0.25), v3(0, 0.1, 1))), { s: 'glanz', c: '#ffb04a', c2: '#ff5a6a' }, { r: 1.05 + 0.12 * i, size: 0.13, t: 0.55, ph: i * 2.2, neig: 0.35 });
        b.funken({ n: 40, c: '#ffe88a', c2: '#8affe8', art: 'glueh', size: 1.2, r: 1.2 });
      },
    },
    rippenkaefig: {
      f: ['#fffaf0', '#b0a0d8', '#ffffff', '#2af0d0'], v: 10, bau: (b) => {
        b.neig = 0.06; b.kipp = 0.1; b.tempo = 0.2; b.luft = ['#4affd0', 0.4]; const d = b.n(8, 3);
        b.teil(F.kugel(0.6, b.n(15, 6)), { s: 'boden2' }); for (const o of b.orte(b.gross ? 13 : 9)) b.teil(F.stelle(farnbusch(b, 0.24, b.n(4, 3), 5), o.clone().multiplyScalar(0.59), o), GRUEN);
        // Wirbelsäule: vom Schädel über den Rücken, unten herum nach vorn eingerollt
        const w = new THREE.CatmullRomCurve3([v3(0, 1.12, 0.32), v3(0, 1.02, -0.12), v3(0, 0.62, -0.72), v3(0, 0.05, -0.94), v3(0, -0.55, -0.82), v3(0.05, -1.05, -0.35), v3(0.2, -1.25, 0.3), v3(0.65, -1.15, 0.85), v3(1.15, -0.8, 0.85), v3(1.4, -0.4, 0.45)]), m = b.n(40, 22);
        b.teil(schlauch(w.points, (t) => 0.06 * (1 - 0.85 * t), b.n(50, 24), 6), KN); for (let i = 0; i < m; i++) { const t = i / m, p = w.getPointAt(t), g = 0.135 * (1 - 0.82 * t), ta = w.getTangentAt(t), aus = p.clone().sub(ta.clone().multiplyScalar(p.dot(ta))).normalize(); b.teil(F.stelle(F.zyl(g, g, g * 0.95, 7), p.clone().addScaledVector(ta, -g * 0.4), ta), KN); b.teil(F.stelle(F.kegel(g * 0.5, g * 2.3, 5), p.clone().addScaledVector(aus, g * 0.6), aus.addScaledVector(ta, 0.45)), KN); }
        // Rippen umarmen die Welt
        for (let i = 0; i < 8; i++) { const y = 0.66 - i * 0.18, R = 0.88 * Math.sqrt(1 - (y / 1.15) ** 2) + 0.03, zu = 2.15 + 0.35 * Math.sin(i * 0.5); for (const s of [-1, 1]) { const p: P[] = []; for (let j = 0; j <= 7; j++) { const a = (j / 7) * zu + 0.08; p.push(v3(s * Math.sin(a) * R, y - 0.16 * Math.sin(a) - 0.05 * a, -Math.cos(a) * R * 1.02)); } b.teil(schlauch(p, (t) => 0.056 * (1 - t * 0.75), b.n(24, 9), b.n(7, 4)), KN); } }
        // Schädel mit Hörnern und glühenden Augen
        const S = (g: G, a: Anstrich = KN): void => { b.teil(g.rotateX(0.24).scale(1.18, 1.18, 1.18).translate(0, 1.2, 0.42), a); };
        S(ei(v3(0, 0.06, -0.05), 0.27, 0.23, 0.3, d)); S(ei(v3(0, 0, 0.36), 0.17, 0.12, 0.38, d)); S(ei(v3(0, 0.03, 0.66), 0.13, 0.1, 0.12, b.n(6, 2))); for (const s of [-1, 1]) S(schlauch([v3(s * 0.22, -0.06, -0.12), v3(s * 0.19, -0.26, 0.12), v3(s * 0.12, -0.36, 0.45), v3(0, -0.36, 0.62)], (t) => 0.06 - 0.01 * t, b.n(12, 6), 6));
        for (const s of [-1, 1]) {
          S(ei(v3(s * 0.16, 0.08, 0.16), 0.095, 0.085, 0.09, b.n(5, 1)), { s: 'matt', c: '#2a1a5a' }); S(ei(v3(s * 0.185, 0.08, 0.21), 0.055, 0.055, 0.055, b.n(3, 1)), { s: 'licht', c: '#4affd0', c2: '#0ad0a0' }); S(ei(v3(s * 0.065, 0.09, 0.7), 0.03, 0.04, 0.04, 1), { s: 'matt', c: '#2a1a5a' });
          S(schlauch([v3(s * 0.18, 0.18, -0.12), v3(s * 0.42, 0.34, -0.26), v3(s * 0.62, 0.3, -0.1), v3(s * 0.7, 0.38, 0.14)], (t) => 0.075 * (1 - t) + 0.005, b.n(14, 7), 7), { s: 'glanz', c: '#8a7ae0', c2: '#3affd8' }); for (let i = 0; i < 6; i++) { const x = s * (0.15 - 0.014 * i), z = 0.2 + i * 0.085; S(F.stelle(F.kegel(0.026, 0.13, 5), v3(x, -0.06, z), v3(0, -1, 0)), { s: 'glanz', c: '#ffffff', c2: '#e0d8ff' }); S(F.stelle(F.kegel(0.022, 0.1, 5), v3(x, -0.3 - i * 0.012, z - 0.03), v3(0, 1, 0)), { s: 'glanz', c: '#ffffff', c2: '#e0d8ff' }); }
          // Arme und Krallen halten sie von vorn
          b.teil(schlauch([v3(s * 0.12, 0.66, -0.66), v3(s * 0.72, 0.72, -0.3), v3(s * 1.02, 0.5, 0.05)], (t) => 0.075 - 0.02 * Math.sin(t * 3.14), b.n(12, 6), 7), KN); b.teil(F.kugel(0.095, b.n(3, 1)).translate(s * 1.02, 0.5, 0.05), KN); b.teil(schlauch([v3(s * 1.02, 0.5, 0.05), v3(s * 0.9, 0.25, 0.42), v3(s * 0.56, 0.08, 0.68)], (t) => 0.065 - 0.02 * Math.sin(t * 3.14), b.n(12, 6), 7), KN); b.teil(ei(v3(s * 0.54, 0.07, 0.69), 0.1, 0.08, 0.06, b.n(3, 1)), KN);
          for (let i = 0; i < 4; i++) { const y = 0.17 - i * 0.085, o = v3(s * 0.5, y * 0.8, 0.7); b.teil(schlauch([o, v3(s * 0.34, y * 1.3 + 0.02, 0.76), v3(s * 0.17, y * 1.5 - 0.02, 0.69)], (t) => 0.034 * (1 - t) + 0.006, b.n(8, 4), 5), KN); b.teil(F.stelle(F.kegel(0.02, 0.1, 5), v3(s * 0.19, y * 1.48 - 0.015, 0.7), v3(-s, -0.1, -0.55)), { s: 'glanz', c: '#8a7ae0', c2: '#3affd8' }); }
        }
        b.ring({ c: '#4affd8', c2: '#7a4aff', art: 'staub', r0: 1.35, r1: 1.7, neig: 0.3, alpha: 0.8 }); b.funken({ n: 60, c: '#8affe0', c2: '#e0d0ff', art: 'kreis', size: 1.2, r: 1.15 });
      },
    },
    hoehlentraum: {
      f: ['#8a6ac0', '#3a2470', '#ff7a4a', '#ffa04a'], v: 11, bau: (b) => {
        b.neig = 0.08; b.kipp = 0.42; b.tempo = 0.14; b.luft = ['#ff9a5a', 0.25]; const k = vnoise(41), n = b.n(64, 28), rand = (a: number): number => 0.12 + 0.2 * k(Math.cos(a) * 2, Math.sin(a) * 2, 3) + 0.1 * k(Math.cos(a) * 6, Math.sin(a) * 6, 1);
        // Felsschale mit rauem Rand, innen glatt und vom Feuer beleuchtet
        const R = (a: number, e: number, r: number): P => { const v = v3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), q = r * (1 + (r > 1 ? 0.1 : 0.05) * k(v.x * 3, v.y * 3, v.z * 3)); return v.multiplyScalar(q).add(v3(0, -0.12, 0)); };
        b.teil(tuch((u, w) => R(-u * 6.2832, -1.571 + (1.571 + rand(-u * 6.2832)) * w, 1.12), n, b.n(20, 8)), { s: 'boden' }); b.teil(tuch((u, w) => R(u * 6.2832, -1.571 + (1.571 + rand(u * 6.2832)) * w, 0.95), n, b.n(12, 5)), { s: 'boden' }); b.teil(tuch((u, w) => { const a = -u * 6.2832; return R(a, rand(a), 1.12).lerp(R(a, rand(a), 0.95), w); }, n, 1), { s: 'fels', c: '#c8a0ff', c2: '#6a4ac0' }); b.teil(F.dreh([[0.9, -0.42], [0.4, -0.4], [0.001, -0.38]], b.n(30, 14)), { s: 'boden' });
        // Lagerfeuer
        for (let i = 0; i < 5; i++) b.teil(glied(pol(i * 1.257, 0.3, -0.38), pol(i * 1.257 + 3, 0.05, -0.12), 0.05, 0.04, 6), { s: 'holz', c: '#c0705a', c2: '#4a1a3a' }); for (let i = 0; i < 9; i++) b.teil(F.knolle(1, () => 1, true).scale(0.08, 0.06, 0.08).translate(...(pol(i * 0.698, 0.38, -0.36).toArray() as [number, number, number])), { s: 'fels', c: '#c8a0e0', c2: '#5a3a90' });
        const fl = (h: number, r: number, x: number, z: number, a: Anstrich, ph: number): void => { b.teil(F.dreh([[0.01, 0], [r * 0.8, h * 0.12], [r, h * 0.3], [r * 0.62, h * 0.6], [r * 0.2, h * 0.88], [0.001, h]], b.n(10, 6)).translate(x, -0.3, z), { ...a, um: { art: 'puls', t: 3.2, amp: 0.13, ph, piv: v3(x, -0.3, z) } }); }; const f1: Anstrich = { s: 'boden2' };
        fl(0.92, 0.2, 0, 0, f1, 0); fl(0.62, 0.15, 0.17, 0.06, f1, 1); fl(0.56, 0.14, -0.15, 0.09, f1, 2); fl(0.5, 0.14, 0.02, -0.17, f1, 3); fl(0.42, 0.12, 0.04, 0.17, f1, 1.5);
        // gemalte Tiere laufen im Kreis: Wisent, Hirsch, Pferd, Jäger
        type Q = [number, number][]; const wisent: Q = [[-0.5, 0.1], [-0.47, -0.32], [-0.39, -0.32], [-0.35, -0.04], [-0.1, -0.06], [0.1, -0.08], [0.13, -0.34], [0.21, -0.34], [0.23, -0.06], [0.36, -0.16], [0.5, -0.18], [0.56, -0.04], [0.52, 0.08], [0.6, 0.22], [0.5, 0.17], [0.42, 0.2], [0.3, 0.36], [0.12, 0.38], [-0.1, 0.24], [-0.36, 0.2], [-0.48, 0.2], [-0.6, 0.0], [-0.56, 0.0]], hirsch: Q = [[-0.4, 0.06], [-0.44, -0.42], [-0.38, -0.42], [-0.27, -0.08], [0.1, -0.06], [0.2, -0.42], [0.26, -0.4], [0.24, 0], [0.36, 0.24], [0.52, 0.22], [0.54, 0.28], [0.38, 0.4], [0.28, 0.36], [0.16, 0.15], [-0.2, 0.15], [-0.4, 0.18]], pferd: Q = [[-0.42, 0.06], [-0.56, -0.34], [-0.49, -0.38], [-0.3, -0.08], [0.12, -0.08], [0.36, -0.3], [0.42, -0.25], [0.25, 0.0], [0.4, 0.2], [0.55, 0.08], [0.6, 0.15], [0.46, 0.36], [0.36, 0.42], [0.18, 0.2], [-0.25, 0.15], [-0.4, 0.18], [-0.66, 0.02], [-0.62, -0.05]];
        const geweih = fuege(...[-1, 1].map((s) => schlauch([v3(0.36, 0.38, 0), v3(0.28 + s * 0.06, 0.58, 0), v3(0.36 + s * 0.16, 0.78, 0)], (t) => 0.022 * (1.2 - t), 6, 4)), ...[-1, 1].flatMap((s) => [0.5, 0.64].map((y) => glied(v3(0.3 + s * 0.07, y, 0), v3(0.36 + s * 0.24, y + 0.1, 0), 0.016, 0.006, 4))));
        const jaeger = fuege(F.kugel(0.1, 2).translate(0, 0.38, 0), glied(v3(0, 0.3, 0), v3(-0.06, -0.04, 0), 0.05, 0.05, 5), glied(v3(-0.06, -0.02, 0), v3(0.16, -0.22, 0), 0.035, 0.03, 5), glied(v3(0.16, -0.22, 0), v3(0.12, -0.44, 0), 0.03, 0.025, 5), glied(v3(-0.06, -0.02, 0), v3(-0.3, -0.36, 0), 0.035, 0.025, 5), glied(v3(-0.01, 0.24, 0), v3(-0.24, 0.3, 0), 0.03, 0.025, 5), glied(v3(-0.01, 0.24, 0), v3(0.24, 0.14, 0), 0.03, 0.025, 5), glied(v3(-0.55, 0.34, 0.02), v3(0.45, 0.24, 0.02), 0.016, 0.016, 4), F.stelle(F.kegel(0.05, 0.14, 4), v3(0.45, 0.24, 0.02), v3(1, -0.1, 0)));
        const zug: [G, number][] = [[F.platte(wisent, 0.08), 0.92], [F.platte(pferd, 0.08), 0.8], [fuege(F.platte(hirsch, 0.08), geweih), 0.82], [F.platte(wisent, 0.08), 0.74], [jaeger, 0.85], [F.platte(pferd, 0.08), 0.66]];
        zug.forEach(([g, s], i) => { const a = i * 1.047, y = 0.66 + 0.09 * Math.sin(i * 2.6), ma: Anstrich = { s: 'boden2', um: { art: 'dreh', t: 0.42 } }; for (let q = 0; q < 9; q++) { const z = 0.03 * (1 - q / 11); b.teil(F.kugel(z, b.n(1, 0)).translate(0, y + 0.12 * Math.sin(q * 2.4 + i) - 0.05, 1.12 + 0.05 * Math.sin(q * 5)).rotateY(a - 0.36 - q * 0.05), { s: 'licht', c: '#ffe08a', c2: '#ff7a2a', um: { art: 'dreh', t: 0.42 } }); } b.teil(g.clone().scale(s, s, 1).translate(0, y, 1.12).rotateY(a), ma); });
        // Handabdrücke auf der Außenwand
        const hand = fuege(F.kugel(0.5, 2).scale(0.8, 0.9, 0.3), ...[-0.7, -0.28, 0.05, 0.38].map((a, i) => glied(v3(Math.sin(a) * 0.35, Math.cos(a) * 0.35, 0), v3(Math.sin(a) * 1.0, Math.cos(a) * (i === 0 ? 0.8 : 1.05), 0), 0.12, 0.09, 5)), glied(v3(0.3, -0.05, 0), v3(0.75, 0.3, 0), 0.12, 0.09, 5));
        for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2, e = -0.28 + 0.2 * Math.sin(i * 2.3), p = R(a, e, 1.12), q = p.clone().add(v3(0, 0.12, 0)).normalize(); b.teil(hand.clone().rotateZ(Math.sin(i * 5) * 0.3).scale(0.12, 0.12, 0.05).applyMatrix4(new THREE.Matrix4().lookAt(q, v3(0, 0, 0), v3(0, 1, 0)).setPosition(p.addScaledVector(q, 0.005))), { s: 'licht', c: i % 3 ? '#ff9a5a' : '#ffe0a0', c2: '#ff3a4a' }); }
        b.funken({ n: 70, c: '#ffe08a', c2: '#ff6a4a', art: 'steig', size: 1.2, r: 1.3 });
      },
    },
  },
});
