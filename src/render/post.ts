import * as THREE from 'three';

/**
 * Bloom und Schlussbild. Die Szene landet mit Werten über 1 in einem HalfFloat-Bild,
 * wird stufenweise verkleinert und wieder vergrößert (dual filter) und dazugemischt.
 * Dazu biegt der Kern das Bild in seiner Nähe leicht zu sich hin.
 */
const quadV = `varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const LEVELS = 5;
export class Post {
  private scene = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private main: THREE.WebGLRenderTarget; private mips: THREE.WebGLRenderTarget[] = [];
  private bright: THREE.ShaderMaterial; private down: THREE.ShaderMaterial; private up: THREE.ShaderMaterial; readonly comp: THREE.ShaderMaterial;
  constructor() {
    const mk = (frag: string, u: Record<string, THREE.IUniform>, extra: object = {}): THREE.ShaderMaterial => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: quadV, fragmentShader: frag, uniforms: u, ...extra });
    const tap4 = `vec3 b4(sampler2D t, vec2 u, vec2 o){ return (texture2D(t,u+o).rgb+texture2D(t,u-o).rgb+texture2D(t,u+vec2(o.x,-o.y)).rgb+texture2D(t,u+vec2(-o.x,o.y)).rgb)*.25; }`;
    // Nur Helles leuchtet; weiche Schwelle, dazu ein Deckel gegen flackernde Einzelpunkte
    this.bright = mk(`varying vec2 u; uniform sampler2D t; uniform vec2 px; ${tap4} void main(){ vec3 c=min(b4(t,u,px),vec3(2.4)); float l=max(c.r,max(c.g,c.b)); float k=clamp(l-.72,0.,.5); k=k*k/2.; gl_FragColor=vec4(c*max(k,l-.97)/max(l,1e-4),1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.down = mk(`varying vec2 u; uniform sampler2D t; uniform vec2 px; ${tap4} void main(){ gl_FragColor=vec4(texture2D(t,u).rgb*.5+b4(t,u,px)*.5,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.up = mk(`varying vec2 u; uniform sampler2D t; uniform vec2 px; uniform float k; ${tap4} void main(){ vec3 c=b4(t,u,px)*.66+(texture2D(t,u+vec2(px.x*2.,0.)).rgb+texture2D(t,u-vec2(px.x*2.,0.)).rgb+texture2D(t,u+vec2(0.,px.y*2.)).rgb+texture2D(t,u-vec2(0.,px.y*2.)).rgb)*.085; gl_FragColor=vec4(c*k,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, { transparent: true, blending: THREE.AdditiveBlending });
    this.comp = mk(`varying vec2 u; uniform sampler2D t,b; uniform float k,asp,R,pull,ra; uniform vec2 c;
      void main(){ vec2 d=(u-c)*vec2(asp,1.); float l=length(d); float q=l/R; float w=pull*smoothstep(.9,1.25,q)*exp(-(q-1.)*1.5);
        float s=w*.22; vec2 e=mat2(cos(s),-sin(s),sin(s),cos(s))*d*(1.+w*.13); vec2 v=c+e/vec2(asp,1.);
        vec3 x=texture2D(t,v).rgb+texture2D(b,v).rgb*k;
        // weiche Schulter statt hartem Abschneiden, Farbe bleibt satt
        x=mix(x,.8+.2*(1.-exp(-(x-.8)*3.2)),step(.8,x)); float g=dot(x,vec3(.3,.59,.11)); x=mix(vec3(g),x,1.1); vec2 z=u-.5; x*=1.-dot(z,z)*(.42+.75*ra); gl_FragColor=vec4(x,1.); }`,
      { t: { value: null }, b: { value: null }, k: { value: 0.66 }, asp: { value: 0.5 }, R: { value: 0.1 }, pull: { value: 0 }, ra: { value: 0 }, c: { value: new THREE.Vector2(0.5, 0.5) } });
    this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    for (let i = 0; i < LEVELS; i++) this.mips.push(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }));
    this.scene.add(this.quad); this.quad.frustumCulled = false;
  }
  /** Größe in echten Bildpunkten; first = Teiler der ersten Stufe */
  size(w: number, h: number, samples: number, first: number): void {
    if (this.main.samples !== samples) { this.main.samples = samples; this.main.dispose(); }
    this.main.setSize(w, h); this.mips.forEach((m, i) => { const d = first * 2 ** i; m.setSize(Math.max(2, Math.round(w / d)), Math.max(2, Math.round(h / d))); });
  }
  private pass(r: THREE.WebGLRenderer, m: THREE.ShaderMaterial, src: THREE.WebGLRenderTarget, dst: THREE.WebGLRenderTarget | null): void {
    m.uniforms.t!.value = src.texture; (m.uniforms.px?.value as THREE.Vector2 | undefined)?.set(1 / src.width, 1 / src.height);
    this.quad.material = m; r.setRenderTarget(dst); r.render(this.scene, this.cam);
  }
  render(r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera): void {
    r.setRenderTarget(this.main); r.render(scene, cam);
    const auto = r.autoClear; r.autoClear = false;
    this.pass(r, this.bright, this.main, this.mips[0]!);
    for (let i = 1; i < LEVELS; i++) this.pass(r, this.down, this.mips[i - 1]!, this.mips[i]!);
    for (let i = LEVELS - 1; i > 0; i--) { this.up.uniforms.k!.value = 0.85; this.pass(r, this.up, this.mips[i]!, this.mips[i - 1]!); }
    this.comp.uniforms.b!.value = this.mips[0]!.texture; this.pass(r, this.comp, this.main, null); r.autoClear = auto;
  }
}
