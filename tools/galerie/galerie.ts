// Übersichtsbild für Welten, siehe tools/galerie.mjs
import * as THREE from 'three';
import { FAM, weltView } from '../../src/render/welten';
import { U } from '../../src/render/mat';
import { maleRausch } from '../../src/render/rauschbild';
THREE.ColorManagement.enabled = false;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c') as HTMLCanvasElement, antialias: true, preserveDrawingBuffer: true }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.debug.checkShaderErrors = true; maleRausch(r);
/** Kacheln zeichnen: [Welt, Mutationen, Drehung] */
(window as unknown as Record<string, unknown>).zeige = (list: [string, number[], number, boolean?][], cols: number, px: number, fein: number): string[] => {
  const rows = Math.ceil(list.length / cols); r.setSize(cols * px, rows * px, false); r.setScissorTest(true); r.setClearColor('#0a0a1c'); U.uT.value = 3; const info: string[] = [];
  list.forEach(([id, m, a, schatten], i) => {
    const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.1, 60), w = weltView(id, fein, true, m); cam.position.set(0, 0.5, 8.4); cam.lookAt(0, 0, 0); s.add(w); w.px = px * 1.9; w.netz.geometry.computeBoundingSphere(); w.scale.setScalar(Math.min(1.25, 1.6 / w.netz.geometry.boundingSphere!.radius)); w.netz.rotation.y = a; if (schatten) w.schatten = true;
    const x = (i % cols) * px, y = (rows - 1 - Math.floor(i / cols)) * px; r.setViewport(x, y, px, px); r.setScissor(x, y, px, px); r.info.reset(); r.render(s, cam); info.push(`${id} ${Math.round(r.info.render.triangles / 100) / 10}k Dreiecke, ${r.info.render.calls} Aufrufe, Radius ${w.netz.geometry.boundingSphere!.radius.toFixed(2)}`); w.free();
  });
  return info;
};
(window as unknown as Record<string, unknown>).alle = (f: string): string[] => Object.keys(FAM[f]?.welten ?? {}).map((w) => f + '.' + w);
