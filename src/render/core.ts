import * as THREE from 'three';
import { stage } from '../core/data/stages';
import { Rng } from '../core/rng';
import { NOISE } from './glsl';
import { additive, col, ToonMesh, U } from './mat';
import { FELSTREFFER, felsKern, kernForm } from './fels';
import { bond, craters, gem, ico, itemGeo, lump, merge, vnoise } from './geo';
import type { Geo, Pat } from '../core/data/stages';

const V3 = THREE.Vector3;
type Body = 'stein' | 'kiesel' | 'mond' | 'planet' | 'gas' | 'stern' | 'glut' | 'korn';

/** ho = Höhe für das Relief (GLSL-Rumpf mit p), f = Farbe (setzt base, em, spec, selfl, sh) */
const SURF: Record<Body, { ho: string; f: string }> = {
  stein: { ho: `return .05*f3(p*6.)+.02*n3(p*24.)-.035*smoothstep(.04,.0,abs(n3(p*2.4+f3(p*3.))-.5));`,
    f: `float r=length(p); base=mix(cB,cA,smoothstep(.3,.62,f3(p*1.6+4.))); base*=.62+.75*f3(p*7.); base*=clamp(.55+(r-.8)*2.2,.45,1.15); float ve=smoothstep(.035,.0,abs(n3(p*2.4+f3(p*3.))-.5)); em=mix(cC,cC*cC,.3)*ve*(.75+.35*sin(uT*1.6+p.y*7.)); em+=cC*smoothstep(.14,.0,abs(n3(p*2.4+f3(p*3.))-.5))*.12; spec=.15;` },
  kiesel: { ho: `float q=acos(dot(normalize(p),vec3(-.33,.1,.94)))+.2*n3(p*2.1)+.04*n3(p*7.); vec3 v=vor(p*7.); return mix(.02*n3(p*5.),-.07+.11*(1.-v.x),smoothstep(.56,.5,q));`,
    f: `float q=acos(dot(normalize(p),vec3(-.33,.1,.94)))+.2*n3(p*2.1)+.04*n3(p*7.); float b=q*8.5,id=floor(b),fr0=fract(b); base=mix(cB,cA,h11(id*3.7)); base=mix(base,cC,step(.66,h11(id*1.3+5.))*.9); base=mix(base,cB*vec3(.55,.4,.7),step(.8,h11(id*2.1+9.))); base=mix(base,cC,smoothstep(.09,.0,abs(fr0-.5))*.55); base*=.86+.2*smoothstep(0.,.1,fr0); spec=.9;
      float dr=smoothstep(.56,.5,q); if(dr>0.){ vec3 v=vor(p*7.); float k=fract(v.z*7.3); vec3 kr=mix(cB*vec3(.5,.35,.9),mix(cC,vec3(1.),.4),k*k+.25*(1.-v.x)); base=mix(base,kr,dr); em=mix(cB,cC,k)*dr*(.18+.5*smoothstep(.5,.0,q))*(.65+.35*sin(uT*2.+v.z*30.)); } base=mix(base,vec3(1.,.95,.9),smoothstep(.03,.0,abs(q-.56))*.8);` },
  mond: { ho: `return .05*f3(p*7.)+.012*n3(p*30.);`,
    f: `float r=length(p); float m=smoothstep(.45,.56,f3(p*1.25+4.)); base=mix(cA*.9,cB*.6,m*.85); base*=.66+.45*f3(p*8.); base*=clamp(.8+(r-.97)*5.,.5,1.2); for(int i=0;i<2;i++){ vec3 d=i==0?vec3(-.5,.62,.6):vec3(.75,-.35,.55); float g=acos(clamp(dot(normalize(p),d),-1.,1.)); vec3 u=normalize(cross(d,vec3(0.,1.,.1))),w=cross(d,u); float an=atan(dot(p,u),dot(p,w)); float ra=pow(n2(vec2(an*5.+9.,1.)),3.)*exp(-g*1.9)*1.9+exp(-g*g*60.)*.7; base=mix(base,vec3(1.),clamp(ra,0.,.8)); } float ei=smoothstep(.62,.68,f3(p*3.+8.)); em=cC*ei*.12; spec=.12+.6*ei;` },
  planet: { ho: `float h=f3(p*1.6+2.); return smoothstep(.485,.75,h)*.3;`,
    f: `float h=f3(p*1.6+2.); float l=smoothstep(.485,.5,h); vec3 sea=mix(cB*.35,cB*1.1,smoothstep(.25,.49,h)); vec3 land=mix(cC*.95,cA,smoothstep(.5,.53,h)); land=mix(land,cA*.55+.05,smoothstep(.56,.7,h)); float ice=smoothstep(.76,.84,abs(p.y)+.12*n3(p*5.)); base=mix(mix(sea,land,l),vec3(.94,.98,1.),ice); spec=(1.-l)*.8; float cl=smoothstep(.5,.66,f3(p*vec3(2.,3.4,2.)+vec3(uT*.03,0.,uT*.02))); base=mix(base,vec3(1.),cl*.82);` },
  gas: { ho: `return .0;`,
    f: `float tu=f3(p*vec3(2.,5.,2.)+vec3(uT*.04,0.,0.)); float y=p.y+.10*(n3(p*vec3(3.,6.,3.)+vec3(uT*.05,0.,0.))-.5)+.08*(tu-.5); vec2 so=vec2((p.x+.3)*1.25,(p.y+.34)*2.3); float sr=length(so); float sm=(p.z>0.?1.:0.)*smoothstep(.52,.3,sr); y+=sm*.10*sin(atan(so.y,so.x)*2.+sr*16.-uT*.9);
      float b=n2(vec2(y*7.5,3.)); base=mix(cB*vec3(.62,.5,.7),cA,smoothstep(.22,.66,b)); base=mix(base,cC,smoothstep(.55,.8,n2(vec2(y*14.,8.)))*.75); base=mix(base,cB,smoothstep(.62,.8,n2(vec2(y*23.,18.)))*.6); base*=.78+.45*f3(p*vec3(5.,20.,5.)+vec3(uT*.12,0.,3.)); base=mix(base,mix(cB*vec3(1.1,.45,.35),cC,.5+.5*sin(sr*24.+atan(so.y,so.x)-uT*1.4)),sm*.85); base=mix(base,cC*1.1,smoothstep(.05,.0,abs(sr-.42))*(p.z>0.?.5:0.));
      base=mix(base,base*vec3(.55,.6,.95),smoothstep(.55,.95,abs(p.y))); vec3 wn=normalize(vW-vC); sh=smoothstep(.12,.05,abs(dot(wn,normalize(vec3(.12,.8,.58)))-.28)); spec=.08;` },
  stern: { ho: `return .0;`,
    f: `float w=f3(p*2.+vec3(0.,uT*.12,uT*.07)); w=f3(p*2.6+w*2.4-uT*.06); vec3 v=vor(p*7.+vec3(w*1.5,uT*.16,0.)); float gr=smoothstep(.75,.1,v.x); base=mix(cB*vec3(1.,.62,.4),cB*1.05,smoothstep(.22,.42,w)); base=mix(base,cA*vec3(1.05,.95,.72),smoothstep(.34,.58,w)*(.5+.5*gr)); base*=.86+.3*gr; float sp=smoothstep(.26,.2,n3(p*2.1+vec3(uT*.02,4.,0.))); float um=smoothstep(.33,.22,n3(p*2.1+vec3(uT*.02,4.,0.))); base=mix(base,base*vec3(.6,.36,.25),um); base=mix(base,cB*vec3(.2,.1,.08),sp); base+=mix(cA,vec3(1.),.3)*pow(smoothstep(.09,.0,abs(w-.52)),2.)*.35*(1.-um); selfl=1.;` },
  glut: { ho: `vec3 v=vor(p*2.+.2*f3(p*3.)); return .13*smoothstep(.0,.2,v.y)+.05*f3(p*8.);`,
    f: `vec3 v=vor(p*2.+.2*f3(p*3.)); float cr=smoothstep(.17,.0,v.y); base=mix(cA*.35,cA*1.15,f3(p*5.)); base=mix(base,vec3(.55,.5,.52),smoothstep(.62,.72,f3(p*3.+7.))*.5); float pu=.75+.25*sin(uT*2.2+v.z*20.); float fl=.7+.6*n3(p*5.-vec3(0.,uT*.5,0.)); em=mix(cB*vec3(1.,.55,.4),cC,cr*cr*fl)*cr*1.15*pu+cB*vec3(1.,.4,.2)*smoothstep(.42,.0,v.y)*.42*pu; em+=cB*smoothstep(.7,.82,n3(p*11.+uT*.1))*.35;` },
  korn: { ho: `return .10*f3(p*3.)+.05*abs(n3(p*8.)-.5);`,
    f: `float w=f3(p*2.4+3.); base=mix(cB*vec3(.6,.45,.5),cB,smoothstep(.3,.55,w)); base=mix(base,cA,smoothstep(.5,.62,f3(p*4.+w*2.))*.8); float ve=smoothstep(.05,.0,abs(n3(p*3.+w*2.)-.5)); base=mix(base,cC,ve*.7); em=cA*ve*.45*(.7+.3*sin(uT*2.+p.x*6.)); spec=.3+.7*ve; base*=.75+.5*n3(p*14.);` },
};

/** Einschläge: verkohlter Krater, der in der Farbe des Dings nachglüht, und bei Großem eine Welle um den Kern. Weiß nur für einen Wimpernschlag. */
export const HITS = `uniform vec4 uHit[5]; uniform vec4 uHitC[5];
  vec3 hits(vec3 b, vec3 wn){ float hell=smoothstep(.75,1.3,max(b.r,max(b.g,b.b))); for(int i=0;i<5;i++){ float a=uT-uHit[i].w; if(a<0.||a>1.6) continue; float k=uHitC[i].w; float g=acos(clamp(dot(wn,uHit[i].xyz),-1.,1.)); vec3 c=uHitC[i].rgb; float R=.1+.3*k; float j=R*(.82+.36*n3(wn*9.+float(i)*7.));
    float in_=smoothstep(j,j*.55,g),cool=exp(-a*2.6); vec3 glut=mix(c*1.15,vec3(1.25,.42,.1),.45);
    b=mix(b,b*.28,smoothstep(j*1.25,j*.8,g)*smoothstep(1.6,.6,a)*min(1.,k*1.6)); b=mix(b,mix(c*c*.5,vec3(.1,.02,.12),.5),hell*in_*min(1.,k*2.2+.25)*smoothstep(1.5,.35,a)*.85); b+=glut*in_*cool*(.35+.9*k)*(.6+.8*n3(wn*16.-a))*(1.-.75*hell); b+=(c*1.3+.15)*hell*smoothstep(j*.3,.0,abs(g-j*(1.+a*.35)))*smoothstep(1.3,.1,a)*min(1.,k*2.+.2); b+=mix(c,glut,.4)*smoothstep(j*.28,.0,abs(g-j))*cool*(.3+.8*k);
    b+=vec3(1.1,1.05,.95)*exp(-g*g*(26./(.2+k)))*exp(-a*26.)*(.5+k); b+=c*smoothstep(.13*k,.0,abs(g-a*2.6))*exp(-a*3.2)*step(.55,k)*.8; } return b; }`;
export const DENT = `uniform vec4 uHit[5]; uniform vec4 uHitC[5]; uniform float uT;
  float dent(vec3 wn){ float o=0.; for(int i=0;i<5;i++){ float a=uT-uHit[i].w; if(a<0.||a>1.) continue; float g=acos(clamp(dot(wn,uHit[i].xyz),-1.,1.)); o-=uHitC[i].w*.24*exp(-g*g*5.)*exp(-a*5.5)*cos(a*24.); } return o; }`;

/** Hochwertige Oberfläche für den Kern: Relief aus der Höhe, farbige Schatten, Lichtkante */
export function bodyMaterial(kind: Body, a: string, b: string, c: string, atm = 0.6): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, cA: { value: col(a) }, cB: { value: col(b) }, cC: { value: col(c) }, atm: { value: atm } },
    vertexShader: `varying vec3 vP,vN,vW,vC; varying mat3 vMat; ${DENT} void main(){ vP=position; vC=modelMatrix[3].xyz; vec4 w=modelMatrix*vec4(position,1.); vec3 o=normalize(w.xyz-vC+1e-5); w.xyz+=o*dent(o)*length(modelMatrix[0].xyz); vW=w.xyz; vMat=mat3(normalize(modelMatrix[0].xyz),normalize(modelMatrix[1].xyz),normalize(modelMatrix[2].xyz)); vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uT,atm; uniform vec3 cA,cB,cC,uRim,uDeep; varying vec3 vP,vN,vW,vC; varying mat3 vMat; ${NOISE} ${HITS}
      float ho(vec3 p){ ${SURF[kind].ho} }
      void main(){ vec3 p=vP,n0=normalize(vN),n=n0,base=cA,em=vec3(0.),V=normalize(cameraPosition-vW),L=normalize(vec3(-.5,.62,.6)); float spec=.25,selfl=0.,sh=0.;
      ${SURF[kind].f}
      ${kind === 'gas' || kind === 'stern' ? '' : `vec3 t1=normalize(cross(p,vec3(.13,1.,.27))),t2=normalize(cross(p,t1)); float H=ho(p); vec3 g=(ho(p+t1*.014)-H)*t1+(ho(p+t2*.014)-H)*t2; n=normalize(n0-vMat*g*58.);`}
      float d0=dot(n0,L),d=dot(n,L),nv=clamp(dot(n0,V),0.,1.); float band=(smoothstep(-.2,.5,d)*.65+smoothstep(.35,.8,d)*.35)*(1.-.6*sh); float day=smoothstep(-.25,.3,d0);
      vec3 c=base*(uRim*.17+.17)+uDeep*.3; c+=base*band*day*vec3(1.12,1.06,.98); c+=base*vec3(.8,.28,.08)*exp(-d0*d0*26.)*.4; c+=vec3(1.,.96,.88)*(pow(max(dot(n,normalize(L+V)),0.),mix(14.,90.,spec))*spec*(.3+.6*spec))*day;
      // Sterne leuchten selbst: Rand dunkler und röter statt weiß
      c=mix(c,base*mix(vec3(.95,.6,.42),vec3(1.),pow(nv,.5)),selfl); c+=em;
      float fr=pow(1.-nv,2.4); c=mix(c,mix(cC,uRim,.5)*(.25+.7*day),clamp(fr*atm*(1.-.4*selfl),0.,.85)); c=hits(c,normalize(vW-vC)); gl_FragColor=vec4(c,1.); }`,
  });
}

/** Flächige Körper (Nebel, Galaxien, Haufen, Netz): Bild zur Kamera, deckend gemischt statt aufaddiert, damit nie ein weißer Fleck entsteht. v = -1.6..1.6 */
const TREFF = `uniform vec4 uHit[5]; uniform vec4 uHitC[5]; vec3 treff(vec2 v,inout vec3 b){ vec3 o=vec3(0.); for(int i=0;i<5;i++){ float a=uT-uHit[i].w; if(a<0.||a>1.4) continue; float g=length(v-uHit[i].xy*1.02),k=uHitC[i].w; float R=.16+.34*k; b=mix(b,uHitC[i].rgb*uHitC[i].rgb*.22,smoothstep(R,R*.35,g)*smoothstep(1.3,.2,a)*min(.8,k*1.8+.2)); o+=uHitC[i].rgb*(smoothstep(R*.32,.0,abs(g-R*(1.+a*.5)))*exp(-a*2.6)*(.45+k)+exp(-g*g*(30./(.25+k)))*exp(-a*9.)*(.5+k)+smoothstep(.12,.0,abs(g-a*1.7))*exp(-a*3.4)*k*.8); } return o; }`;
const flaeche = (f: string, a: string, b: string, c: string, seed = 0, size = 1.6): THREE.Mesh => new THREE.Mesh(new THREE.PlaneGeometry(size * 2, size * 2), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  uniforms: { ...U, cA: { value: col(a) }, cB: { value: col(b) }, cC: { value: col(c) }, se: { value: seed } },
  vertexShader: `varying vec2 v; varying vec2 vR; void main(){ v=position.xy; vec4 w=modelMatrix*vec4(position,1.); vR=(w.xy-modelMatrix[3].xy)/length(modelMatrix[1].xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform float uT,se; uniform vec3 cA,cB,cC,uRim,uDeep; varying vec2 v,vR; ${NOISE} ${TREFF} void main(){ vec3 c=vec3(0.); float al=0.; float r=length(v); ${f} c+=treff(vR,c)*min(1.,al*1.6); gl_FragColor=vec4(c*al,al); }`,
}));
const NEBEL = `vec2 q=v; float tw=uT*.045+se; vec2 w1=vec2(f2(q*1.5+tw),f2(q*1.5+5.2-tw)); float d=f2(q*1.8+w1*1.9+se),dl=f2((q+vec2(-.07,.09))*1.8+w1*1.9+se),d2=f2(q*3.7-w1*2.6+9.);
  float dust=smoothstep(.54,.7,f2(q*2.2+w1*1.5+3.+se)); c=mix(cB*.8,cA*1.15,smoothstep(.26,.52,d)); c=mix(c,cC*1.05,smoothstep(.44,.62,d2)*.8); c+=mix(cA,vec3(1.),.35)*pow(1.-abs(2.*d2-1.),14.)*.35;
  c*=(.45+1.*clamp(.5+(d-dl)*6.,0.,1.))*(.72+.75*exp(-r*r*1.4)); c=mix(c,cB*.2+uDeep*.4,dust*.62); c+=mix(cC,vec3(1.),.4)*exp(-r*r*16.)*.25; al=(1.-smoothstep(.62,1.28,r+(d-.5)*1.5))*clamp(.72+.6*d,0.,1.);`;
const GALAXIE = `float a=atan(v.y,v.x),L=log(r+.06); float ro=uT*.16; vec2 qr=mat2(cos(ro),-sin(ro),sin(ro),cos(ro))*v; float n=f2(qr*3.4+se),n1=f2(qr*8.+3.); float ph=2.*a-4.4*L-uT*.32; float s=.5+.5*cos(ph+(n-.5)*2.6); float arm=pow(s,2.)*smoothstep(1.5,.85,r);
  c=mix(cB*.5,mix(cC,cB,.45),clamp(arm*n1*1.9,0.,1.)); c*=.35+1.15*arm*(.5+n1); float du=smoothstep(.62,.9,.5+.5*cos(ph+1.15+(n-.5)*3.4))*smoothstep(.16,.42,r)*smoothstep(1.35,.8,r); c=mix(c,cB*.10+uDeep*.3,du*.75);
  float kn=smoothstep(.66,.8,n2(qr*10.+se))*arm; c+=vec3(1.,.32,.55)*kn*.8; c+=mix(cC,vec3(1.),.5)*step(.965,h21(floor(qr*46.)))*(.25+arm)*.8; c+=cA*(exp(-r*r*20.)*.95+vec3(1.,.72,.5)*exp(-r*3.6)*.6);
  al=clamp(arm*(.55+.8*n1)+exp(-r*2.6)*1.1+.22*smoothstep(1.3,.6,r),0.,1.)*smoothstep(1.5,1.05,r+(n-.5)*.5);`;
const NETZ = `al=.78*smoothstep(1.12,.75,r); c=uDeep*.6+cB*.05; for(int i=0;i<2;i++){ float R=i==0?1.08:.66; if(r>=R) continue; float z=sqrt(R*R-r*r); for(int j=0;j<2;j++){ vec3 P=vec3(v,j==0?z:-z); float ro=uT*(.14+.08*float(i)); P.xz=mat2(cos(ro),sin(ro),-sin(ro),cos(ro))*P.xz; P+=.10*vec3(n3(P*4.),n3(P*4.+7.),n3(P*4.+13.)); vec3 q=vor(P*(i==0?2.:2.6)+float(i)*7.+se); float e=smoothstep(.2,.0,q.y),na=j==0?1.:.4; float kn=pow(e,3.); float pu=.7+.3*sin(uT*1.7+q.z*20.+P.y*5.); c+=(cB*e*.34+mix(cB,cA,.6)*kn*.42*pu)*na; c+=cC*smoothstep(.10,.0,q.x)*1.1*na; } } float f=pow(clamp(r/1.08,0.,1.),5.); c+=cB*f*.35; al=max(al,smoothstep(1.13,1.02,r)*f*.8);`;

const TER = `#define SEA .485
  #define SUN normalize(vec3(-.5,.62,.6))
  float ter(vec3 p){ float b=f3(p*1.35+2.); float r=1.-abs(2.*n3(p*3.1+5.)-1.); return b+.15*(r*r-.35)*smoothstep(.46,.58,b); }
  float cld(vec3 p){ vec3 q=p*vec3(1.7,3.,1.7)+1.1*vec3(n3(p*2.1+uT*.02),n3(p*2.4+9.),n3(p*1.9+4.)); return smoothstep(.5,.72,f3(q+vec3(uT*.02,3.,0.))); }`;

const ringMat = (a: string, b: string): THREE.ShaderMaterial => new THREE.ShaderMaterial({
  transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { ...U, a: { value: col(a) }, b: { value: col(b) } },
  vertexShader: `varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform float uT; uniform vec3 a,b; varying vec3 p; ${NOISE} void main(){ float r=length(p.xy); float an=atan(p.y,p.x); float s=n2(vec2(r*22.,1.))*.6+n2(vec2(r*60.,an*2.+uT*.2))*.4; float e=smoothstep(1.32,1.4,r)*smoothstep(2.15,2.,r); float gap=smoothstep(.0,.03,abs(r-1.78)); float fi=.85+.15*sin(r*90.); vec3 k=mix(mix(b,a,s),vec3(1.),.25*step(.8,n2(vec2(r*40.,7.)))); float fu=step(.985,h21(floor(vec2(r*70.,an*40.+uT*2./r))))*.6; gl_FragColor=vec4(k*(.75+.35*s)*fi+fu,e*gap*(.45+.55*s)); }`,
});
const corona = (a: string, b: string): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    ...additive, uniforms: { ...U, a: { value: col(a) }, b: { value: col(b) }, k: { value: 1 } },
    vertexShader: `varying vec2 u; void main(){ u=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uT,k; uniform vec3 a,b; varying vec2 u; ${NOISE} void main(){ float d=length(u)*2.6; float an=atan(u.y,u.x); float f=n2(vec2(cos(an),sin(an))*3.+vec2(uT*.25,d*.7-uT*.4))*.6+n2(vec2(cos(an),sin(an))*8.-vec2(uT*.3,d))*.4; float g=exp(-(d-1.)*(2.4-1.6*f))*smoothstep(2.6,1.3,d); gl_FragColor=vec4(mix(b,a,g)*clamp(g,0.,1.)*k*.8,1.); }`,
  }));
  m.scale.setScalar(2.6); m.renderOrder = -5; return m;
};
/** Bahn mit Schweif hinter dem Trabanten; h = Winkel des Kopfes in Umdrehungen */
const bahn = (r: number, c: string, w = 0.02): THREE.Mesh => new THREE.Mesh(new THREE.TorusGeometry(r, w, 5, 80), new THREE.ShaderMaterial({ ...additive, uniforms: { c: { value: col(c) }, h: { value: 0 } },
  vertexShader: `varying float a; void main(){ a=uv.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 c; uniform float h; varying float a; void main(){ float t=fract(h-a); gl_FragColor=vec4(c*(.16+1.1*pow(1.-t,5.)),1.); }` }));

/** Punktwolke für Haufen, Nebel, Galaxien */
function points(n: number, f: (i: number, v: THREE.Vector3, c: THREE.Color, z: () => number) => number, spin = 0): THREE.Points {
  const rg = new Rng(n * 7919 + 11), zu = (): number => rg.next();
  const p = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n);
  const v = new V3(), k = new THREE.Color();
  for (let i = 0; i < n; i++) { s[i] = f(i, v, k, zu); p.set([v.x, v.y, v.z], i * 3); c.set([k.r, k.g, k.b], i * 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('c', new THREE.BufferAttribute(c, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    ...additive, uniforms: { ...U, px: PX, spin: { value: spin } },
    vertexShader: `attribute vec3 c; attribute float s; uniform float uT,px,spin; varying vec3 v; varying float z; void main(){ z=s; vec3 p=position; float r=length(p.xy)+.15; float a=uT*spin/r; p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy; v=c*(.75+.25*sin(uT*2.+position.x*40.)); vec4 m=modelViewMatrix*vec4(p,1.); float sc=length(modelMatrix[0].xyz); gl_PointSize=max(1.,s*sc*px/-m.z); gl_Position=projectionMatrix*m; }`,
    fragmentShader: `varying vec3 v; varying float z; void main(){ float d=length(gl_PointCoord*2.-1.); float g=exp(-d*d*3.8)*smoothstep(1.,.7,d); if(z>.2){ vec2 q=abs(gl_PointCoord*2.-1.); g=exp(-d*d*26.)*1.1+(exp(-q.x*22.)*exp(-q.y*3.2)+exp(-q.y*22.)*exp(-q.x*3.2))*.75*smoothstep(1.,.6,d); } gl_FragColor=vec4(mix(v,vec3(1.),clamp(g*g*.6,0.,1.))*g,1.); }`,
  }));
  m.frustumCulled = false; return m;
}
export const PX = { value: 1000 };

type Up = (t: number, dt: number, energy: number) => void;

/** Sichtbarer Kern einer Stufe. Radius der Form etwa 1. */
export class CoreView extends THREE.Group {
  private ups: Up[] = [];
  readonly shape = new THREE.Group();
  hit = 0; /** Hitze vor und im Rausch, 0..1 */ glut = 0;
  /** Kern aus echtem Gestein */
  private stein: THREE.Object3D | null = null; private drall = new V3(0.05, 0.16, 0.03); private dreh = new THREE.Quaternion(); private achse = new V3();
  /** Treffer bei Winkel a mit Wucht k: Der Brocken bekommt einen Stoß zur Seite */
  stoss(a: number, k: number): void { const q = (Math.random() - 0.5) * k; this.drall.x += Math.sin(a) * k * 0.5; this.drall.y -= Math.cos(a) * k * 0.5; this.drall.z += q; if (this.drall.length() > 1.6) this.drall.setLength(1.6); }
  /** Rollt mit der Bewegung */
  rolle(vx: number, vy: number, dt: number): void {
    if (!this.stein) return; const d = this.drall; d.x += (0.05 - vy * 0.13 - d.x) * Math.min(1, dt * 1.3); d.y += (0.16 + vx * 0.13 - d.y) * Math.min(1, dt * 1.3); d.z += (0.03 - d.z) * Math.min(1, dt * 1.3);
    const w = d.length(); if (w > 1e-4) this.stein.quaternion.premultiply(this.dreh.setFromAxisAngle(this.achse.copy(d).divideScalar(w), w * dt));
  }
  get dimGlow(): number { return stage(this.n).core === 'staub' ? 0.6 : 1; }
  constructor(readonly n: number) {
    super(); this.add(this.shape);
    const s = stage(n);
    const A = s.coreA, B = s.coreB, C = s.coreC;
    (this as unknown as Record<string, (a: string, b: string, c: string) => void>)['b_' + s.core]!(A, B, C);
  }
  update(t: number, dt: number, energy: number): void { this.hit = Math.max(0, this.hit - dt * 4.5); for (const u of this.ups) u(t, dt, energy); }
  private body(geo: THREE.BufferGeometry, kind: Body, a: string, b: string, c: string, atm = 0.6, spin = 0.25): THREE.Mesh {
    const m = new THREE.Mesh(geo, bodyMaterial(kind, a, b, c, atm)); this.shape.add(m);
    this.ups.push((_t, dt, e) => { m.rotation.y += dt * (spin + e * 0.5); });
    return m;
  }
  private balls(list: { v: THREE.Vector3; r: number; a: string; b: string }[], glow = 0.35, pat: Pat = 'wirbel'): ToonMesh {
    const m = new ToonMesh(ico(5), pat, list.length); m.count = list.length;
    const o = new THREE.Object3D();
    const put = (t: number, e: number): void => {
      list.forEach((q, i) => { o.position.copy(q.v).multiplyScalar(1 + 0.05 * Math.sin(t * 3 + i * 1.7) + e * 0.05 * Math.sin(t * 19 + i * 2.3)); o.scale.setScalar(q.r); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.look(i, col(q.a), col(q.b), glow, i * 0.13, 1, this.hit * 0.16); });
      m.flush();
    };
    put(0, 0); this.shape.add(m); this.ups.push((t, _d, e) => put(t, e)); return m;
  }
  /** kleine leuchtende Trabanten auf Bahnen */
  private orbiters(n: number, f: (i: number) => { r: number; tilt: number; turn: number; sp: number; size: number; a: string; b: string }, lines: string | null): void {
    const m = new ToonMesh(itemGeo('ball'), 'glatt', n); m.count = n;
    const os = Array.from({ length: n }, (_, i) => { const d = f(i); const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(d.tilt, 0, d.turn, 'ZXY')); let l: THREE.Mesh | null = null; if (lines) { l = bahn(d.r, lines); l.quaternion.copy(q); this.shape.add(l); } return { ...d, q, l }; });
    const o = new THREE.Object3D();
    const up: Up = (t) => { os.forEach((d, i) => { const a = t * d.sp + i * 2.1; if (d.l) (d.l.material as THREE.ShaderMaterial).uniforms.h!.value = a / 6.28318; o.position.set(Math.cos(a) * d.r, Math.sin(a) * d.r, 0).applyQuaternion(d.q); o.scale.setScalar(d.size); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.look(i, col(d.a), col(d.b), 0.8, i * 0.2, 1); }); m.flush(); };
    up(0, 0, 0); this.shape.add(m); this.ups.push(up);
  }

  /** einzelne Körper mit eigenem Stoff auf Bahnen: ein Mesh je Stoff */
  private planeten(list: { geo: Geo; pat: Pat; r: number; sp: number; size: number; a: string; b: string }[], tilt: number, turn: number, lines: string): void {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, turn, 'ZXY')), o = new THREE.Object3D();
    list.forEach((d, i) => {
      const m = new ToonMesh(itemGeo(d.geo, true), d.pat, 1), l = bahn(d.r, lines, 0.012); m.count = 1; l.quaternion.copy(q); this.shape.add(m, l);
      const up: Up = (t) => { const a = t * d.sp + i * 2.1; (l.material as THREE.ShaderMaterial).uniforms.h!.value = a / 6.28318; o.position.set(Math.cos(a) * d.r, Math.sin(a) * d.r, 0).applyQuaternion(q); o.rotation.set(0.3, t * 0.7 + i, 0); o.scale.setScalar(d.size); o.updateMatrix(); m.setMatrixAt(0, o.matrix); m.look(0, col(d.a), col(d.b), 0.08, i * 0.23, 2); m.flush(); };
      up(0, 0, 0); this.ups.push(up);
    });
  }
  /** Kristalle rundum auf einer Oberfläche, drehen mit dem Körper */
  private kristalle(n: number, r: number, size: number, a: string, b: string, spin: number, seed: number): void {
    const m = new ToonMesh(merge([gem(6, 1.1, 0.3), gem(6, 0.7, 0.2).rotateZ(0.5).translate(-0.25, -0.1, 0.05), gem(6, 0.6, 0.18).rotateZ(-0.55).translate(0.26, -0.12, -0.05)]), 'eis', n), o = new THREE.Object3D(), v = new V3(); m.count = n;
    for (let i = 0; i < n; i++) { v.setFromSphericalCoords(1, Math.acos(1 - (2 * (i + 0.5)) / n), i * 2.4 + seed); const k = size * (0.6 + 0.8 * ((i * 0.618 + seed) % 1)); o.quaternion.setFromUnitVectors(new V3(0, 1, 0), v); o.position.copy(v).multiplyScalar(r + k * 0.25); o.scale.setScalar(k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.look(i, col(a), col(b), 0.18, i * 0.17, 1); }
    m.flush(); this.shape.add(m); this.ups.push((_t, dt, e) => { m.rotation.y += dt * (spin + e * 0.5); });
  }

  b_atom(A: string, B: string, C: string): void {
    const dirs = [[0, 0, 0.5], [0.42, 0.24, 0.1], [-0.4, 0.28, 0.12], [0.02, -0.46, 0.15], [0.3, -0.18, -0.3], [-0.32, -0.16, -0.25], [0, 0.4, -0.25], [0.05, 0.1, -0.5]];
    this.balls(dirs.map(([x, y, z], i) => ({ v: new V3(x, y, z).multiplyScalar(0.98), r: 0.42, a: i % 2 ? A : B, b: i % 2 ? '#8a1fa8' : '#1c4fd8' })), 0.08, 'quark');
    this.bubble(B, B, A, 0.4, 1.16);
    this.orbiters(4, (i) => ({ r: 1.18 + 0.05 * i, tilt: 1.2, turn: i * 0.785 + 0.3, sp: 2.4 + i * 0.35, size: 0.085, a: '#ffffff', b: C }), B);
  }
  b_molekuel(A: string, B: string, C: string): void {
    const P = [new V3(0, 0, 0), new V3(0.74, 0.4, 0.1), new V3(-0.72, 0.44, -0.1), new V3(0.06, -0.84, 0.12), new V3(1.02, -0.22, -0.2), new V3(-0.95, -0.3, 0.15), new V3(0.62, 1.0, -0.1), new V3(-0.5, -0.95, -0.2)];
    this.balls([{ v: P[0]!, r: 0.6, a: A, b: '#c02a6a' }, { v: P[1]!, r: 0.4, a: '#c8a0ff', b: '#4a1fc0' }, { v: P[2]!, r: 0.44, a: C, b: '#1a7fae' }, { v: P[3]!, r: 0.38, a: '#c8a0ff', b: '#4a1fc0' }, { v: P[4]!, r: 0.21, a: '#ffe8d0', b: A }, { v: P[5]!, r: 0.23, a: '#e0fff4', b: C }, { v: P[6]!, r: 0.2, a: '#e0fff4', b: '#3a9ad8' }, { v: P[7]!, r: 0.19, a: '#ffe8d0', b: A }], 0.05, 'hof');
    const m = new ToonMesh(merge([[0, 1], [0, 2], [0, 3], [1, 4], [2, 5], [1, 6], [3, 7]].map(([a, b]) => bond(P[a!]!, P[b!]!, 0.1))), 'plasma', 1); m.count = 1; m.setMatrixAt(0, new THREE.Matrix4()); m.look(0, col('#fff0ff'), col(B), 0.2, 0, 1); m.flush(); this.shape.add(m);
    this.orbiters(6, (i) => ({ r: 0.72 + 0.06 * (i % 3), tilt: 1.1, turn: i * 0.52, sp: 2.2 + 0.3 * i, size: 0.05, a: '#ffffff', b: C }), null);
    this.ups.push((t) => { this.shape.userData.z = Math.sin(t * 0.5) * 0.3; this.shape.rotation.y = Math.sin(t * 0.37) * 0.45; });
  }
  b_staub(A: string, B: string, C: string): void {
    const z = vnoise(31); this.body(lump(14, (v) => 0.8 + 0.2 * z(v.x * 1.9, v.y * 1.9, v.z * 1.9) + 0.09 * z(v.x * 5, v.y * 5, v.z * 5)), 'korn', A, B, C, 0.45, 0.4);
    this.kristalle(26, 0.74, 0.34, '#fff0b0', '#e8862a', 0.4, 0.3);
    this.shape.add(points(90, (i, v, c) => { v.setFromSphericalCoords(1.12 + 0.4 * ((i * 0.37) % 1), i * 2.4, i * 1.1); c.set(i % 3 ? A : C); return 0.05 + 0.07 * ((i * 0.61) % 1); }, 0.35));
  }
  b_kiesel(A: string, B: string, C: string): void {
    const z = vnoise(4); this.body(lump(18, (v) => 0.98 + 0.1 * z(v.x * 1.3, v.y * 1.3, v.z * 1.3)).scale(1.1, 0.9, 0.94), 'kiesel', A, B, C, 0.4, 0.3);
    this.orbiters(7, (i) => ({ r: 1.28 + (i % 3) * 0.09, tilt: 1.25, turn: 0.35, sp: 0.8 + (i % 3) * 0.13, size: 0.045 + 0.02 * (i % 3), a: C, b: i % 2 ? A : B }), null);
  }
  b_meteorit(A: string, B: string, C: string): void {
    // Ein echter Brocken: Schmelzkruste mit Daumenmulden, darunter Glut in den Rissen. Er rollt träge und bekommt bei Treffern Drall.
    const m = felsKern(kernForm('kruste', 2), 27, 'glut', 'kruste', 0.72, '#968a86', FELSTREFFER); this.shape.add(m); this.stein = m;
    const c = corona(C, B), k = (c.material as THREE.ShaderMaterial).uniforms.k!; c.scale.setScalar(2.2); this.add(c);
    this.ups.push((_t, _dt, e) => { k.value = 0.1 + 0.14 * e + 0.12 * this.hit; (m.material.uniforms.kI!.value as THREE.Vector4).y = Math.min(1.15, 0.8 + 0.4 * e + 0.3 * this.hit) + 0.28 * this.glut; });
    this.shape.add(points(26, (i, v, k) => { v.setFromSphericalCoords(1.1 + 0.45 * ((i * 0.37) % 1), i * 2.4, i * 1.1); k.set(i % 3 ? B : C); return 0.05 + 0.08 * ((i * 0.61) % 1); }, 0.5));
  }
  b_asteroid(A: string, B: string, C: string): void {
    const z = vnoise(21), k = craters(77, 12, 0.6); this.body(lump(30, (v) => 0.93 + 0.17 * z(v.x * 1.5, v.y * 1.5, v.z * 1.5) + 0.05 * z(v.x * 4, v.y * 4, v.z * 4) + k(v)).scale(1.1, 0.95, 1), 'stein', A, B, C, 0.35, 0.2);
    this.kristalle(9, 0.86, 0.3, C, '#1a7fb0', 0.2, 1.7);
    const m = new ToonMesh(itemGeo('rock', true), 'krater', 9), o = new THREE.Object3D(); m.count = 9; this.shape.add(m);
    this.ups.push((t) => { for (let i = 0; i < 9; i++) { const a = t * (0.35 + 0.05 * (i % 4)) + i * 0.7, r = 1.36 + 0.1 * (i % 3); o.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.3 + 0.1 * Math.sin(i * 3), Math.sin(a) * r * 0.9); o.rotation.set(t + i, t * 0.7, i); o.scale.setScalar(0.04 + 0.025 * (i % 3)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.look(i, col(A), col(B), 0, i * 0.1, 1); } m.flush(); });
  }
  b_mond(A: string, B: string, C: string): void {
    const z = vnoise(3), k = craters(13, 26, 0.42); this.body(lump(34, (v) => 0.985 + 0.03 * z(v.x * 3, v.y * 3, v.z * 3) + k(v) * 0.8), 'mond', A, B, C, 0.45, 0.12);
    this.shape.add(points(110, (i, v, c, z) => { const a = z() * 6.283, r = 1.25 + 0.3 * z(); v.set(Math.cos(a) * r, Math.sin(a) * r * 0.24 + Math.cos(a) * 0.3, Math.sin(a) * r); c.set(i % 4 ? C : '#ffffff'); return 0.04 + 0.06 * ((i * 0.31) % 1); }));
    this.orbiters(3, (i) => ({ r: 1.34 + i * 0.12, tilt: 1.3, turn: -0.3, sp: 0.5 + i * 0.09, size: 0.05 + 0.02 * i, a: '#ffffff', b: B }), null);
  }
  b_planet(A: string, B: string, C: string): void {
    const u = { ...U, cA: { value: col(A) }, cB: { value: col(B) }, cC: { value: col(C) } };
    const body = new THREE.Group(); this.shape.add(body);
    const land = new THREE.Mesh(new THREE.SphereGeometry(0.97, 144, 96), new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: `varying vec3 vP,vN,vW,vC,vL; varying mat3 vMat; ${DENT} ${NOISE} ${TER} void main(){ vec3 q=normalize(position); vP=q; vC=modelMatrix[3].xyz; float e=max(0.,ter(q)-SEA);
        vec4 w=modelMatrix*vec4(position*(1.+e*.55),1.); vec3 o=normalize(w.xyz-vC); w.xyz+=o*dent(o)*length(modelMatrix[0].xyz); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vMat=mat3(normalize(modelMatrix[0].xyz),normalize(modelMatrix[1].xyz),normalize(modelMatrix[2].xyz)); vL=normalize(transpose(vMat)*SUN); gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float uT; uniform vec3 cA,cB,cC,uRim,uDeep; varying vec3 vP,vN,vW,vC,vL; varying mat3 vMat; ${NOISE} ${TER} ${HITS}
        // Höhe für das Relief: Berge, Hügel, Wellen
        float hoch(vec3 q){ float h=ter(q); float l=smoothstep(SEA-.003,SEA+.004,h); return mix(.0035*n3(q*15.+uT*.3),(h-SEA)*1.15+.035*n3(q*17.)+.013*n3(q*38.),l); }
        void main(){ vec3 p=normalize(vP),n0=normalize(vN),V=normalize(cameraPosition-vW);
          float fine=f3(p*9.+3.)-.47, h=ter(p)+.05*fine, l=smoothstep(SEA-.003,SEA+.004,h), e=max(0.,h-SEA), lat=abs(p.y)+.16*(n3(p*4.)-.5);
          // Meer: tief, Schelf, Brandung
          vec3 sea=mix(cB*vec3(.12,.3,.5),cB*1.05,smoothstep(.3,.44,h)); sea=mix(sea,vec3(.12,.86,.86),smoothstep(.425,SEA,h)*.85);
          float foam=smoothstep(.55,1.,sin((SEA-h)*230.-uT*1.6+n3(p*20.)*2.))*smoothstep(.028,.0,SEA-h)*(1.-l); sea+=foam*.55;
          // Land: Strand, Wiese, Wald, Savanne, Fels, Schnee
          float hum=n3(p*2.3+11.); vec3 gr=mix(cA*1.02,vec3(.95,.8,.36),smoothstep(.5,.72,hum)*smoothstep(.62,.3,lat)); gr=mix(gr,cA*vec3(.28,.55,.55),smoothstep(.5,.6,n3(p*7.+2.)+.3*fine)*smoothstep(.62,.45,hum));
          vec3 la=mix(vec3(1.,.9,.64),gr,smoothstep(.004,.014,e)); la=mix(la,mix(vec3(.52,.4,.42),vec3(.78,.62,.52),.5+fine*2.),smoothstep(.095,.135,e+.12*fine)); la=mix(la,vec3(.97,.99,1.),smoothstep(.155,.18,e+.1*fine));
          vec3 b=mix(sea,la,l); float ice=smoothstep(.8,.85,lat+.1*fine); b=mix(b,mix(vec3(.72,.9,1.),vec3(1.),smoothstep(-.2,.3,fine)),ice);
          // Relief
          vec3 t1=normalize(cross(p,vec3(.13,1.,.27))),t2=cross(p,t1); float H=hoch(p); vec3 g=(hoch(normalize(p+t1*.012))-H)*t1+(hoch(normalize(p+t2*.012))-H)*t2; vec3 n=normalize(n0-vMat*g*62.);
          float d0=dot(n0,SUN),d=dot(n,SUN),nv=clamp(dot(n0,V),0.,1.); float day=smoothstep(-.22,.3,d0); float band=smoothstep(-.2,.55,d)*.7+smoothstep(.35,.8,d)*.3;
          float sh=cld(normalize(p+vL*.045)); band*=1.-.55*sh;
          vec3 c=b*(uRim*.2+.2)+uDeep*.25; c+=b*band*day*vec3(1.2,1.16,1.08); c+=b*vec3(.9,.32,.08)*exp(-d0*d0*30.)*.55;
          vec3 HV=normalize(SUN+V); float gli=pow(max(dot(n,HV),0.),110.)*1.3+pow(max(dot(n0,HV),0.),9.)*.22; c+=vec3(1.,.95,.85)*gli*(1.-l)*(1.-ice)*(1.-sh)*day;
          // Nachtseite: leuchtende Wälder
          float lum=smoothstep(.7,.82,n3(p*19.))*smoothstep(.5,.6,n3(p*5.+2.))*l*(1.-ice)*step(e,.1); c+=mix(uRim,cA,.4)*lum*(1.-day)*1.5;
          // Luft wird zum Rand hin dichter
          float fr=pow(1.-nv,2.1); c=mix(c,mix(uRim*vec3(.55,.85,1.25),vec3(.75,.95,1.1),day*.5)*(.16+.5*day),clamp(fr*.9,0.,.85));
          c=hits(c,normalize(vW-vC)); gl_FragColor=vec4(c,1.); }`,
    }));
    const wolken = new THREE.Mesh(new THREE.SphereGeometry(1.035, 72, 48), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: u,
      vertexShader: `varying vec3 vP,vN,vW,vC; ${DENT} void main(){ vP=normalize(position); vC=modelMatrix[3].xyz; vec4 w=modelMatrix*vec4(position,1.); vec3 o=normalize(w.xyz-vC); w.xyz+=o*dent(o)*length(modelMatrix[0].xyz); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float uT; uniform vec3 uRim,uDeep; varying vec3 vP,vN,vW,vC; ${NOISE} ${TER} void main(){ vec3 p=normalize(vP),n=normalize(vN),V=normalize(cameraPosition-vW); float a=cld(p); float t=cld(normalize(p+SUN*.03)); float d=dot(n,SUN)+(a-t)*.6; float day=smoothstep(-.25,.35,d);
        vec3 c=mix(uRim*.28+uDeep*.6,vec3(1.02,1.,.98),day); c+=vec3(.9,.4,.2)*exp(-d*d*26.)*.35; gl_FragColor=vec4(c,a*.93*smoothstep(.0,.35,dot(n,V))); }`,
    }));
    wolken.renderOrder = 1; body.add(land, wolken); body.rotation.z = 0.36;
    // Lufthülle: weicher Schein, auf der Sonnenseite heller
    const luft = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.ShaderMaterial({ ...additive, uniforms: u,
      vertexShader: `varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform vec3 uRim; varying vec2 v; void main(){ float d=length(v); float g=exp(-max(d-.98,0.)*7.5)*smoothstep(1.8,1.2,d); float s=smoothstep(-1.1,1.,dot(v/d,normalize(vec2(-.5,.7)))); gl_FragColor=vec4(mix(vec3(.12,.45,1.),uRim,.45)*g*(.12+.42*s),1.); }` }));
    luft.position.z = -0.3; luft.renderOrder = -4; this.add(luft);
    this.ups.push((_t, dt, e) => { land.rotation.y += dt * (0.13 + e * 0.35); wolken.rotation.y += dt * (0.17 + e * 0.42); });
    // Zwei Monde mit richtiger Oberfläche
    const m = new ToonMesh(itemGeo('krater'), 'mond', 2); m.count = 2; this.shape.add(m); const o = new THREE.Object3D(), tilt = [new THREE.Quaternion().setFromEuler(new THREE.Euler(1.18, 0, 0.42, 'ZXY')), new THREE.Quaternion().setFromEuler(new THREE.Euler(1.32, 0, -0.5, 'ZXY'))];
    this.ups.push((t) => { for (let i = 0; i < 2; i++) { const a = t * (i ? -0.95 : 0.6) + i * 2.4, r = i ? 1.5 : 1.78; o.position.set(Math.cos(a) * r, Math.sin(a) * r, 0).applyQuaternion(tilt[i]!); o.rotation.set(0.3, t * 0.4, 0); o.scale.setScalar(i ? 0.085 : 0.17); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.look(i, col(i ? '#ffd9b0' : '#f4ecff'), col(i ? '#8a5a4a' : '#7d76a8'), 0, 0.2 + i * 0.5, 1); } m.flush(); });
  }
  b_riese(A: string, B: string, C: string): void {
    const m = this.body(ico(24), 'gas', A, B, C, 0.6, 0.2); m.rotation.z = 0.2;
    const r = new THREE.Mesh(new THREE.RingGeometry(1.3, 2.15, 120, 1), ringMat(C, B)); r.rotation.set(-1.28, 0.24, 0); r.scale.setScalar(0.86); this.shape.add(r);
    this.planeten([{ geo: 'krater', pat: 'mond', r: 1.72, sp: 0.6, size: 0.1, a: '#e8f4ff', b: '#5a7ac0' }, { geo: 'huelle', pat: 'riss', r: 1.95, sp: -0.4, size: 0.075, a: '#ffd070', b: '#8a3a2a' }], 1.28, 0.24, C);
  }
  b_stern(A: string, B: string, C: string): void {
    this.body(ico(24), 'stern', A, B, C, 0.5, 0.1); const k = corona(A, B); (k.material as THREE.ShaderMaterial).uniforms.k!.value = 0.75; this.add(k);
    // Glutbögen: wachsen und fallen wieder in die Oberfläche
    const n = 7, m = new ToonMesh(new THREE.TorusGeometry(0.2, 0.032, 7, 26, Math.PI), 'plasma', n), o = new THREE.Object3D(); m.count = n; this.shape.add(m);
    this.ups.push((t, _d, e) => { for (let i = 0; i < n; i++) { const c = t * 0.16 + i * 0.37, p = c % 1, a = (Math.floor(c) * 2.4 + i * 0.9) % 6.283, h = Math.sin(p * Math.PI); o.position.set(Math.cos(a) * 0.97, Math.sin(a) * 0.97, 0.1); o.rotation.set(0, 0.5 * Math.sin(i * 4), a - Math.PI / 2, 'ZYX'); o.scale.set(0.7 + 0.5 * h, (0.3 + 1.1 * h) * (1 + 0.5 * e), 0.8 + 0.4 * h).multiplyScalar(h > 0.02 ? 1 : 0.001); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.look(i, col(A), col(B), 0.4, i * 0.2, 1); } m.flush(); });
  }
  b_system(A: string, B: string, C: string): void {
    const m = this.body(ico(16), 'stern', A, B, '#ffffff', 0.5, 0.12); m.scale.setScalar(0.5);
    const k = corona(A, B); k.scale.setScalar(1.35); (k.material as THREE.ShaderMaterial).uniforms.k!.value = 0.7; this.add(k);
    this.planeten([
      { geo: 'huelle', pat: 'riss', r: 0.74, sp: 1.5, size: 0.085, a: '#ffa050', b: '#6a2a2a' }, { geo: 'huelle', pat: 'gelaende', r: 0.96, sp: 0.95, size: 0.13, a: '#7ae88a', b: '#2a66d8' },
      { geo: 'krater', pat: 'mond', r: 1.15, sp: 0.7, size: 0.09, a: '#ffb08a', b: '#8a3a4a' }, { geo: 'ringed', pat: 'band', r: 1.42, sp: 0.45, size: 0.24, a: '#ffe0a8', b: '#c0607a' }, { geo: 'huelle', pat: 'wasser', r: 1.66, sp: 0.32, size: 0.12, a: C, b: '#2a4ad8' }], 1.12, 0.25, '#8aa8ff');
    const g = points(170, (i, v, c) => { const a = i * 2.4, r = 1.24 + 0.07 * Math.sin(i * 7.1); v.set(Math.cos(a) * r, Math.sin(a) * r, 0.03 * Math.sin(i * 3)); c.set(i % 3 ? '#c8a888' : '#fff0d0'); return 0.03 + 0.03 * ((i * 0.37) % 1); }, 0.25); g.quaternion.setFromEuler(new THREE.Euler(1.12, 0, 0.25, 'ZXY')); this.shape.add(g);
  }
  b_haufen(A: string, B: string, C: string): void {
    this.shape.add(flaeche(NEBEL, '#2a62b8', '#14206e', '#5aa8d8', 4));
    const T = [B, A, C, '#ff9a6a', '#bfe4ff', '#ffe8b8'];
    this.shape.add(points(620, (i, v, c, z) => { const u = z(), r = 0.16 + 1.0 * Math.pow(u, 1.2); v.setFromSphericalCoords(r, Math.acos(1 - 2 * z()), z() * 6.283); c.set(T[(i * 7) % 6]!).multiplyScalar(0.14 + 0.7 * u); return 0.05 + 0.06 * z() ** 2; }, 0.1));
    this.shape.add(points(16, (i, v, c) => { v.setFromSphericalCoords(0.3 + 0.8 * (i / 16), 0.6 + 1.9 * ((i * 0.377) % 1), i * 2.4); v.z = Math.abs(v.z); c.set(T[i % 6]!); return 0.42 + 0.3 * ((i * 0.53) % 1); }, 0.1));
  }
  b_nebel(A: string, B: string, C: string): void {
    const n = flaeche(NEBEL, A, B, C, 0), h = flaeche(NEBEL, B, '#2a1a7a', A, 7); h.scale.setScalar(1.12); h.position.z = -0.3; this.shape.add(h, n);
    this.shape.add(points(120, (i, v, c, z) => { const a = z() * 6.283, r = 1.1 * Math.sqrt(z()); v.set(Math.cos(a) * r, Math.sin(a) * r * 0.9, 0.3 + 0.3 * Math.sin(i)); c.set(i % 4 ? '#fff0ff' : C); return 0.04 + 0.05 * ((i * 0.37) % 1); }, 0.03));
    this.shape.add(points(9, (i, v, c) => { const a = i * 2.4 + 0.5, r = 0.95 * Math.sqrt((i + 0.4) / 9); v.set(Math.cos(a) * r, Math.sin(a) * r, 0.5); c.set(['#ffffff', C, '#ffd0a0'][i % 3]!); return 0.5 + 0.3 * ((i * 0.53) % 1); }, 0.03));
  }
  b_galaxie(A: string, B: string, C: string): void {
    const g = new THREE.Group(); g.rotation.x = -0.72; g.rotation.y = 0.24; this.shape.add(g); g.add(flaeche(GALAXIE, A, B, C, 0));
    g.add(points(240, (i, v, c, z) => { const t = Math.pow(z(), 0.7), th = (i % 2) * Math.PI + 2.2 * Math.log(0.2 + t * 1.3) + (z() - 0.5) * 0.7, r = 0.2 + t * 1.25; v.set(Math.cos(th) * r, Math.sin(th) * r, 0.05 + 0.1 * Math.sin(i * 3.1) * (1 - t)); c.set(i % 7 === 0 ? '#ff9ad0' : i % 3 ? C : A); return i % 29 === 0 ? 0.34 : 0.04 + 0.05 * ((i * 0.37) % 1); }, 0.12));
    this.shape.add(points(60, (_i, v, c, z) => { v.setFromSphericalCoords(0.7 + 0.8 * z(), Math.acos(1 - 2 * z()), z() * 6.283); c.set(A).multiplyScalar(0.6); return 0.05; }));
    const kl = flaeche(GALAXIE, '#ffd0a0', '#6a4ad0', '#ffa0e0', 5); kl.scale.setScalar(0.17); this.shape.add(kl); this.ups.push((t) => { kl.position.set(Math.cos(t * 0.35) * 1.3, Math.sin(t * 0.35) * 0.75 + 0.2, Math.sin(t * 0.35) * -0.8); kl.rotation.set(0.7, 0.5, 0); });
  }
  b_netz(A: string, B: string, C: string): void {
    this.shape.add(flaeche(NETZ, A, B, C, 0));
    this.shape.add(points(13, (i, v, c) => { v.setFromSphericalCoords(0.35 + 0.6 * ((i * 0.618) % 1), Math.acos(1 - (2 * (i + 0.5)) / 13), i * 2.4); c.set([A, '#ffd0a0', C][i % 3]!); return 0.34 + 0.22 * ((i * 0.53) % 1); }, 0.1));
    [[0.3, 0.34, '#ffe8c0', '#5a8aff'], [-0.42, -0.1, '#ffd0e8', '#a05aff'], [0.16, -0.5, '#d0fff0', '#2aa0c0'], [-0.2, 0.6, '#fff0b0', '#e0708a']].forEach(([x, y, a, b], i) => { const g = flaeche(GALAXIE, a as string, b as string, a as string, i * 3); g.scale.setScalar(0.15 + 0.03 * i); g.position.set(x as number, y as number, 0.5); g.rotation.set(0.8 - i * 0.4, 0.5 * i, 0); this.shape.add(g); });
  }
  b_multi(A: string, B: string, C: string): void {
    const pal = [['#fff0d0', '#8a5aff', C], ['#ffe0b0', '#ff5aa8', '#ffd0f0'], ['#e0fff4', '#2a9ae0', '#a0ffe8'], ['#fff0b0', '#f0803a', '#ffe0a0'], ['#f0e0ff', '#5a5aff', '#a0c8ff']];
    pal.forEach(([a, b, c], i) => { const g = flaeche(GALAXIE, a!, b!, c!, i * 3), w = i * 1.257 + 0.4; g.position.set(i ? Math.cos(w) * 0.6 : 0, i ? Math.sin(w) * 0.6 : 0, i ? 0.25 * Math.sin(i * 2) : 0.35); g.scale.setScalar(i ? 0.24 + 0.03 * (i % 3) : 0.36); g.rotation.set(-0.7 + 0.35 * i, 0.5 * Math.sin(i * 3), 0); this.shape.add(g); });
    this.shape.add(points(90, (i, v, c, z) => { v.setFromSphericalCoords(Math.cbrt(z()), Math.acos(1 - 2 * z()), z() * 6.283); c.set([A, B, C][i % 3]!); return i % 15 ? 0.05 : 0.3; }, 0.05));
    this.bubble(A, B, C, 1, 1.12);
  }
  private bubble(A: string, B: string, C: string, k = 1, r = 1.12): void {
    const m = new THREE.Mesh(ico(12, r), new THREE.ShaderMaterial({
      ...additive, uniforms: { ...U, a: { value: col(A) }, b: { value: col(B) }, c: { value: col(C) }, k: { value: k } },
      vertexShader: `varying vec3 n,w,p,vC; ${DENT} void main(){ p=position; vC=modelMatrix[3].xyz; vec4 q=modelMatrix*vec4(position,1.); vec3 o=normalize(q.xyz-vC); q.xyz+=o*dent(o)*length(modelMatrix[0].xyz); w=q.xyz; n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*q; }`,
      fragmentShader: `uniform float uT,k; uniform vec3 a,b,c; varying vec3 n,w,p,vC; ${NOISE} ${HITS} void main(){ vec3 V=normalize(cameraPosition-w); float f=1.-max(dot(normalize(n),V),0.); float s=n3(p*2.+uT*.2); vec3 fi=.5+.5*cos(6.28*(f*1.4+s*.7+uT*.03)+vec3(0.,2.1,4.2)); vec3 q=mix(mix(b,c,smoothstep(.3,.7,s)),fi,.35); vec3 o=q*pow(f,2.8)*.95+a*smoothstep(.95,.99,dot(reflect(-normalize(vec3(-.5,.6,.6)),normalize(n)),V))*.8+q*.04; o+=max(vec3(0.),hits(vec3(0.),normalize(w-vC)))*.7; gl_FragColor=vec4(o*k,1.); }`,
    })); m.renderOrder = 1; this.shape.add(m);
  }
  /** Endlos: aus zwei Bausteinen gemischt */
  b_endlos(A: string, B: string, C: string): void {
    const j = this.n; const outer = j % 4, inner = Math.floor(j / 4 + j) % 5;
    if (outer === 0) this.bubble(A, B, C);
    if (outer === 1) { const r = new THREE.Mesh(new THREE.RingGeometry(1.3, 2.2, 96, 1), ringMat(A, C)); r.rotation.set(-1.1, 0.3, 0); r.scale.setScalar(0.8); this.shape.add(r); }
    if (outer === 2) this.orbiters(6, (i) => ({ r: 1.1 + (i % 3) * 0.13, tilt: 1.2, turn: i * 0.52, sp: 1 + i * 0.1, size: 0.1, a: '#fff', b: i % 2 ? A : C }), B);
    if (outer === 3) this.shape.add(points(300, (i, v, c) => { const t = i / 300, th = t * 38; v.set(Math.cos(th) * (0.6 + 0.7 * t), Math.sin(th) * (0.6 + 0.7 * t), Math.sin(t * 30) * 0.3); c.set(i % 2 ? A : C); return 0.11; }, 0.3));
    const klein = (m: THREE.Mesh, k: number): void => { m.scale.setScalar(k); };
    if (inner === 0) klein(this.body(ico(16), 'stern', A, B, C, 0.5, 0.2), 0.66);
    if (inner === 1) klein(this.body(ico(16), 'gas', A, B, C, 0.6, 0.3), 0.74);
    if (inner === 2) { klein(this.body(lump(12, () => 1), 'korn', A, B, C, 0.5, 0.4), 0.5); this.kristalle(24, 0.5, 0.42, A, B, 0.4, j * 0.37); }
    if (inner >= 3) { const m = flaeche(inner === 3 ? GALAXIE : NEBEL, A, B, C, j); klein(m, 0.8); m.renderOrder = -1; this.shape.add(m); }
  }
  free(): void { this.traverse((o) => { if (o instanceof ToonMesh) o.free(); else if (o instanceof THREE.Mesh || o instanceof THREE.Points) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); }
}
