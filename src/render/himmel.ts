import { TNOISE } from './rauschbild';

/**
 * Oberflächen von Himmelskörpern, gemeinsam für die kleinen (schild.ts) und die großen Kerne (core.ts).
 * ober() setzt alb (Farbe, linear), hh (Höhe), gla (Glanz), wol (Wolken davor), emi (eigenes Licht), luf (Farbe der Lufthülle).
 */
export const TYP = { mond: 0, wueste: 1, erde: 2, ozean: 3, eis: 4, lava: 5, gas: 6, stern: 7, zwerg: 8, dunst: 9 } as const;
export type Typ = keyof typeof TYP;
export const OBER = /* glsl */ `${TNOISE}
  vec3 alb,emi,luf; float hh,gla,wol;
  vec4 K(vec3 p,float k,float o){ vec3 w=pow(abs(p),vec3(6.)); w/=w.x+w.y+w.z; return tN(p.zy*k+o)*w.x+tN(p.xz*k+o*1.7+.31)*w.y+tN(p.xy*k+o*2.3+.62)*w.z; }
  void ober(float ty,vec3 p,float s,vec3 a,vec3 b,float T){ alb=a; emi=vec3(0.); luf=vec3(0.); hh=0.; gla=0.; wol=0.; float o=s*3.7;
    if(ty<.5){ // Mond: helles Hochland voller Krater, dunkle glatte Meere, Strahlen um junge Einschläge
      vec4 g=K(p,.17,o),m=K(p,.42,o+.2),f=K(p,1.25,o+.5); float me=smoothstep(.5,.62,g.r*.75+m.g*.25); float kr=(m.b-.5),kf=(f.b-.5);
      hh=kr*1.5*(1.-.45*me)+kf*.55*(1.-.7*me)+f.r*.05; alb=mix(a,b,me*.85)*(.62+.45*m.r+.28*f.g); alb*=1.+clamp(kr*1.3,-.35,.6);
      vec3 d=normalize(vec3(sin(s*9.),cos(s*7.)*.7,.8)); float x=acos(clamp(dot(p,d),-1.,1.)); vec3 e=normalize(cross(d,vec3(.1,1.,.2))); float an=atan(dot(p,e),dot(p,cross(d,e))); float st=texture2D(uN,vec2(an*.4775,.3+s),1.).a; alb+=a*smoothstep(.3,.75,st)*exp(-x*2.3)*smoothstep(.05,.12,x)*.75+a*exp(-x*x*150.)*.5; hh-=exp(-x*x*220.)*.25; }
    else if(ty<1.5){ // Wüste: Dünen, dunkle Felsflächen, Schluchten, Raureif an den Polen
      vec4 g=K(p,.2,o),m=K(p,.55,o+.3),f=K(p,1.7,o+.7); float du=smoothstep(.45,.66,g.r*.7+m.r*.3); alb=mix(a,b,du)*(.7+.35*m.g+.28*f.r); float sch=smoothstep(.56,.8,K(p,.24,o+.9).a)*smoothstep(.4,.6,g.g); alb*=1.-.6*sch; hh=(m.b-.5)*.7+f.r*.16+m.r*.3-sch*.5;
      float pol=smoothstep(.86,.93,abs(p.y)+.12*(m.r-.5)); alb=mix(alb,vec3(.78,.76,.74),pol); luf=mix(a,vec3(.8,.62,.5),.5)*.35; wol=smoothstep(.62,.95,K(p*vec3(1.,1.,1.),.3,o+T*.004).g)*.25; }
    else if(ty<3.5){ // Erde und Ozeanwelt
      float oz=step(2.5,ty); vec4 g=K(p,.19,o),m=K(p,.6,o+.4),f=K(p,1.9,o+.1); float h=g.r*.66+m.r*.24+f.r*.1-oz*.17; float l=smoothstep(.548,.556,h),fl=smoothstep(.47,.552,h);
      vec3 see=mix(b*.12,b*.55,fl*fl)+vec3(.0,.05,.055)*smoothstep(.525,.552,h); float br=abs(p.y)+.16*(m.g-.5);
      vec3 la=mix(a*vec3(.55,.62,.42),vec3(.36,.27,.16),smoothstep(.42,.62,m.g+.35*smoothstep(.5,.15,br)*.6)); la=mix(la,vec3(.2,.17,.14),smoothstep(.64,.74,h)); la*=.55+.7*f.g; la=mix(la,vec3(.75),smoothstep(.74,.8,h));
      alb=mix(see,la,l); float ei=smoothstep(.8,.86,br+.05*f.r); alb=mix(alb,vec3(.72,.77,.8),ei); gla=(1.-l)*(1.-ei); hh=l*((h-.55)*2.4+f.r*.22);
      vec3 q=p; float wi=K(p,.16,o+.6).r-.5; q.xz+=wi*.55*vec2(p.z,-p.x); q.y*=1.25; q=normalize(q); vec4 c=K(q,.27,o+T*.0022),c2=K(q,.8,o-T*.003); float ce=c.g*.62+c.a*.25+c2.r*.32; wol=smoothstep(.58-.05*oz,.86,ce); luf=vec3(.23,.47,1.); }
    else if(ty<4.5){ // Eis: glatte helle Schollen, rostige Risse
      vec4 g=K(p,.22,o),m=K(p,.7,o+.3),f=K(p,2.1,o+.6); float ri=smoothstep(.45,.75,g.a)+.6*smoothstep(.5,.8,m.a); alb=mix(a,b,smoothstep(.35,.7,g.r)*.7)*(.72+.3*m.r+.15*f.g); alb=mix(alb,vec3(.3,.15,.09),clamp(ri*.6,0.,.72)); hh=(m.b-.5)*.35-ri*.12+f.r*.1; gla=.45*(1.-min(ri,1.)); luf=vec3(.3,.45,.6)*.25; }
    else if(ty<5.5){ // Lava: schwarze Kruste, Glut in den Spalten
      vec4 g=K(p,.26,o),m=K(p,.8,o+.3),f=K(p,2.2,o+.5); float ri=smoothstep(.5,.74,g.a)*(.4+.9*m.r)+.5*smoothstep(.62,.85,m.a)*smoothstep(.45,.6,g.r); alb=mix(vec3(.05,.045,.045),b*.35,m.r*.7)*(.6+.8*f.r); hh=m.r*.7+f.r*.3-ri*.35; float pu=.8+.2*sin(T*.9+g.r*20.);
      emi=(vec3(1.9,.34,.04)*ri+vec3(1.4,1.,.3)*pow(ri,4.))*pu*1.15*mix(vec3(1.),a*1.4,.4); luf=vec3(.6,.2,.08)*.35; }
    else if(ty<6.5){ // Gasriese: verwirbelte Bänder, Ovale, dunstiger Rand
      float la=p.y,an=0.; vec4 w=K(p,.3,o+T*.0016); vec4 f=K(normalize(p*vec3(1.,3.2,1.)),.62,o+T*.0025); float sc=.35+.65*smoothstep(.0,.5,abs(fract(la*3.2+s)-.5)); la+=(w.r-.5)*.085*sc+(f.g-.5)*.06*sc;
      vec3 od=normalize(vec3(.55*sin(s*40.),-.36,.75)); vec3 dv=p-od; float ov=length(dv*vec3(1.,2.1,1.))/.24; float inn=smoothstep(1.,.75,ov)*step(0.,dot(p,od)); la+=inn*.05*sin(ov*9.-T*.12);
      float B=texture2D(uN,vec2(.13+s*.7,la*.47+s),1.).r,B2=texture2D(uN,vec2(.63+s*.3,la*1.5+s*2.),.5).g; alb=mix(b,a,smoothstep(.3,.68,B)); alb=mix(alb,mix(a,vec3(.85,.8,.72),.6),smoothstep(.55,.78,B2)*.75); alb=mix(alb,b*vec3(.75,.5,.38),smoothstep(.5,.25,B2)*.5*smoothstep(.35,.6,f.r)); alb*=.72+.5*f.r;
      alb=mix(alb,b*vec3(1.15,.6,.42),inn*.75*(.7+.5*f.g)); alb=mix(alb,alb*vec3(.55,.62,.75),smoothstep(.62,.98,abs(p.y))); luf=mix(a,vec3(.7,.75,.9),.4)*.4; }
    else if(ty<7.5){ // Stern: brodelnde Körnung, Fackeln, Flecken mit Hof
      vec4 g=K(p,.24,o+T*.0012),m=K(p,.95,o-T*.0035),f=K(p,2.6,o+T*.007); float kf=m.r*.45+f.g*.55; float ak=smoothstep(.45,.75,g.a*.6+g.r*.55); vec4 h=K(p,5.2,o-T*.009); float rot_=smoothstep(.1,.5,a.r-a.b); float fl=smoothstep(.76,.84,g.g*.8+m.r*.2)*smoothstep(.7,.3,abs(p.y))*rot_;
      emi=mix(b,a,.28+.72*smoothstep(.2,.8,kf*.6+h.g*.4))*(.86+.28*(h.r*.6+kf*.4)); emi+=a*vec3(1.,.9,.75)*(pow(m.a,3.)*ak*.5+pow(f.a,4.)*.22); emi*=1.-.7*fl; alb=vec3(0.);
#ifdef KERN
      // Der eigene Stern aus der Nähe: Ströme aus Plasma, helle Fäden, dunklere Täler
      vec3 q=normalize(p+(vec3(g.r,g.g,g.b)-.5)*.55); vec4 u=K(q,.62,o+T*.004),w=K(q,1.7,o-T*.007); float t=clamp((u.r*.5+w.g*.3+h.r*.2-.3)*2.3,0.,1.); float fa=q2(clamp(1.-abs(u.b-.5)*7.,0.,1.))*(.35+.9*w.a);
      emi=mix(b*vec3(.42,.2,.1),b*.95,smoothstep(.05,.45,t)); emi=mix(emi,a*1.15,smoothstep(.4,.95,t)); emi+=a*vec3(1.1,1.,.8)*(fa*.55+pow(m.a,3.)*ak*.7); emi*=1.-.75*fl;
#endif
      }
    else if(ty<8.5){ // Brauner Zwerg: glimmt nur noch, dunkle Wolkenbänder
      vec4 w=K(p,.3,o+T*.002),f=K(normalize(p*vec3(1.,2.6,1.)),.7,o+T*.003); float la=p.y+(w.r-.5)*.16; float B=texture2D(uN,vec2(.3+s,la*.6+s),1.).r; float k=smoothstep(.36,.68,B*.7+f.r*.3); alb=b*.25; emi=mix(b*.16,a*.75,k)*(.55+.7*f.g); luf=b*.3; }
    else { // Dunstwelt: dichte, glatte Wolkendecke mit großen Schwüngen
      vec3 q=p; float wi=K(p,.14,o).r-.5; q.y+=wi*.5; vec4 g=K(normalize(q*vec3(1.,1.8,1.)),.3,o+T*.002); alb=mix(b,a,smoothstep(.28,.72,g.r))*(.8+.25*g.g); luf=a*.5; } }`;
/** Kamera und Sonne sind für alles gleich: links oben vorn */
export const SONNE = 'normalize(vec3(-.62,.62,.42))';
