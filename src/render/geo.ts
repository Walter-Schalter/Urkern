import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type G = THREE.BufferGeometry;
const V = THREE.Vector3;
/** nur position+normal, ohne Index: alles zusammenführbar */
export function clean(g: G): G {
  const n = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k);
  return n;
}
const merge = (gs: G[]): G => mergeGeometries(gs.map(clean))!;

export function ico(detail: number, r = 1): G { return new THREE.IcosahedronGeometry(r, detail); }

/** Kugel mit Verschiebung, weiche Normalen */
export function lump(detail: number, f: (v: THREE.Vector3) => number, flat = false): G {
  const g = ico(detail);
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new V();
  const qa = new V(), qb = new V(), q = new V(), bump = (n: THREE.Vector3, o: THREE.Vector3): THREE.Vector3 => o.copy(n).multiplyScalar(f(n));
  const nor = g.attributes.normal as THREE.BufferAttribute;
  const a = new V(), b = new V(), t1 = new V(), t2 = new V();
  // Jede Ecke gehört zu etwa sechs Dreiecken: nur einmal rechnen, sonst stockt das Bild beim Vorbereiten der nächsten Stufe
  const da = new Map<number, number>();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const key = (Math.round(v.x * 8191) + 8192) * 268435456 + (Math.round(v.y * 8191) + 8192) * 16384 + Math.round(v.z * 8191) + 8192, j = da.get(key);
    if (j !== undefined) { p.setXYZ(i, p.getX(j), p.getY(j), p.getZ(j)); nor.setXYZ(i, nor.getX(j), nor.getY(j), nor.getZ(j)); continue; }
    da.set(key, i);
    bump(v, q);
    p.setXYZ(i, q.x, q.y, q.z);
    if (!flat) {
      t1.set(Math.abs(v.x) < 0.7 ? 1 : 0, Math.abs(v.x) < 0.7 ? 0 : 1, 0).cross(v).normalize(); t2.copy(v).cross(t1);
      a.copy(v).addScaledVector(t1, 0.03).normalize(); b.copy(v).addScaledVector(t2, 0.03).normalize();
      bump(a, qa).sub(q); bump(b, qb).sub(q);
      const n = qa.cross(qb).normalize(); if (n.dot(v) < 0) n.negate();
      nor.setXYZ(i, n.x, n.y, n.z);
    }
  }
  if (flat) { const h = clean(g); h.computeVertexNormals(); return h; }
  return g;
}
export function vnoise(seed: number): (x: number, y: number, z: number) => number {
  const h = (x: number, y: number, z: number): number => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ seed; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const s = (t: number): number => t * t * (3 - 2 * t);
  return (x, y, z) => {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = s(x - i), v = s(y - j), w = s(z - k);
    const L = (a: number, b: number, t: number): number => a + (b - a) * t;
    return L(L(L(h(i, j, k), h(i + 1, j, k), u), L(h(i, j + 1, k), h(i + 1, j + 1, k), u), v), L(L(h(i, j, k + 1), h(i + 1, j, k + 1), u), L(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v), w) * 2 - 1;
  };
}
export function gem(n: number, h: number, r: number): G {
  const g = new THREE.CylinderGeometry(r * 0.72, r, h, n, 1);
  const tip = new THREE.ConeGeometry(r * 0.72, h * 0.42, n, 1).translate(0, h * 0.71, 0);
  const m = merge([g, tip]); m.computeVertexNormals(); return m;
}
