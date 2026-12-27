import * as THREE from 'three';
import { NOISE } from './glsl';
import { RAUSCH, TNOISE } from './rauschbild';
import { stage } from '../core/data/stages';

/** Jede Stufe ist ein eigener Ort, gebaut wie ein Foto: schwarzer Raum, ein Licht von links oben, feine Struktur, kaum Farbe.
 *  p = Bild (x etwa ±.75, y ±1.6 im Hochformat), w = Weltversatz (Parallaxe), T = Zeit. Einmalige Dinge (Sonne, Planet) hängen an fern(w), sonst treiben sie aus dem Bild. */
const STYLES: string[] = [
  // 0 Atom: Elektronenwolken weit außerhalb der Schärfe, dazwischen Knotenflächen aus Nichts
  `vec2 q=drh(.5)*p+w*.12; vec2 v=wv(q*.13+T*.0016); vec2 u=q+v*.9; float a=textureLod(uN,u*.15+.2,2.).g,b=textureLod(uN,u*.34-v*.2+T*.0012,1.5).g,g=tN(q*2.6).g;
   vec2 o=p+v*.5+fern(w),o1=o-vec2(-.6,1.),o2=o-vec2(.62,-.82),o3=o-vec2(-.75,-1.35); float l=.95*exp(-dot(o1,o1)*1.5)+.7*exp(-dot(o2,o2)*2.2)+.35*exp(-dot(o3,o3)*3.)+.1; float d=pow(a*.62+b*.5,1.7)*l;
   vec3 c=c0*.3+matt(c1,.35)*d*1.5+matt(c2,.55)*d*d*1.15+matt(c3,.5)*pow(d,3.5)*.5; return c*(.9+.2*g);`,
  // 1 Molekül: Lichtbrechung tief in dunkler Flüssigkeit, unten verliert sich alles in Unschärfe
  `vec2 q=drh(-.35)*p*vec2(1.,1.3)+w*.12; vec2 v=wv(q*.16+T*.0012); float ti=1.-smoothstep(-1.3,1.6,p.y-p.x*.6+v.x); vec2 P=mod(q*4.4+v*2.6,6.28318)-250.,i=P; float k=1.;
   for(int n=0;n<4;n++){ float t=T*.09*(1.-3.5/float(n+1)); i=P+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x)); k+=1./length(vec2(P.x/(sin(i.x+t)*200.),P.y/(cos(i.y+t)*200.))); } k=abs(1.17-pow(k*.25,1.4)); float ka=min(pow(k,8.)*1.7,1.6)*pow(1.-ti,1.1),ho=min(k*k*k,1.2);
   float n=wk(q*.17+v*.1,1.),se=tN(q*1.9).g; vec3 am=vec3(.46,.32,.15); vec3 c=c0*.4+matt(c1,.45)*n*(.8-.62*ti)*(.45+.55*ho); c+=mix(matt(c2,.6),am*1.5,.75)*ka*(.3+.6*n)*(.7+.6*se); c+=am*pow(1.-ti,3.)*(.1+.35*n); c+=matt(c2,.5)*pow(max(se-.55,0.),2.)*.35*(1.-ti); return c;`,
  // 2 Staubkorn: ein Sonnenstrahl fällt schräg durch einen dunklen Raum, im Strahl steht feiner Dunst
  `vec2 d=normalize(vec2(.42,-.9)); vec2 o=p-vec2(-.62,1.7)+fern(w)*.6; float t=dot(o,d),s=dot(o,vec2(-d.y,d.x)); float br=.21+t*.085; vec2 q=p+w*.12; vec2 v=wv(q*.17+vec2(T*.0016,-T*.001));
   float x=s/(br+.2),st=textureLod(uN,vec2(x*.21+.3,t*.01+T*.0012),2.).g*.6+textureLod(uN,vec2(x*.9,t*.016-T*.001),1.).g*.5; float kl=smoothstep(-br*1.3,-br*.35,s)*(1.-smoothstep(br*.1,br*1.35,s)),kn=smoothstep(br*1.45,br*2.,s)*(1.-smoothstep(br*2.1,br*2.9,s))*.32;
   float du=wk(drh(.45)*q*vec2(.62,.3)+v*.3,.8),fe=tN(q*3.1).g; float li=(kl+kn)*exp(-max(t,0.)*.38)*(.25+st*st*1.5); vec3 c=c0*.3+matt(c1,.35)*(.05+.2*du*du)*smoothstep(-2.4,1.6,p.y-p.x);
   c+=mix(matt(c2,.5),matt(c3,.4),li*.8)*li*(.3+.95*du*du)*(.8+.4*fe); return c;`,
  // 3 Kiesel: Scheibe aus Gas und Staub um eine junge Sonne, fast von der Kante gesehen
  `vec2 m=drh(-.34)*(p-vec2(.1,.98)+fern(w)); vec2 e=vec2(m.x,m.y*4.6); float r=length(e)+.001,a=atan(e.y,e.x)/6.28318; vec4 n1=textureLod(uN,vec2(a+r*.35-T*.0009,r*.42),1.5),n2_=textureLod(uN,vec2(a*2.+r*.6,r*1.5+.3),0.);
   float b=n1.g*.5+n2_.g*.35+textureLod(uN,vec2(.17,r*.6),0.).g*.45; float sch=smoothstep(.42,.86,b)*smoothstep(.1,.3,r)*exp(-r*.72); vec2 q=p+w*.1; float h=wk(q*.18+wv(q*.15)*.1,1.);
   vec3 c=c0*.28+matt(c1,.6)*h*h*.5; float vo=1.-.75*smoothstep(.02,.16,m.y); c+=mix(mix(matt(c2,.6),vec3(.5,.36,.28),.5),matt(c3,.3),exp(-r*2.2))*sch*(.5+1.5*exp(-r*1.4))*vo;
   float sp=exp(-abs(m.y+.012+.03*(n1.g-.5))*26.)*exp(-abs(m.x)*1.4); c+=mix(vec3(.8,.5,.36),c3,.4)*(exp(-dot(m,m)*70.)*.75+exp(-length(m*vec2(1.,1.7))*4.6)*.36); c*=1.-.8*sp*smoothstep(.02,.1,abs(m.x)+.03); return c;`,
  // 4 Trümmerfeld im Gegenlicht: schwarzer Raum, Sonne außerhalb des Bildes links oben, Staubschleier, die ihr Licht fangen
  `vec2 so=vec2(-1.25,1.75); float d=length(p-so); vec2 q=p*.85+w*.12; vec2 v=vec2(f2(q*1.3+T*.006),f2(q*1.5+4.-T*.005)); float a=f2(q*vec2(1.2,1.7)+v*1.5),b=f2(q*3.1+v*2.2+9.); float st=smoothstep(.42,.82,a*.75+b*.3); vec3 c=c0*(.75+.5*a); c+=c1*st*(.35+1.5*exp(-d*.75)); c+=mix(c1,c2,.6)*pow(st,2.)*b*(.2+1.6*exp(-d*.9)); c+=c2*exp(-d*1.35)*.55+c3*exp(-d*2.6)*.9; c=mix(c,c0*.55,smoothstep(.5,.72,f2(q*1.9+v+17.))*.75); c+=vec3(.05,.07,.11)*smoothstep(.45,.9,f2(q*.9+30.))*smoothstep(-1.,1.6,p.x-p.y); return c;`,
  // 5 Asteroid: über dem Gürtel aus fernem Schutt, darüber der Kegel des Tierkreislichts
  `vec2 m=drh(.42)*(p+vec2(.0,.5))+fern(w)*.5; vec2 q=p+w*.1; vec2 v=wv(q*.18); float du=wk(drh(.42)*q*vec2(.22,.6)+v*.25,1.),fe=tN(q*2.7).g; float dk=m.y+(du-.5)*.16,gu=exp(-dk*dk*26.)+.35*exp(-abs(dk)*3.6);
   vec3 oc=mix(matt(c2,.6),vec3(.46,.42,.37),.5); float li=.35+.75*(1.-smoothstep(-1.,1.,p.x-p.y*.35)); vec3 c=c0*.25+oc*gu*du*(.24+.5*du)*li*(.8+.4*fe); float ab=max(m.y,0.); c+=oc*exp(-pow(abs(m.x+.2+ab*.12)/(.24+.3*exp(-ab)),2.))*exp(-ab*.95)*smoothstep(-.35,.3,m.y)*.3*(.5+du);
   for(int i=0;i<4;i++){ float k=float(i),sk=9.5-2.1*k; vec2 g=drh(k*1.9+.3)*(p+w*(.05+.035*k))*sk+k*9.1; vec2 id=floor(g),h=vec2(h21(id+k*31.),h21(id+17.+k*13.)); vec2 o=drh(-k*1.9-.3)*(g-id-.5-(h-.5)*.5); if(dot(o,o)>.09||h21(id+5.)<.93-.75*exp(-dk*dk*(14.-2.5*k))) continue; float s=h21(id+41.),r=.05+.13*s*s*s; vec2 e=drh(h.x*9.)*o; e.x*=1.+h.y*.8; float l=length(e)/r+(textureLod(uN,o*.42+h,2.5).g-.5)*.95;
   vec2 nn=o/(r+.001); float sch=clamp(dot(nn,vec2(-.72,.62))*.75+.22+(textureLod(uN,o*.9+h*3.,3.).g-.5)*.9,0.,1.); float ra=(1.-smoothstep(.86-.05*(3.-k),1.,l)); c=mix(c,oc*(.03+(.42+.2*k)*sch*li),ra*(.55+.15*k)); } return c;`,
  // 6 Mond: über der Nachtseite eines gewaltigen Planeten, nur eine dünne Sichel mit Lufthülle im Licht
  `vec2 m=p-vec2(.62,-2.62)+fern(w)*.5; float R=1.98,d=length(m)/R; vec2 nn=m/(d*R); vec3 L=normalize(vec3(-.66,.6,-.36)); vec2 q=p+w*.1; vec2 v=wv(q*.16); float ne=wk(q*.17+v*.1,1.); vec3 c=c0*.22+matt(c1,.5)*ne*ne*.44*smoothstep(-1.2,1.7,p.y-p.x*.8);
   float az=smoothstep(-.2,1.,dot(nn,normalize(L.xy))); if(d<1.){ float z=sqrt(1.-d*d); vec3 n=vec3(m/R,z); vec2 k=drh(.5)*n.xy/(.55+.45*z)*vec2(.55,1.); vec2 vv=wv(k*.5+T*.0005); float wo=wl(k*.62+vv*.12,.3); wo=wo*wo*wo*2.6; float h=clamp(dot(n,L)*1.9+.04,0.,1.); h*=h*(3.-2.*h); vec3 bo=mix(matt(c1,.5)*.4,mix(matt(c2,.6),c3,min(wo,1.)*.5),clamp(wo,0.,1.));
   vec3 g=c0*.06+bo*h*1.05+matt(c2,.4)*pow(1.-z,5.)*az*(.1+.6*h); c=mix(c,g,1.-smoothstep(.9965,1.,d)); } c+=mix(matt(c2,.35),c3,.35)*az*(d<1.?exp(-(1.-d)*95.)*.5:exp(-(d-1.)*62.)*.6+exp(-(d-1.)*10.)*.09); return c;`,
  // 7 Gesteinsplanet: ein ferner Ringriese im Halbschatten, sein Schatten liegt auf den Ringen
  `vec2 m=p-vec2(.5,1.05)+fern(w)*.5; float R=.52; vec2 r=drh(.36)*m/R; vec3 L=normalize(vec3(-.8,.42,.28)); vec2 q=p+w*.1; float ne=wk(q*.18+wv(q*.15+T*.0006)*.1+.3,1.);
   vec3 gr=mix(matt(c2,.75),vec3(.52,.5,.45),.6); vec3 c=c0*.3+matt(c1,.55)*ne*ne*.5*(1.-smoothstep(-1.,1.9,p.y+p.x*.4)); float d=length(r); if(d<1.){ float z=sqrt(1.-d*d); vec3 n=vec3(r,z); vec3 l=vec3(drh(.36)*L.xy,L.z); float h=smoothstep(-.1,.85,dot(n,l)); float br=r.y*.95+z*.28; float ba=textureLod(uN,vec2(.31,br*.21),1.).r*.6+textureLod(uN,vec2(r.x*.05+T*.0003,br*.75),1.).g*.4;
   vec3 g=mix(mix(matt(c1,.6),gr,.35),gr*1.5,smoothstep(.3,.72,ba)); float rs=length(vec2(r.x+.12,(r.y-.2)*4.)); g*=1.-.6*smoothstep(1.2,1.32,rs)*(1.-smoothstep(1.9,2.05,rs))*step(r.y,.2); c=mix(c,g*h*.85*(.35+.65*z)+c0*.06,1.-smoothstep(.985,1.,d)); }
   float rd=length(vec2(r.x,r.y*4.)); if(rd>1.2&&rd<2.4&&(r.y<0.||d>.995)){ float f=textureLod(uN,vec2(rd*.62,.43),1.).g*.6+textureLod(uN,vec2(rd*2.1,.2),0.).r*.5; float dk=smoothstep(1.24,1.34,rd)*(1.-smoothstep(2.18,2.3,rd))*smoothstep(.22,.7,f)*(1.-.85*smoothstep(1.86,1.88,rd)*(1.-smoothstep(1.94,1.97,rd)));
   vec2 sl=normalize(drh(.36)*L.xy); float qu=abs(dot(r,vec2(-sl.y,sl.x))); float sh=1.-.93*step(0.,r.y)*smoothstep(-.1,.3,r.x)*(1.-smoothstep(.75,1.05,qu)); c=mix(c,gr*(.5+.35*f)*sh*(.62+.25*(1.-smoothstep(-1.5,1.5,r.x))),dk*.82); } return c;`,
  // 8 Riesenplanet: warmer Staub in Schichten, eine kleine ferne Sonne wirft Schattenbänder hindurch
  `vec2 so=vec2(-.4,1.14)-fern(w)*.5,o=p-so; float d=length(o); vec2 q=drh(.24)*p*vec2(.5,1.5)+w*vec2(.06,.12); vec2 v=wv(q*.17+T*.0009); vec2 u=q*.2+v*.1; float s=wk(u,1.); vec2 lr=drh(.24)*(-o/(d+.05))*vec2(.5,1.5)*.022; float vo=wk(u+lr,1.); float di=smoothstep(.2,.95,s); float ka=clamp(.3+(s-vo)*3.2,0.,1.);
   float st=1.-.55*smoothstep(.12,.7,d)*smoothstep(.15,.8,textureLod(uN,vec2(atan(o.x,-o.y)*.31831+.2,.35+T*.0008),3.).g); vec3 wa=mix(matt(c1,.4),matt(c2,.4),exp(-d*.6)); vec3 c=c0*.25+wa*di*(.25+ka)*(.12+.85*exp(-d*.8))*st*1.15; c+=matt(c2,.4)*exp(-d*1.5)*.3*st*(1.-.7*di); c*=1.-.6*smoothstep(.45,.75,textureLod(uN,u*.7+.5,1.).g)*smoothstep(.15,.7,d);
   c+=mix(c2,c3,.6)*(exp(-d*d*1100.)*1.1+exp(-d*12.)*.35); return c;`,
  // 9 Stern: am Rand der Glut, die Korona steht in feinen Strahlen im Schwarz
  `vec2 m=p-vec2(-1.5,-1.75)+fern(w)*.35; float R=1.32,d=length(m)/R,a=atan(m.x,m.y); vec2 v=textureLod(uN,vec2(a*.35,d*.22-T*.0016),2.).rg-.5; float s1=textureLod(uN,vec2(a*.85+v.x*.1,d*.045-T*.001),1.).g,s2=textureLod(uN,vec2(a*2.7+v.y*.12,d*.09-T*.002),0.).r,s3=textureLod(uN,vec2(a*.42+.6,d*.06),2.).r;
   vec3 gl=mix(matt(c2,.15),vec3(.9,.42,.14),.4); vec3 c=c0*.18; float h=max(d-1.,0.); vec3 ob=vec3(0.); if(d<1.002){ float z=sqrt(max(1.-d*d,0.)); vec2 k=m/(.5+.5*z); vec2 vv=wv(k*.35+T*.0012); float g=textureLod(uN,k*.5+vv*.3,.5).g*.4+textureLod(uN,k*1.7+vv*.4-T*.001,2.).a*.4+textureLod(uN,k*4.1+vv*.3,3.2).g*.3; ob=mix(vec3(.16,.025,.005),gl,smoothstep(.2,.95,g))*(.2+.65*pow(1.-z,1.6)); ob+=c3*pow(max(g-.5,0.),2.)*1.1*(1.-z*.7); }
   if(d>.995){ float str=pow(s1,2.2)*.9+pow(s2,3.)*.5; float ho=exp(-h*mix(5.5,1.35,smoothstep(.3,.75,s3))); c+=mix(matt(c1,.2),matt(c3,.35),ho*.8)*ho*(.1+str)*.85; float pr=smoothstep(.5,.75,textureLod(uN,vec2(a*1.3+.1,h*1.4-T*.0012),0.).a+.1); c+=gl*exp(-h*17.)*(.25+pr*.5); } c=mix(ob,c,smoothstep(.996,1.001,d)); c+=gl*exp(-abs(d-1.)*70.)*.4; return c;`,
  // 10 Sonnensystem: das Band der Milchstraße, zerfressen von dunklen Staubstraßen
  `vec2 q=drh(-.6)*(p+vec2(-.05,-.12))+fern(w)*.4; vec2 u=q+w*.06; vec2 v=wv(u*.2); float b=wk(u*vec2(.62,.4)+v*.3+.35,1.),ko=tN(u*4.7).g,k2=tN(u*2.3+.3).g,a=tN(u*vec2(.3,.17)+v*.2).g*.75+b*.25; float x=q.x+(textureLod(uN,u*.16+.6,2.).g-.5)*.22; float ba=exp(-x*x*6.),ke=exp(-x*x*13.-pow(q.y-.85,2.)*1.4);
   float rf=exp(-pow((x+.03+(a-.5)*.3)*5.5,2.)); float st=smoothstep(.44,.74,b*.72+a*.3+rf*.24); vec3 li=mix(matt(c2,.75)*.7,mix(vec3(.82,.66,.47),c3,.25),clamp(ba*.45+ke*.8,0.,1.)); vec3 c=c0*.3+matt(c1,.55)*exp(-x*x*2.)*.2;
   c+=li*(ba*.62+ke*.7)*(.35+.55*ko+.6*k2*k2)*(1.-.94*st)*(.6+.7*a); c+=vec3(.17,.085,.05)*st*ba*.3*(.3+b); return c;`,
  // 11 Sternhaufen: blauer Staub, der nur Licht zurückwirft, fein gekämmt wie Haar
  `vec2 f0=fern(w)*.6; vec2 q=p+w*.09; vec2 v=wv(q*.13); vec2 k=drh(-.75)*q+v*.85; float fa=tN(vec2(k.x*.13,k.y*.9)).g*.5+tN(vec2(k.x*.3,k.y*2.6)+.3).g*.33+tN(vec2(k.x*.6,k.y*6.)+.7).g*.2; float wo=wk(q*.2+v*.35+.6,1.);
   vec2 a=p-vec2(-.46,1.08)+f0,b=p-vec2(.48,.7)+f0,d=p-vec2(.36,-.95)+f0,e=p-vec2(-.6,-.42)+f0; float la=length(a),lb=length(b),ld=length(d),le=length(e); float li=1.1*exp(-la*2.)+.6*exp(-lb*3.)+.9*exp(-ld*2.4)+.4*exp(-le*3.6);
   float di=wo*wo*(.35+3.2*fa*fa*fa); vec3 bl=mix(matt(c2,.42),vec3(.3,.46,.8),.5); vec3 c=c0*.28+matt(c1,.4)*di*.32; c+=bl*li*di*1.05+vec3(.62,.78,1.)*li*li*di*.32; float ke=exp(-la*la*1900.)+.6*exp(-lb*lb*3400.)+.8*exp(-ld*ld*2400.)+.45*exp(-le*le*4200.); c+=vec3(.8,.9,1.)*ke+bl*(exp(-la*15.)+.5*exp(-lb*19.)+.7*exp(-ld*16.)+.3*exp(-le*20.))*.42; return c;`,
  // 12 Nebel: Staubsäulen vor leuchtendem Gas, das Licht frisst ihre linke Kante an
  `vec2 q=p+w*.1; vec2 v=wv(q*.18+T*.0006); float h=wk(q*.2+v*.1,1.),hf=tN(q*.7+v*.25+.4).g; vec2 s=p+fern(w)*.8; vec2 l0=vec2(-.045,.055); float r0=tN(s*3.1).g*.12,r1=tN(s*vec2(.42,.26)+.2).g*.62+tN(s*vec2(1.3,.85)+.5).g*.27+r0,r2=tN((s+l0)*vec2(.42,.26)+.2).g*.62+tN((s+l0)*vec2(1.3,.85)+.5).g*.27+r0; float A=-9.,B=-9.;
   for(int i=0;i<4;i++){ vec4 z=i==0?vec4(-.34,.02,.13,.3):i==1?vec4(.12,-.62,.1,.1):i==2?vec4(.55,.5,.17,-.16):vec4(-.05,-1.12,.6,0.); vec2 a=s-z.xy,b=a+l0; float ya=-a.y,yb=-b.y; float wa=z.z*(1.-exp(-max(ya,0.)*9.))*(.75+.55*max(ya,0.)),wb=z.z*(1.-exp(-max(yb,0.)*9.))*(.75+.55*max(yb,0.)); A=max(A,(ya<0.?ya:0.)*1.4+wa-abs(a.x+z.w*ya*.35)); B=max(B,(yb<0.?yb:0.)*1.4+wb-abs(b.x+z.w*yb*.35)); }
   A+=(r1-.52)*.42; B+=(r2-.52)*.42; float sa=smoothstep(-.02,.05,A),ka=smoothstep(-.03,.03,A)*clamp((A-B)*7.+.1,0.,1.)*exp(-max(A,0.)*7.); float li=exp(-length(p-vec2(-.5,1.3))*.72); vec3 ro=mix(matt(c2,.5),vec3(.5,.22,.18),.55),tu=mix(matt(c3,.65),vec3(.22,.38,.42),.6);
   vec3 gas=mix(ro,tu,smoothstep(.15,.75,h*.55+li*.75-.12))*(.1+1.9*h*h*(.4+hf))*(.1+1.*li); vec3 c=c0*.2+gas; c=mix(c,c0*.1+vec3(.024,.014,.011)*(.4+2.2*r1*r1)+ro*.02,sa*.97); c+=mix(vec3(.85,.52,.3),matt(c3,.5),.25)*ka*(.2+1.5*li)*(.2+1.3*r1); return c;`,
  // 13 Galaxie: tiefes Feld, ferne Lichtflecken jeder Form hinter einem riesigen, kaum sichtbaren Halo
  `vec2 q=p+w*.05; vec2 v=wv(q*.17); vec2 m=drh(.72)*(p-vec2(.42,1.)+fern(w)*.6); float e=length(m*vec2(1.,3.1)),n=wk(m*vec2(.3,.8)+.1,1.),sl=wk(drh(.72)*q*vec2(.13,.3)+v*.07+.5,1.); vec3 wm=vec3(.74,.63,.52); vec3 c=c0*.28+matt(c1,.6)*sl*sl*.5;
   float sb=exp(-pow((m.y-.02+.09*(n-.5))*17.,2.))*(1.-smoothstep(.15,1.,abs(m.x))); c+=mix(matt(c2,.72),wm,.45+.4*exp(-e*3.))*(exp(-e*1.7)*.42+exp(-e*4.5)*.5+exp(-e*16.)*.4)*(1.-.88*sb*smoothstep(.25,.6,n))*(.75+.5*n); c+=wm*exp(-pow(length(m*vec2(1.,1.6)+vec2(.25,.12))-.62,2.)*160.)*.05*n*(1.-smoothstep(-.5,.2,m.y));
   for(int i=0;i<3;i++){ float k=float(i); vec2 g=drh(.7+k*1.3)*(p+w*(.05+.02*k))*(1.7+1.5*k)+k*7.3; vec2 id=floor(g); vec2 h=vec2(h21(id+k*31.),h21(id+17.+k*13.)); vec2 o=g-id-.5-(h-.5)*.5; float s=h21(id+41.); if(s<.35||dot(o,o)>.06) continue; o=drh(h.x*19.)*o; o.y*=1.+3.2*h.y*h.y; float l=length(o),gr=.06+.085*s*s; float hl=h21(id+77.); float w1=.5+.5*sin(atan(o.y,o.x+1e-4)*2.+l/gr*3.2);
   vec3 fa=mix(vec3(.95,.62,.4),mix(vec3(.55,.66,.95),matt(c3,.4),.3),smoothstep(.25,.8,h21(id+5.))); c+=fa*(exp(-l/gr*2.2)*(.45+.55*w1)*.8+.7*exp(-l*l/gr/gr*26.))*(.16+1.*hl*hl*hl)*(1.-smoothstep(.12,.24,l)); } return c;`,
  // 14 Galaxienhaufen: das kosmische Netz, Fäden aus Materie laufen in Knoten zusammen
  `vec2 q=drh(.35)*p+w*.1; vec2 v=wv(q*.16+T*.0004); float f=tN(q*2.9).g,g=wk(q*.13+v*.3+.1,1.); vec2 fz=tN(q*.55+v*.2).rg-.5; vec3 c=c0*.25+matt(c1,.5)*g*g*.24; float fa=0.,kn=0.;
   for(int i=0;i<2;i++){ float k=float(i); vec2 u=(q+w*.03*k)*(1.25+1.9*k)+v*(.9+k)+fz*(.34+.3*k)+k*5.3; vec2 b=floor(u),r=u-b; vec3 d=vec3(9.); for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ vec2 z=vec2(x,y),h=z+vec2(h21(b+z+k*7.),h21(b+z+23.))-r; float l=dot(h,h); d=l<d.x?vec3(l,d.xy):l<d.y?vec3(d.x,l,d.y):l<d.z?vec3(d.xy,l):d; } d=sqrt(d); float e=d.y-d.x,z=d.z-d.x; float st=(1.-.45*k)*(.16+1.7*g*g);
   fa+=(exp(-e*9.)*.34+exp(-e*24.)*.42)*st*(.35+1.1*exp(-z*3.)); kn+=exp(-z*z*60.)*st*(1.-.3*k); }
   c+=mix(matt(c2,.62),vec3(.34,.4,.46),.4)*fa*(.45+.5*fa)*(.25+1.2*f)*.8; c+=matt(c1,.35)*fa*.4; c+=mix(vec3(.95,.72,.45),matt(c3,.4),.35)*kn*(.15+1.5*f*f)*.8; return c;`,
  // 15 Multigalaxie: eine riesige, hauchdünne Haut, in der sich das Licht in Schlieren bricht
  `vec2 q=drh(.6)*p+w*.08; vec2 v=wv(q*vec2(.07,.12)+T*.001); vec2 u=q*vec2(.07,.17)+v*.13; vec2 v2=wv(u+vec2(T*.0008,0.)); float di=textureLod(uN,u*.7+v2*.12,2.).g*1.5+textureLod(uN,vec2(u.x*1.2,u.y*2.6)+v2*.2+.4,1.).g*.34+p.y*.3; vec3 f=.5+.5*cos(6.28318*(di*1.05+vec3(0.,.3,.62))); f=mix(f,vec3(dot(f,vec3(.33))),.62);
   float hu=textureLod(uN,q*.15+v*.4+.62,1.5).g; hu=.12+.88*smoothstep(.15,1.,hu); float gl=tN(vec2(u.x*2.4,u.y*9.)+v2*.5).g; float li=.32+.85*exp(-length(p-vec2(-.6,1.3))*.6); vec3 c=c0*.28+matt(c1,.5)*hu*.12; c+=(f*.62-.02)*mix(matt(c2,.65),vec3(.62,.6,.62),.6)*hu*li*(.62+.95*gl*gl)*1.25; c+=matt(c3,.6)*pow(gl,4.)*hu*li*.2; return c;`,
];

/** Wie hell ein Ort sein darf: Der Kern bleibt immer das Hellste im Bild */
const HELL = [1, 1, 1, 1, 0.8, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
const frag = (style: number): string => /* glsl */ `
  precision highp float; varying vec2 vU; uniform float T,uA,uS,uZoom; uniform vec2 uW; uniform vec3 c0,c1,c2,c3; ${NOISE} ${TNOISE}
  mat2 drh(float a){ float s=sin(a),c=cos(a); return mat2(c,-s,s,c); }
  vec3 matt(vec3 c,float k){ return mix(c,vec3(dot(c,vec3(.3,.59,.11))),k); }
  vec2 fern(vec2 w){ return .16*sin(w*.3); }
  vec2 wv(vec2 q){ return textureLod(uN,q,3.).rg-.5; } // weicher Versatz: verbiegt Wolken, ohne sie zu marmorieren
  float wk(vec2 q,float f){ return texture2D(uN,q).g*.5+texture2D(uN,q*2.3+.17).g*.3+texture2D(uN,q*5.3+.41).g*.2*f; } // Wolke in drei Feinheiten
  float wl(vec2 q,float l){ return textureLod(uN,q,l).g*.5+textureLod(uN,q*2.3+.17,l+1.2).g*.3+textureLod(uN,q*5.3+.41,l+2.4).g*.2; } // dasselbe mit fester Schärfe: in Verzweigungen ist die automatische nicht erlaubt
  vec3 sky(vec2 p, vec2 w){ ${STYLES[style]} }
  void main(){ vec2 p=(vU*2.-1.)*vec2(uA,1.)*1.6*uZoom; vec3 c=sky(p,uW);
    c*=1.-.32*smoothstep(.7,2.1,length(p/uZoom)); c*=${HELL[style]!.toFixed(2)}*mix(.62,1.,smoothstep(.15,1.05,length(p/uZoom-vec2(0.,.1)))); float mx=max(c.r,max(c.g,c.b)); c/=1.+.7*max(0.,mx-.5); c+=(h21(vU*917.+T)-.5)*.012; gl_FragColor=vec4(max(c,0.)*uS,1.); }`;

interface Layer { mat: THREE.ShaderMaterial; rt: THREE.WebGLRenderTarget; stage: number }

/** Rendert den Ort in eine kleine Textur und blendet beim Aufstieg über */
export class Backdrop {
  readonly mesh: THREE.Mesh;
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private scene = new THREE.Scene();
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private cur!: Layer; private old: Layer | null = null;
  private mix = 1; private frame = 0; private h = 480; private aspect = 0.5;
  private show: THREE.ShaderMaterial;
  dim = 1;
  constructor() {
    this.scene.add(this.quad); this.quad.frustumCulled = false;
    this.show = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { a: { value: null }, b: { value: null }, m: { value: 1 }, dim: { value: 1 } },
      vertexShader: `varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,1.,1.); }`,
      fragmentShader: `varying vec2 u; uniform sampler2D a,b; uniform float m,dim; void main(){ vec2 q=u-.5; if(m>=1.){ gl_FragColor=vec4(texture2D(a,u).rgb*dim,1.); return; }
        // Der alte Ort schrumpft zu einem Fleck um den Kern, der neue weitet sich
        float k=smoothstep(0.,1.,m); float s=pow(1.-k,-1.7); vec2 o=q*s; vec3 A=texture2D(a,.5+q*mix(.35,1.,k)).rgb; vec3 B=texture2D(b,clamp(.5+o,.0,1.)).rgb;
        float e=mix(1.,smoothstep(.5,.22,length(o)),smoothstep(0.,.12,k)); gl_FragColor=vec4(mix(A,B*(1.+k),e)*dim,1.); }`,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.show);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = -100;
  }
  private layer(n: number): Layer {
    const s = stage(n); const c = s.sky.map((x) => new THREE.Color(x));
    if (n >= 16) for (const x of c) { const g = x.r * 0.3 + x.g * 0.59 + x.b * 0.11; x.lerp(new THREE.Color(g, g, g), 0.42).multiplyScalar(0.82); } // erzeugte Farben sind für Fotos zu kräftig
    const mat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }`, fragmentShader: frag(s.style),
      uniforms: { uN: RAUSCH, T: { value: 0 }, uA: { value: 1 }, uS: { value: 1 }, uZoom: { value: 1 }, uW: { value: new THREE.Vector2() }, c0: { value: c[0] }, c1: { value: c[1] }, c2: { value: c[2] }, c3: { value: c[3] } },
    });
    return { mat, stage: n, rt: new THREE.WebGLRenderTarget(Math.round(this.h * this.aspect), this.h, { depthBuffer: false, generateMipmaps: false }) };
  }
  size(aspect: number, h: number): void {
    this.aspect = aspect; this.h = h;
    for (const l of [this.cur, this.old, this.ready]) l?.rt.setSize(Math.max(8, Math.round(h * aspect)), h);
    this.frame = 0;
  }
  private ready: Layer | null = null;
  /** Nächsten Ort vorab übersetzen, damit der Aufstieg nicht ruckelt */
  prepare(r: THREE.WebGLRenderer, n: number): void {
    if (this.ready?.stage === n || this.cur.stage === n) return; if (this.ready) { this.ready.mat.dispose(); this.ready.rt.dispose(); }
    this.ready = this.layer(n); const m = this.quad.material; this.quad.material = this.ready.mat;
    // ins selbe Ziel wie später zeichnen, sonst entsteht beim Aufstieg doch noch ein zweites Programm
    const z = r.getRenderTarget(); r.setRenderTarget(this.ready.rt); void r.compileAsync(this.scene, this.cam); r.setRenderTarget(z); this.quad.material = m;
  }
  bereit(n: number): boolean { return this.ready?.stage === n || this.cur.stage === n; }
  set(n: number, blend: boolean): void {
    if (this.cur && this.cur.stage === n) return;
    if (this.old) { this.old.mat.dispose(); this.old.rt.dispose(); this.old = null; }
    if (this.cur) { if (blend) { this.old = this.cur; this.mix = 0; } else { this.cur.mat.dispose(); this.cur.rt.dispose(); } }
    this.cur = this.ready?.stage === n ? this.ready : this.layer(n); if (this.cur === this.ready) this.ready = null; this.frame = 0;
  }
  render(r: THREE.WebGLRenderer, t: number, dt: number, x: number, y: number, every: number): void {
    if (this.mix < 1) { this.mix = Math.min(1, this.mix + dt / 1.7); if (this.mix >= 1 && this.old) { this.old.mat.dispose(); this.old.rt.dispose(); this.old = null; } }
    if (this.frame++ % every === 0) {
      const u = this.cur.mat.uniforms;
      u.T!.value = t; u.uA!.value = this.aspect; (u.uW!.value as THREE.Vector2).set(x * 0.12, y * 0.12);
      this.quad.material = this.cur.mat;
      const old = r.getRenderTarget(); r.setRenderTarget(this.cur.rt); r.render(this.scene, this.cam); r.setRenderTarget(old);
    }
    const s = this.show.uniforms; s.a!.value = this.cur.rt.texture; s.b!.value = (this.old ?? this.cur).rt.texture; s.m!.value = this.mix; s.dim!.value = this.dim;
  }
}

/** Sterne in mehreren Tiefen, umlaufend im Shader verschoben: ein Zeichenaufruf */
export class Stars extends THREE.Points {
  constructor(n = 420) {
    const p = new Float32Array(n * 3), c = new Float32Array(n);
    for (let i = 0; i < n; i++) { p[i * 3] = Math.random(); p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = Math.random(); c[i] = Math.random(); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(c, 1));
    super(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { T: { value: 0 }, w: { value: new THREE.Vector2() }, asp: { value: 0.5 }, px: { value: 1 }, col: { value: new THREE.Color('#fff') }, z: { value: 1 }, a: { value: 1 } },
      vertexShader: `attribute float s; uniform float T,asp,px,z; uniform vec2 w; varying float v,f; void main(){ float d=.15+.85*position.z*position.z; float gr=pow(s,6.); vec2 q=fract(position.xy-w*d*.05*vec2(1./asp,1.)*.6)*2.-1.; q*=mix(1.,z,d); gl_Position=vec4(q*1.05,.9999,1.); v=(.14+.3*fract(s*37.)+.75*gr)*(.55+.45*d)*(.86+.14*sin(T*(.5+s)+s*50.)); f=fract(s*91.); gl_PointSize=px*(1.25+.55*d+1.7*gr); }`,
      fragmentShader: `uniform vec3 col; uniform float a; varying float v,f; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=length(p); float g=exp(-d*d*3.6); vec3 t=mix(vec3(1.,.8,.62),vec3(.74,.86,1.),smoothstep(.2,.8,f)); gl_FragColor=vec4(mix(col,t,.7)*g*v*a,1.); }`,
    }));
    this.frustumCulled = false; this.renderOrder = -90;
  }
  get u(): Record<string, THREE.IUniform> { return (this.material as THREE.ShaderMaterial).uniforms; }
}
