import * as THREE from 'three';
import type { Fels, Schild } from '../core/data/stages';
import { NOISE } from './glsl';
import { OBER, SONNE, TYP, Typ } from './himmel';
import { col, U } from './mat';
import { RAUSCH } from './rauschbild';
import { TIEF, TIEFTYP, Tief } from './tief';

/**
 * Himmelskörper, Nebel und Galaxien als Schilde: je Ding eine Fläche zur Kamera, das Aussehen rechnet der Shader Punkt für Punkt.
 * Kugeln sind dadurch auf jede Nähe rund, alles zusammen braucht je Art nur einen Zeichenaufruf und kaum Dreiecke.
 */
type Art = 0 | 1; // 0 = Kugel mit Oberfläche, 1 = Gas, Licht und Staub
interface Spiel { t: Typ | Tief; a: string; b: string; /** Ring um die Kugel */ ring?: number }
interface Sorte { art: Art; spiele: Spiel[]; /** Gas und Staub beim Einschlag */ staub: string; glut: string; /** woraus Bruchstücke sind; ohne = zerstäubt */ stein?: Fels }
export const SCHILDE: Record<Schild, Sorte> = {
  mond: { art: 0, staub: '#8a8480', glut: '#ff9a48', stein: 'splitt', spiele: [{ t: 'mond', a: '#b8b2aa', b: '#5e5c60' }, { t: 'mond', a: '#a8988a', b: '#54483f' }, { t: 'mond', a: '#c4c4c8', b: '#74747c' }, { t: 'eis', a: '#cdd6da', b: '#8398a4' }] },
  wueste: { art: 0, staub: '#9a6a4a', glut: '#ff9a48', stein: 'chondrit', spiele: [{ t: 'wueste', a: '#c8774a', b: '#5c3324' }, { t: 'wueste', a: '#c9a171', b: '#6d4a34' }, { t: 'dunst', a: '#c8b496', b: '#86694e' }, { t: 'wueste', a: '#a89078', b: '#3f3632' }] },
  erde: { art: 0, staub: '#7c8a98', glut: '#ffb068', stein: 'chondrit', spiele: [{ t: 'erde', a: '#8fa06a', b: '#2a5f9a' }, { t: 'erde', a: '#b09a62', b: '#245a80' }, { t: 'erde', a: '#6f8f5a', b: '#1f4f8a' }] },
  ozean: { art: 0, staub: '#8ea4b4', glut: '#ffb068', stein: 'eis', spiele: [{ t: 'ozean', a: '#7f9a72', b: '#1d5f96' }, { t: 'ozean', a: '#9aa07a', b: '#1c7a86' }, { t: 'dunst', a: '#a9c4d8', b: '#50779a' }] },
  eiswelt: { art: 0, staub: '#b4c4d0', glut: '#ffc890', stein: 'eis', spiele: [{ t: 'eis', a: '#dfe6e8', b: '#93a9b4' }, { t: 'eis', a: '#cfe0e8', b: '#6f97ac' }, { t: 'eis', a: '#e0d4c4', b: '#a08f80' }] },
  glutwelt: { art: 0, staub: '#5a4640', glut: '#ff7a28', stein: 'schlacke', spiele: [{ t: 'lava', a: '#ff8a40', b: '#4a3c38' }, { t: 'lava', a: '#ffb060', b: '#3c3638' }] },
  gasriese: { art: 0, staub: '#b09478', glut: '#ffc890', spiele: [{ t: 'gas', a: '#d8c0a0', b: '#9a6848' }, { t: 'gas', a: '#d6c8a8', b: '#a88a5c', ring: 1 }, { t: 'gas', a: '#9cb4d0', b: '#4a6a9c' }, { t: 'gas', a: '#c8a08c', b: '#7a4038' }, { t: 'gas', a: '#a9ccd0', b: '#6a9aa6', ring: 0.7 }] },
  ringplanet: { art: 0, staub: '#b8a080', glut: '#ffc890', spiele: [{ t: 'gas', a: '#dcc89c', b: '#a8865a', ring: 1 }, { t: 'gas', a: '#c8d0d4', b: '#7c94a4', ring: 1 }, { t: 'dunst', a: '#c89a78', b: '#7a4a3a', ring: 0.8 }] },
  zwergstern: { art: 0, staub: '#8a4a30', glut: '#ff7a38', spiele: [{ t: 'zwerg', a: '#ff8a48', b: '#7a2a20' }, { t: 'zwerg', a: '#e86a58', b: '#5a1c30' }] },
  sonne: { art: 0, staub: '#d08a40', glut: '#ffb860', spiele: [{ t: 'stern', a: '#ffd890', b: '#f08a28' }, { t: 'stern', a: '#ffe8c0', b: '#f0b058' }] },
  rotstern: { art: 0, staub: '#b04a28', glut: '#ff8048', spiele: [{ t: 'stern', a: '#ffa860', b: '#c83a18' }, { t: 'stern', a: '#ff9060', b: '#a82418' }] },
  blaustern: { art: 0, staub: '#6a90d0', glut: '#b0d0ff', spiele: [{ t: 'stern', a: '#d8e8ff', b: '#6a9cf0' }, { t: 'stern', a: '#e8f0ff', b: '#90b0f4' }] },
  scheibe: { art: 1, staub: '#a87a50', glut: '#ffc080', spiele: [{ t: 'scheibe', a: '#ffc888', b: '#a8542c' }, { t: 'scheibe', a: '#ffd8b0', b: '#8a5a4a' }] },
  puls: { art: 1, staub: '#6a80c0', glut: '#c0d8ff', spiele: [{ t: 'puls', a: '#a0c0ff', b: '#5a6ce0' }, { t: 'puls', a: '#c0e0ff', b: '#4a90c0' }] },
  loch: { art: 1, staub: '#b06a38', glut: '#ffc080', spiele: [{ t: 'loch', a: '#ffc27a', b: '#c0481c' }, { t: 'loch', a: '#ffd8a8', b: '#a8502c' }, { t: 'loch', a: '#d0dcff', b: '#5a70c8' }] },
  haufen: { art: 1, staub: '#b0986a', glut: '#ffe0b0', spiele: [{ t: 'haufen', a: '#ffe4b8', b: '#ffb070' }, { t: 'haufen', a: '#f0f0ff', b: '#a8c4ff' }, { t: 'haufen', a: '#ffd8a0', b: '#ff8a5a' }] },
  altgalaxie: { art: 1, staub: '#b0906a', glut: '#ffdcb0', spiele: [{ t: 'ellipse', a: '#ffe0b4', b: '#c08050' }, { t: 'ellipse', a: '#ffd0a0', b: '#a86848' }, { t: 'haufen', a: '#ffd8a8', b: '#ffa070' }] },
  gaswolke: { art: 1, staub: '#8a4a58', glut: '#ffb0a0', spiele: [{ t: 'nebel', a: '#f08a80', b: '#8a3048' }, { t: 'nebel', a: '#78c0c0', b: '#285a80' }, { t: 'offen', a: '#90b0f0', b: '#3a50a0' }, { t: 'nebel', a: '#e8b080', b: '#7a4030' }] },
  saeule: { art: 1, staub: '#6a4a3c', glut: '#ffc090', spiele: [{ t: 'saeule', a: '#e8b088', b: '#7a4c38' }, { t: 'saeule', a: '#98c8c8', b: '#6a4a40' }] },
  ringnebel: { art: 1, staub: '#5a8088', glut: '#ffb8a0', spiele: [{ t: 'ringnebel', a: '#f0785a', b: '#4aa8a8' }, { t: 'ringnebel', a: '#f0a060', b: '#5a90d0' }, { t: 'ringnebel', a: '#d86a90', b: '#58b890' }] },
  sanduhr: { art: 1, staub: '#a86a50', glut: '#ffc8a0', spiele: [{ t: 'sanduhr', a: '#f0905a', b: '#6ab0c0' }, { t: 'sanduhr', a: '#e87a80', b: '#8a90d8' }] },
  dunkelwolke: { art: 1, staub: '#3c2c30', glut: '#c08070', spiele: [{ t: 'dunkel', a: '#d08868', b: '#4a3038' }, { t: 'dunkel', a: '#a87888', b: '#38283c' }] },
  galaxie: { art: 1, staub: '#8a88b0', glut: '#ffe0c0', spiele: [{ t: 'spirale', a: '#ffd8a8', b: '#7a9cf0' }, { t: 'spirale', a: '#ffe4c0', b: '#90a8e8' }, { t: 'spirale', a: '#ffc890', b: '#a090e8' }] },
  ringgalaxie: { art: 1, staub: '#7a90b8', glut: '#ffe0b0', spiele: [{ t: 'ringgalaxie', a: '#ffd498', b: '#6a9cf0' }, { t: 'ringgalaxie', a: '#ffc888', b: '#70b8c8' }] },
  paar: { art: 1, staub: '#9a80a0', glut: '#ffd0a8', spiele: [{ t: 'paar', a: '#ffcc98', b: '#7a94e8' }, { t: 'paar', a: '#ffd8b0', b: '#a080d0' }] },
  quasar: { art: 1, staub: '#8a80b0', glut: '#fff0d8', spiele: [{ t: 'quasar', a: '#ffe8c8', b: '#8a90f0' }, { t: 'quasar', a: '#e0ecff', b: '#7080e8' }] },
  netz: { art: 1, staub: '#6a7a90', glut: '#ffe0b0', spiele: [{ t: 'netz', a: '#e8b888', b: '#4a4a90' }, { t: 'netz', a: '#b8c8e0', b: '#34588a' }, { t: 'netz', a: '#d8a0b0', b: '#50408a' }] },
  blase: { art: 1, staub: '#806a90', glut: '#e8d0f0', spiele: [{ t: 'blase', a: '#d8c8e8', b: '#4a3a80' }, { t: 'blase', a: '#c8e0e0', b: '#2a5a78' }, { t: 'blase', a: '#e8d0b8', b: '#70404a' }] },
  falte: { art: 1, staub: '#6a7098', glut: '#d8e8ff', spiele: [{ t: 'falte', a: '#b8d0f0', b: '#3a3a80' }, { t: 'falte', a: '#e8c8b0', b: '#5a3060' }] },
  linse: { art: 1, staub: '#8090a0', glut: '#ffe0b0', spiele: [{ t: 'linse', a: '#ffcf90', b: '#6aa0f0' }] },
  tor: { art: 1, staub: '#6a5a90', glut: '#e0d0ff', spiele: [{ t: 'tor', a: '#d8c8ff', b: '#4a4aa0' }] },
  nebel0: { art: 1, staub: '#a06a78', glut: '#ffc8c0', spiele: [{ t: 'nebel', a: '#f4a8a0', b: '#a04a68' }] },
  nebel1: { art: 1, staub: '#5a90a0', glut: '#c0f0ff', spiele: [{ t: 'nebel', a: '#a8e8f0', b: '#2f78a8' }] },
  nebel2: { art: 1, staub: '#a88a50', glut: '#ffe8a8', spiele: [{ t: 'nebel', a: '#ffe0a0', b: '#b87a2c' }] },
  orbital: { art: 1, staub: '#4a7a88', glut: '#c0f0f0', spiele: [{ t: 'orbital', a: '#78d0cc', b: '#c07890' }, { t: 'orbital', a: '#e0b070', b: '#5890c8' }, { t: 'orbital', a: '#a0b8f0', b: '#d89070' }] },
  elektron: { art: 1, staub: '#4a7a98', glut: '#c0e8ff', spiele: [{ t: 'wolke', a: '#90d8f0', b: '#3a70a8' }, { t: 'wolke', a: '#a8e0d0', b: '#3a8088' }] },
  helium: { art: 1, staub: '#6a6a98', glut: '#d8d0ff', spiele: [{ t: 'wolke', a: '#c0b0f0', b: '#5a60a8' }, { t: 'orbital', a: '#b8a8f0', b: '#70a8b8' }] },
  photon: { art: 1, staub: '#9a8058', glut: '#fff0c0', spiele: [{ t: 'wellenpaket', a: '#ffe0a0', b: '#d08850' }, { t: 'wellenpaket', a: '#c0e8ff', b: '#6a90d8' }, { t: 'wellenpaket', a: '#ffc0b0', b: '#b86080' }] },
  quark: { art: 1, staub: '#88507a', glut: '#ffc8d8', spiele: [{ t: 'quark', a: '#f0a0b0', b: '#803860' }, { t: 'quark', a: '#90d8b8', b: '#286a68' }, { t: 'quark', a: '#a0b0f8', b: '#404898' }] },
  trio: { art: 1, staub: '#8a5a68', glut: '#ffd0c0', spiele: [{ t: 'trio', a: '#e8c8b0', b: '#7a4a70' }, { t: 'trio', a: '#c8d8e0', b: '#3a6880' }] },
  gluon: { art: 1, staub: '#4a8878', glut: '#c8ffe8', spiele: [{ t: 'faden', a: '#a0e8c0', b: '#3a8890' }, { t: 'faden', a: '#e8c890', b: '#a06858' }] },
  keim: { art: 0, staub: '#7c9aa8', glut: '#c0f0d0', spiele: [{ t: 'erde', a: '#8fb070', b: '#2a6aa8' }] },
};
const h = (s: number, k: number): number => { const x = Math.sin(s * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
export const spielart = (S: Schild, s: number): Spiel => { const L = SCHILDE[S].spiele; return L[Math.floor(h(s, 1) * L.length)]!; };
const typ = (x: Spiel, art: Art): number => (art ? TIEFTYP[x.t as Tief] : TYP[x.t as Typ]);
/** wie weit die Fläche über den Körper hinausreicht: Ringe und Sternenglut brauchen Platz */
const rand = (x: Spiel, art: Art): number => (art ? 1.36 : x.ring ? 2.3 : x.t === 'stern' ? 2.5 : 1.2);

const VERT = /* glsl */ `attribute vec4 iX,iD,iT; attribute vec3 iA,iB; attribute float iR; uniform vec3 uCore; varying vec2 v; varying vec4 vD,vT; varying vec3 vA,vB,vW; varying float vR,vS;
  void main(){ v=position.xy*iT.w; vD=iD; vT=iT; vA=iA; vB=iB; vR=iR; float k=length(modelMatrix[0].xyz); vS=iX.w*k; vec2 q=v; if(iD.y>.001){ float c=cos(iD.x),s=sin(iD.x); q=vec2(c*q.x+s*q.y,-s*q.x+c*q.y); q*=vec2(1.+iD.y,1./sqrt(1.+iD.y)); q=vec2(c*q.x-s*q.y,s*q.x+c*q.y); }
    vec4 w=modelMatrix*vec4(iX.xyz,1.); w.xy+=q*vS; if(iT.y>0.){ vec2 d=uCore.xy-w.xy; float l=length(d); w.xy+=d*iT.y*GEZ*exp(-max(l-1.2,0.)*1.15); } vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const KUGEL = /* glsl */ `
#ifdef KERN
  uniform mat3 uQ; uniform vec4 uHit[5]; uniform vec4 uHitC[5];
#endif
  uniform float uT,uCorePow; uniform vec3 uCore,uCoreCol,uRim,uFog; varying vec2 v; varying vec4 vD,vT; varying vec3 vA,vB,vW; varying float vR,vS; ${NOISE} ${OBER}
  mat3 dreh(float s,float w){ float k=(s-.5)*1.5,a=cos(k),b=sin(k),c=cos(w),d=sin(w); return mat3(a,b,0.,-b,a,0.,0.,0.,1.)*mat3(1.,0.,0.,0.,.94,.34,0.,-.34,.94)*mat3(c,0.,d,0.,1.,0.,-d,0.,c); }
  void main(){ float s=vD.w,r2=dot(v,v),r=sqrt(r2),fw=fwidth(r)*1.2; vec3 L=${SONNE},c=vec3(0.); float al=0.,es=min(vT.z,1.),ty=floor(vT.x+.5),heiss=vT.y; bool selbst=ty>6.5&&ty<8.5; float k=1.-smoothstep(1.-fw,1.,r);
    vec3 zc=uCore-vW; float tl=dot(zc,L),dl=length(zc-L*tl); float sch=1.-.8*smoothstep(1.5,.95,dl)*step(0.,tl);
#ifdef KERN
    sch=1.;
#endif
    if(k>0.){ float z=sqrt(max(0.,1.-r2)); vec3 n=vec3(v,z),n0=n; 
#ifdef KERN
      mat3 R=uQ;
#else
      mat3 R=dreh(s,vD.z);
#endif
       vec3 p=transpose(R)*n; ober(ty,p,s,vA,vB,uT); if(selbst){ float mu=pow(max(z,.02),.6); c=emi*mix(ty<7.5?mix(vB*.42,vec3(.5,.3,.2),.25):vec3(.4,.25,.2),vec3(1.),mu)*(ty<7.5?1.7:1.5)+(ty<7.5?vA*vA*pow(z,5.)*.25:vec3(0.));
#ifdef KERN
      c*=ty<7.5?.86:.8;
#endif
       }
      else { vec2 g=vec2(dFdx(hh)/max(abs(dFdx(v.x)),1e-4)*sign(dFdx(v.x)),dFdy(hh)/max(abs(dFdy(v.y)),1e-4)*sign(dFdy(v.y))); g*=smoothstep(.0,.35,z); n=normalize(n-vec3(clamp(g,-4.,4.),0.)*.10); }
      if(!selbst){ float d0=dot(n0,L),nl=max(dot(n,L),0.)*smoothstep(-.06,.12,d0),luftig=step(.001,luf.r+luf.b),tag=smoothstep(-.18,.3,d0); vec3 son=vec3(1.,.94,.85)*3.6*sch; float ringS=0.; if(vR>0.){ vec3 N=normalize(vec3(.32*sin(s*9.)+.12,.9,.42)); float t=dot(n0,N)/dot(L,N); vec3 q=n0-L*t; float R2=length(q); ringS=step(t,0.)*smoothstep(1.3,1.4,R2)*smoothstep(2.1,2.,R2)*.7*vR; }
        c=alb*(son*nl*(1.-ringS)+vec3(.0035,.0045,.007)+uRim*.003); vec3 V=vec3(0.,0.,1.),H=normalize(L+V); c+=son*gla*(1.-wol)*(pow(max(dot(n0,H),0.),70.)*.55+pow(max(dot(n0,H),0.),9.)*.05)*tag; c=mix(c,vec3(.86,.88,.92)*(son*max(d0+.05,0.)*.34+.012)+vec3(.5,.18,.06)*exp(-d0*d0*40.)*.12,wol*.92);
        float f=pow(1.-z,3.); c+=luf*f*tag*1.5*sch; c=mix(c,luf*tag*.8*sch,clamp(f*luftig*.55,0.,1.)); 
#ifndef KERN
        float dc=length(zc); c+=alb*pow(uCoreCol,vec3(1.8))*max(dot(n,zc/dc)*.85+.15,0.)*uCorePow/(1.+dc*dc*.45)*1.6;
#endif
        }
      c+=emi*(selbst?0.:1.); c+=vec3(1.7,.42,.08)*heiss*heiss*(.25+.75*pow(1.-z,1.5))*(selbst?0.:1.); al=k;
#ifdef KERN
      // Einschläge: rußiger Fleck mit Glut, auf Sternen ein heller Ausbruch
      for(int i=0;i<5;i++){ float a=uT-uHit[i].w; if(a<0.||a>5.) continue; float kw=uHitC[i].w,g=length(n0-normalize(uHit[i].xyz)),R0=.07+.36*kw; if(g>R0*2.2) continue; vec4 w=K(p,1.1,float(i)*.37); float q=g/R0+(w.r-.5)*2.2,fl=1.-smoothstep(.3,1.2,q),T0=fl*exp(-a*2.1)*(.6+.8*w.g); if(!selbst) c*=1.-.6*(1.-smoothstep(.6,1.5,q))*(1.-smoothstep(2.5,5.,a)); c+=(vec3(3.2,.7,.09)*T0*T0*1.6+vec3(1.4,1.1,.6)*pow(T0,4.)+vec3(2.,1.7,1.2)*fl*exp(-a*24.)*(.4+kw))*(selbst?.8:1.); }
#endif
      }
    if(r>1.-fw*2.){ float o=1.-k; if(selbst&&ty<7.5){ float an=atan(v.y,v.x); float st=textureLod(uN,vec2(an*.4775+s,r*.25-uT*.006),1.).a*.7+textureLod(uN,vec2(an*.9549+s*2.,r*.16-uT*.004),2.).r*.5; float g=(exp(-(r-1.)*(8.-5.*st))+.22*exp(-(r-1.)*2.2))*smoothstep(2.45,1.2,r)*(.35+.85*st); 
#ifdef KERN
      float pr=smoothstep(.52,.8,textureLod(uN,vec2(an*.31831+s,.37+uT*.002),2.).g); g=g*1.5+pr*exp(-(r-1.)*(13.-6.*st))*1.4*st;
#endif
      c+=mix(vB,vA,.35)*g*1.05*o+vA*exp(-(r-1.)*26.)*.5*o; al=max(al,g*.10); } else { float g=exp(-max(r-1.,0.)*26.)*smoothstep(1.19,1.05,r); float ta=smoothstep(-.35,.7,dot(v/max(r,.01),L.xy)); if(selbst) c+=vB*g*.4*o; else c+=vec3(0.); vec3 lf=ty>1.5&&ty<3.5?vec3(.23,.47,1.):ty>5.5?vec3(.35,.3,.25):vec3(.0); c+=lf*g*ta*.75*o*sch; } }
    if(vR>0.){ vec3 N=normalize(vec3(.32*sin(s*9.)+.12,.9,.42)); float z=-(N.x*v.x+N.y*v.y)/N.z; vec3 q=vec3(v,z); float R=length(q); float vor_=step(0.,z); if(R>1.25&&R<2.25&&(r>1.||vor_>.5)){ float b=tN(vec2(R*.62+s,.3+s)).r*.6+tN(vec2(R*1.9+s,.7)).g*.55; float a=smoothstep(1.28,1.36,R)*smoothstep(2.2,2.08,R)*(.25+.85*smoothstep(.25,.75,b))*(1.-.9*exp(-q2((R-1.82)/.03)))*vR; vec3 qs=q-L*dot(q,L); float pl=1.-.93*smoothstep(1.04,.96,length(qs))*step(dot(q,L),0.); vec3 rc=mix(vB,mix(vA,vec3(.8,.76,.7),.5),b)*(1.55*pl*sch+.02); a*=.9; c=c*(1.-a)+rc*a; al=al*(1.-a)+a; } }
    if(al<.004&&dot(c,c)<1e-6) discard; c*=mix(.55,1.,es); c=c/(1.+c*.22); c=pow(max(c,0.),vec3(.4545)); float ne=smoothstep(-6.,-80.,vW.z)*.86; c=mix(c,uFog*.8*al,ne); gl_FragColor=vec4(c*(al<.99?max(al,sqrt(al)):1.),al); }`;
/** Treffer auf Gas: Die Stelle leuchtet auf und zerfließt */
const GAS = /* glsl */ `uniform float uT,uCorePow; uniform vec3 uCore,uFog; uniform vec4 uHit[5]; uniform vec4 uHitC[5]; varying vec2 v; varying vec4 vD,vT; varying vec3 vA,vB,vW; varying float vR,vS; ${NOISE} uniform sampler2D uN; vec4 tN(vec2 p){ return texture2D(uN,p); } ${TIEF}
  void main(){ if(dot(v,v)>1.85) discard; vec4 c=bild(floor(vT.x+.5),v,vD.z,vD.w,vA,vB,uT); if(c.a<.004&&dot(c.rgb,c.rgb)<2e-5) discard; float es=min(vT.z,1.);
    if(vT.z>1.5){ for(int i=0;i<5;i++){ float a=uT-uHit[i].w; if(a<0.||a>2.2) continue; float k=uHitC[i].w; vec2 d=v-uHit[i].xy*.8; float g=length(d)+(tN(v*.7+float(i)*.21+a*.02).r-.5)*.5,R=.12+.3*k+a*.22; c.rgb+=uHitC[i].rgb*smoothstep(R,R*.25,g)*exp(-a*2.4)*(.35+.8*k)*(.35+c.a)*(.4+tN(v*1.1-a*.03).a); } }
    c.rgb*=mix(.5,1.,es)*(1.+.45*vT.y); float ne=smoothstep(-6.,-80.,vW.z)*.8; c.rgb=mix(c.rgb,uFog*.6*c.a,ne); c*=1.-.35*ne; c*=smoothstep(1.35,1.08,length(v)); gl_FragColor=c; }`;
const mats: THREE.ShaderMaterial[] = [];
/** Kugel, die der Kern ist: frei drehbar, mit Einschlägen, ohne den eigenen Schatten */
const kernMat = (): THREE.ShaderMaterial => new THREE.ShaderMaterial({ defines: { KERN: 1 }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...U, uN: RAUSCH, uQ: { value: new THREE.Matrix3() } }, vertexShader: VERT.replace('GEZ', '0.'), fragmentShader: KUGEL });
function material(art: Art): THREE.ShaderMaterial {
  return (mats[art] ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...U, uN: RAUSCH }, vertexShader: VERT.replace('GEZ', art ? '.6' : '.07'), fragmentShader: art ? GAS : KUGEL }));
}
const FA = new Map<string, THREE.Color>();
/** Farbe so, wie der Shader der Art sie braucht: Kugeln rechnen linear */
export const farbe = (c: string, art: Art): THREE.Color => { const k = c + art; let x = FA.get(k); if (!x) { x = col(c); if (!art) x.setRGB(x.r ** 2.2, x.g ** 2.2, x.b ** 2.2); FA.set(k, x); } return x; };
const W = 19; // Zahlen je Ding: iX4 iD4 iT4 iA3 iB3 iR1
/** Viele Schilde in einem Zeichenaufruf, von hinten nach vorn sortiert */
export class SchildMesh extends THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> {
  n = 0; private d: Float32Array; private o: Float32Array; private ib: THREE.InstancedInterleavedBuffer; private ix: number[] = [];
  constructor(readonly art: Art, readonly cap: number, readonly kern = false) {
    const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(2, 2, 6, 6); g.index = p.index; g.setAttribute('position', p.attributes.position!); super(g, kern && !art ? kernMat() : material(art));
    this.d = new Float32Array(cap * W); this.o = new Float32Array(cap * W); this.ib = new THREE.InstancedInterleavedBuffer(this.o, W); this.ib.setUsage(THREE.DynamicDrawUsage);
    [['iX', 4, 0], ['iD', 4, 4], ['iT', 4, 8], ['iA', 3, 12], ['iB', 3, 15], ['iR', 1, 18]].forEach(([n, s, o]) => g.setAttribute(n as string, new THREE.InterleavedBufferAttribute(this.ib, s as number, o as number)));
    this.frustumCulled = false; g.instanceCount = 0; this.renderOrder = -3;
  }
  /** sog 0..1 = wird gerade eingesaugt, ess 1 = passt in den Kern, 2 = ist der Kern; fest = genau diese Spielart */
  put(x: number, y: number, z: number, r: number, S: Schild, s: number, dreh: number, sog = 0, ess = 1, dehn = 0, wohin = 0, fest?: Spiel, fa1?: THREE.Color, fa2?: THREE.Color, hitze = sog): void {
    if (this.n >= this.cap) return; const i = this.n++ * W, d = this.d, k = fest ?? spielart(S, s), A = fa1 ?? farbe(k.a, this.art), B = fa2 ?? farbe(k.b, this.art), l = ess > 1 ? 1 : 0.86 + 0.28 * h(s, 2), w = ess > 1 ? 0 : (h(s, 3) - 0.5) * 0.16;
    d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = r; d[i + 4] = wohin; d[i + 5] = dehn; d[i + 6] = dreh; d[i + 7] = s; d[i + 8] = typ(k, this.art); d[i + 9] = this.art ? sog : hitze; d[i + 10] = ess; d[i + 11] = rand(k, this.art);
    d[i + 12] = A.r * l * (1 + w); d[i + 13] = A.g * l; d[i + 14] = A.b * l * (1 - w); d[i + 15] = B.r * l * (1 + w); d[i + 16] = B.g * l; d[i + 17] = B.b * l * (1 - w); d[i + 18] = k.ring ?? 0;
  }
  begin(): void { this.n = 0; }
  end(): void {
    const n = this.n, d = this.d, ix = this.ix; this.geometry.instanceCount = n; this.visible = n > 0; if (!n) return;
    ix.length = n; for (let i = 0; i < n; i++) ix[i] = i; ix.sort((a, b) => d[a * W + 2]! - d[b * W + 2]!);
    for (let i = 0; i < n; i++) { const q = ix[i]! * W, z = i * W; for (let k = 0; k < W; k++) this.o[z + k] = d[q + k]!; } this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, n * W); this.ib.needsUpdate = true;
  }
  free(): void { this.geometry.dispose(); if (this.material !== mats[this.art]) this.material.dispose(); }
}
