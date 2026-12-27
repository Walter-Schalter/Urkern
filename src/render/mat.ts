import * as THREE from 'three';

/** Gemeinsame Werte aller Materialien */
export const U = {
  uT: { value: 0 },
  uCore: { value: new THREE.Vector3() },
  uCoreCol: { value: new THREE.Color('#ffffff') },
  uCorePow: { value: 1 },
  uRim: { value: new THREE.Color('#ffffff') },
  uDeep: { value: new THREE.Color('#000000') },
  /** Dunst der Ferne */
  uFog: { value: new THREE.Color('#000000') },
  /** Einschläge auf dem Kern: Richtung und Startzeit; uHitC = Farbe, w = Wucht */
  uHit: { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, 0, 1, -99)) },
  uHitC: { value: Array.from({ length: 5 }, () => new THREE.Vector4(1, 1, 1, 0)) },
};
export const col = (c: string): THREE.Color => new THREE.Color(c);

export const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const;

/** Leuchtflecken, instanziert: iC Farbe+Stärke; immer zur Kamera */
export class Glows extends THREE.InstancedMesh {
  c: THREE.InstancedBufferAttribute; n = 0;
  constructor(readonly cap: number) {
    super(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      ...additive,
      vertexShader: `attribute vec4 iC; varying vec2 vU; varying vec4 vC; void main(){ vU=position.xy; vC=iC; gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 vU; varying vec4 vC; void main(){ float d=length(vU); float g=exp(-d*d*4.2)*(1.-smoothstep(.55,1.,d)); gl_FragColor=vec4(vC.rgb*g*vC.a,1.); }`,
    }), cap);
    this.c = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    this.geometry.setAttribute('iC', this.c); this.frustumCulled = false; this.count = 0;
  }
  begin(): void { this.n = 0; }
  put(x: number, y: number, z: number, r: number, c: THREE.Color, s: number): void {
    if (this.n >= this.cap) return;
    const m = this.instanceMatrix.array as Float32Array, o = this.n * 16;
    m.fill(0, o, o + 16); m[o] = r; m[o + 5] = r; m[o + 10] = 1; m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1;
    this.c.setXYZW(this.n++, c.r, c.g, c.b, s);
  }
  end(): void { this.count = this.n; this.instanceMatrix.needsUpdate = true; this.c.needsUpdate = true; }
}
