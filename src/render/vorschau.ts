import * as THREE from 'three';
import { SchildMesh } from './schild';
import { weltView, zeigbar } from './welten';

const N = 132;
/** Kleine Bilder für Album und Sammlung. Jedes wird einmal gezeichnet und dann als Bild behalten. */
export class Vorschau {
  private da = new Map<string, HTMLCanvasElement>(); private q = new Map<string, { id: string; m: number[]; sil: boolean; ziel: HTMLCanvasElement[] }>(); private busy = false;
  private rt = new THREE.WebGLRenderTarget(N, N, { samples: 4 }); private cam = new THREE.PerspectiveCamera(26, 1, 0.1, 40);
  constructor(private r: THREE.WebGLRenderer) { this.cam.position.set(0, 0.5, 8.4); this.cam.lookAt(0, 0, 0); }
  /** malt das Bild in die Fläche, sobald es fertig ist */
  male(c: HTMLCanvasElement, id: string, m: number[] = [], sil = false): void {
    c.width = c.height = N; if (!id.startsWith('nebel') && !zeigbar(id)) return; const k = id + '|' + m.join() + (sil ? '|s' : ''), d = this.da.get(k); if (d) { this.da.delete(k); this.da.set(k, d); c.getContext('2d')!.drawImage(d, 0, 0); return; }
    const q = this.q.get(k); if (q) q.ziel.push(c); else this.q.set(k, { id, m, sil, ziel: [c] });
  }
  private welt(j: { id: string; m: number[]; sil: boolean }): THREE.Object3D & { free(): void } { const w = weltView(j.id, 0.55, true, j.m); w.netz.geometry.computeBoundingSphere(); w.scale.setScalar(Math.min(1.28, 1.72 / w.netz.geometry.boundingSphere!.radius)); w.netz.rotation.y = 0.5; w.rotation.x = 0.1; if (j.sil) w.schatten = true; return w; }
  /** Nebel aus demselben Gas wie im Spiel */
  private gas(id: string): SchildMesh { const n = +id.slice(5), m = new SchildMesh(1, 1); m.put(0, 0, 0, 1.6, `nebel${n}` as 'nebel0', [0.31, 0.62, 0.47][n]!, 0.6 + n * 1.7); m.end(); return m; }
  /** einmal je Bild aufrufen */
  schritt(): void {
    if (this.busy) return; let e: [string, { id: string; m: number[]; sil: boolean; ziel: HTMLCanvasElement[] }] | undefined;
    // was man gerade sieht, kommt zuerst dran
    for (const x of this.q) { e ??= x; if (x[1].ziel.some((c) => { const b = c.getBoundingClientRect(); return b.height > 0 && b.bottom > 0 && b.top < innerHeight; })) { e = x; break; } }
    if (!e) return; const [k, j] = e; this.q.delete(k); const ziel = j.ziel.filter((c) => c.isConnected); if (!ziel.length) return;
    this.busy = true; const s = new THREE.Scene(), gas = j.id.startsWith('nebel'), w = gas ? this.gas(j.id) : this.welt(j); s.add(w);
    void this.r.compileAsync(s, this.cam).catch(() => undefined).then(() => {
      const r = this.r, alt = r.getRenderTarget(), cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), px = new Uint8Array(N * N * 4); r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.clear(); r.render(s, this.cam); r.readRenderTargetPixels(this.rt, 0, 0, N, N, px); r.setRenderTarget(alt); r.setClearColor(cc, ca); w.free();
      const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d')!, im = x.createImageData(N, N);
      for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) { const a = ((N - 1 - y) * N + i) * 4, b = (y * N + i) * 4, al = gas ? Math.max(px[a]!, px[a + 1]!, px[a + 2]!, px[a + 3]!) : px[a + 3]!; if (!al) continue; if (j.sil) { im.data[b] = 118; im.data[b + 1] = 130; im.data[b + 2] = 190; im.data[b + 3] = al * 0.42; continue; } const f = 255 / al; im.data[b] = px[a]! * f; im.data[b + 1] = px[a + 1]! * f; im.data[b + 2] = px[a + 2]! * f; im.data[b + 3] = al; }
      x.putImageData(im, 0, 0); this.da.set(k, c); if (this.da.size > 420) this.da.delete(this.da.keys().next().value!); for (const z of ziel) z.getContext('2d')!.drawImage(c, 0, 0);
    }).catch(() => undefined).finally(() => { this.busy = false; });
  }
}
