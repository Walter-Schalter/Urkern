import * as THREE from 'three';
import { NOISE } from './glsl';
import { U } from './mat';

/** Staubwolken: deckend gemischt statt leuchtend, vom Hauptlicht gestreift. Ein Zeichenaufruf, Bewegung rechnet der Shader. */
export class Staub extends THREE.InstancedMesh {
  private i = 0; private von: THREE.InstancedBufferAttribute; private weg: THREE.InstancedBufferAttribute; private c: THREE.InstancedBufferAttribute; private neu = false; private k = new THREE.Color(); private bis = -1;
  constructor(readonly cap = 200) {
    super(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: U,
      vertexShader: `attribute vec4 iV,iW,iC; uniform float uT; varying vec2 v; varying vec4 k; varying float a,z,li; void main(){ v=position.xy; k=iC; a=(uT-iV.z)/iW.w; if(a<0.||a>=1.||iW.w<=0.){ gl_Position=vec4(9.); return; }
        z=fract(iV.z*7.31+iV.x*3.7); float t=(1.-exp(-a*3.2))/3.2*iW.w, w=z*6.28+a*(z-.5)*1.6; vec2 p=mat2(cos(w),sin(w),-sin(w),cos(w))*position.xy*iV.w*(.55+1.9*sqrt(a)); li=dot(p,vec2(-.7,.7))/(iV.w*2.+.01); gl_Position=projectionMatrix*viewMatrix*vec4(iV.xy+iW.xy*t+p,iW.z,1.); }`,
      fragmentShader: `varying vec2 v; varying vec4 k; varying float a,z,li; ${NOISE} void main(){ float d=length(v); float w=f2(v*1.7+z*31.); float al=smoothstep(1.,.15,d+(w-.5)*1.1)*k.a*(1.-a)*(1.-a)*smoothstep(0.,.06,a); if(al<.004) discard; gl_FragColor=vec4(k.rgb*(.35+.8*w+.45*li),al); }`,
    }), cap);
    const mk = (): THREE.InstancedBufferAttribute => new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
    this.von = mk(); this.weg = mk(); this.c = mk(); this.geometry.setAttribute('iV', this.von); this.geometry.setAttribute('iW', this.weg); this.geometry.setAttribute('iC', this.c); this.frustumCulled = false; this.renderOrder = 4; this.visible = false;
  }
  puff(x: number, y: number, vx: number, vy: number, r: number, dauer: number, farbe: string, deck: number): void {
    const i = this.i; this.i = (i + 1) % this.cap; this.von.setXYZW(i, x, y, U.uT.value, r); this.weg.setXYZW(i, vx, vy, 0.4, dauer); this.k.set(farbe); this.c.setXYZW(i, this.k.r, this.k.g, this.k.b, deck); this.neu = true; this.bis = Math.max(this.bis, U.uT.value + dauer);
  }
  flush(): void { this.visible = U.uT.value < this.bis; if (this.neu) { this.neu = false; this.von.needsUpdate = this.weg.needsUpdate = this.c.needsUpdate = true; } }
}
