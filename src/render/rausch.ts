import * as THREE from 'three';
import { NOISE } from './glsl';
import { U } from './mat';

/**
 * Sog-Scheibe im Rausch: Material stürzt in Spiralen auf den Kern zu, innen schneller und heißer.
 * Deckender Staub mit glühendem Innenrand; Stoff und Farben gibt die Stufe vor, bei Sternen und Nebeln ist es leuchtendes Gas. Ein Zeichenaufruf, nur im Rausch sichtbar.
 */
export class Sogscheibe extends THREE.Mesh {
  readonly u = { k: { value: 0 }, kern: { value: 0.3 }, ph: { value: 0 }, staub: { value: new THREE.Color() }, glut: { value: new THREE.Color() }, hell: { value: new THREE.Color() }, gas: { value: 0 } };
  constructor() {
    super(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 v; uniform float k,kern,ph,gas; uniform vec3 staub,glut,hell; ${NOISE}
        void main(){ float d=length(v); if(d>1.||d<kern*.55) discard; float l=log(d),a=atan(v.y,v.x)+l*2.3+ph*.55;
          // Muster läuft nach innen (l+ph) und dreht mit; in zwei Feinheiten, die innere schneller
          vec2 r1=vec2(cos(a),sin(a)); float b=a+ph*.5; vec2 r2=vec2(cos(b),sin(b));
          float w=n3(vec3(r1*2.3,l*5.+ph*1.9)),x=n3(vec3(r2*6.5,l*11.+ph*3.6)),y=n3(vec3(r2*15.,l*19.+ph*5.));
          float dichte=smoothstep(.34,.78,w*.62+x*.28+y*.16); float rand=smoothstep(1.,.42,d)*smoothstep(kern*.55,kern*1.05,d);
          float nah=exp(-max(d-kern,0.)*4.6),licht=.5+.5*dot(v/d,vec2(-.7,.7));
          float al=dichte*rand*k; vec3 st=staub*(.22+.95*mix(licht,.6,gas))*(.45+.9*x)+glut*gas*x*x*(.10+.5*nah); float he=nah*(.35+1.1*x*w);
          vec3 he3=glut*glut*1.7*he*he*2.4+hell*hell*pow(he,5.)*1.5;
          gl_FragColor=vec4(st*al*.8+he3*al,al*mix(.8,.55,gas)); }`,
    }));
    (this.material as THREE.ShaderMaterial).uniforms = { ...U, ...this.u }; this.frustumCulled = false; this.renderOrder = -9; this.visible = false;
  }
}

/**
 * Explosion am Ende: eine aufreißende Wolke mit ausgefranster Front. Sie kühlt von Weißglut über die Glutfarbe
 * der Stufe zu Staub oder Gas ab. Zwei Sekunden, ein Zeichenaufruf.
 */
export class Druckwelle extends THREE.Mesh {
  static readonly DAUER = 1.9;
  readonly u = { a: { value: 1 }, s: { value: 0 }, blitz: { value: 1 }, staub: { value: new THREE.Color() }, glut: { value: new THREE.Color() }, hell: { value: new THREE.Color() }, gas: { value: 0 } };
  constructor() {
    super(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 v; uniform float a,s,blitz,gas; uniform vec3 staub,glut,hell; ${NOISE}
        void main(){ float d=length(v); if(d>1.) discard; vec2 r=v/max(d,1e-3); float e=1.-pow(1.-a,2.6);
          // Die Front ist in jede Richtung verschieden weit: Strahlen und Beulen, keine Kreislinie
          float st=n3(vec3(r*2.1,s)),fe=n3(vec3(r*6.5,s+3.)),ha=n3(vec3(r*17.,s+7.+d*1.5)); float R=(.16+.8*e)*(.62+.34*st+.2*fe);
          float q=d/R; if(q>1.25) discard; float w=n3(vec3(v*4.2/(.35+e),s+a*1.5)),x=n3(vec3(v*10./(.35+e),s-a*2.)); float wo=w*.6+x*.4;
          float schale=smoothstep(1.12,.72,q+(wo-.5)*.55)*mix(1.,smoothstep(.12,.8,q),smoothstep(.05,.45,a));
          float strahl=mix(1.,.45+1.1*ha,smoothstep(.3,.9,q)); float al=clamp(schale*strahl*(.35+1.1*wo),0.,1.)*pow(1.-a,1.25);
          float t=clamp((1.45-1.9*a)*(.45+.95*wo)*mix(1.15,.55,q),0.,1.3)*mix(.55,1.,blitz);
          vec3 heiss=(glut*glut*1.6*t*t*.95+hell*pow(t,6.)*.5)*mix(1.,.55,gas); vec3 rauch=mix(staub*.36,staub*1.25,wo*(.55+.45*dot(r,vec2(-.7,.7))))+glut*gas*wo*wo*.45*(1.-a);
          gl_FragColor=vec4(rauch*al*.85+heiss*al,al*mix(.78,.6,gas)); }`,
    }));
    (this.material as THREE.ShaderMaterial).uniforms = this.u; this.frustumCulled = false; this.renderOrder = 5; this.visible = false;
  }
  zuende(x: number, y: number, r: number, hell: boolean): void { this.position.set(x, y, 0.5); this.scale.setScalar(r); this.u.a.value = 0; this.u.blitz.value = hell ? 1 : 0; this.u.s.value = Math.random() * 50; this.visible = true; }
  schritt(dt: number): void { if (this.u.a.value >= 1) return; this.u.a.value = Math.min(1, this.u.a.value + dt / Druckwelle.DAUER); this.visible = this.u.a.value < 1; }
}
