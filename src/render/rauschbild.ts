import * as THREE from 'three';

/**
 * Ein nahtloses Bild voller Strukturen, das die Grafikkarte beim Start einmal selbst malt (keine Ladezeit).
 * R = weiche Wolken, G = feinere Wolken mit anderem Muster, B = Krater als Höhe (.5 = eben), A = Fäden (hell = Faden).
 * Ein Zugriff ersetzt vier bis acht gerechnete Rauschlagen, das macht fotografische Feinheit auf dem Handy erst bezahlbar.
 */
export const RAUSCH = { value: null as unknown as THREE.Texture };
const leer = new THREE.DataTexture(new Uint8Array([128, 128, 128, 64]), 1, 1); leer.needsUpdate = true; RAUSCH.value = leer;
const FRAG = /* glsl */ `precision highp float; varying vec2 u;
  float h(vec2 p,float s){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)+s*.137); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float n(vec2 p,float P,float s){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h(mod(i,P),s),h(mod(i+vec2(1,0),P),s),f.x),mix(h(mod(i+vec2(0,1),P),s),h(mod(i+1.,P),s),f.x),f.y); }
  float fb(vec2 p,float P,float s){ float a=.5,o=0.,w=0.; for(int i=0;i<7;i++){ o+=a*n(p*P,P,s+float(i)); w+=a; a*=.54; P*=2.; } return o/w; }
  float ri(vec2 p,float P,float s){ float a=.5,o=0.,w=0.,v=1.; for(int i=0;i<6;i++){ float x=1.-abs(2.*n(p*P,P,s+float(i))-1.); x*=x; o+=a*x*v; w+=a; v=clamp(x*1.6,0.,1.); a*=.55; P*=2.; } return o/w; }
  float kr(vec2 p,float P,float s,float d){ vec2 q=p*P,b=floor(q),f=fract(q); float o=0.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ vec2 g=vec2(x,y),c=mod(b+g,P); if(h(c,s+3.)>d) continue; float r=.12+.34*pow(h(c,s+5.),2.2); float l=length(g+.5+.5*(vec2(h(c,s),h(c,s+1.))-.5)-f)/r; if(l>1.8) continue; o+=r*(l<1.?-1.05*(1.-pow(l,2.6))+.5*pow(l,6.):.5*exp(-(l-1.)*5.)*(1.-smoothstep(1.3,1.8,l))); if(r>.3) o+=r*.5*exp(-l*l*60.); } return o; }
  void main(){ float c=0.,a=1.,P=3.; for(int i=0;i<5;i++){ c+=kr(u,P,float(i)*11.+2.,.62)*a; P*=2.; a*=.62; }
    gl_FragColor=vec4(smoothstep(.12,.88,fb(u,4.,1.)),smoothstep(.12,.88,fb(u,6.,40.)),clamp(.5+c*.9,0.,1.),ri(u,4.,70.)); }`;
export function maleRausch(r: THREE.WebGLRenderer): void {
  const t = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: FRAG });
  const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); const alt = r.getRenderTarget(); r.setRenderTarget(t); r.render(s, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); r.setRenderTarget(alt);
  m.dispose(); q.geometry.dispose(); RAUSCH.value = t.texture;
}
/** GLSL: tN(uv) = das Bild; kug(p, k) = ohne Naht rund um einen Körper gelegt */
export const TNOISE = /* glsl */ `uniform sampler2D uN;
  vec4 tN(vec2 p){ return texture2D(uN,p); }
  vec4 kug(vec3 p,float k){ vec3 w=pow(abs(normalize(p)),vec3(6.)); w/=w.x+w.y+w.z; return texture2D(uN,p.zy*k+.13)*w.x+texture2D(uN,p.xz*k+.41)*w.y+texture2D(uN,p.xy*k+.77)*w.z; }`;
