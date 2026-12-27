import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Rng, hash } from '../core/rng';
import type { Geo } from '../core/data/stages';

type G = THREE.BufferGeometry;
const V = THREE.Vector3;
/** nur position+normal, ohne Index: alles zusammenführbar */
export function clean(g: G): G {
  const n = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k);
  return n;
}
export const merge = (gs: G[]): G => mergeGeometries(gs.map(clean))!;
export const at = (g: G, x: number, y: number, z: number, s = 1): G => g.scale(s, s, s).translate(x, y, z);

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
export const bond = (a: THREE.Vector3, b: THREE.Vector3, r: number): G => {
  const d = b.clone().sub(a);
  const g = new THREE.CylinderGeometry(r, r, d.length(), 7, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.clone().normalize()));
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
};
export function gem(n: number, h: number, r: number): G {
  const g = new THREE.CylinderGeometry(r * 0.72, r, h, n, 1);
  const tip = new THREE.ConeGeometry(r * 0.72, h * 0.42, n, 1).translate(0, h * 0.71, 0);
  const m = merge([g, tip]); m.computeVertexNormals(); return m;
}

/** Krater als Höhe: Mulde, erhöhter Rand */
export function craters(seed: number, n: number, max: number): (v: THREE.Vector3) => number {
  const g = new Rng(seed); const c = Array.from({ length: n }, (_, i) => ({ d: new V(g.range(-1, 1), g.range(-1, 1), g.range(-1, 1)).normalize(), a: max * (i < 3 ? 1 - i * 0.18 : 0.25 + 0.35 * g.next()) })).map((k) => ({ ...k, c: Math.cos(Math.min(3.14, 1.6 * k.a)) }));
  return (v) => { let h = 0; for (const k of c) { const w = v.dot(k.d); if (w < k.c) continue; const x = Math.acos(Math.min(1, w)) / k.a; if (x < 1.6) h += k.a * (x < 1 ? -0.2 * (1 - x * x) : 0) + k.a * 0.11 * Math.exp(-(((x - 1) * 5) ** 2)); } return h; };
}

const rohr = (p: THREE.Vector3[], r: number, n: number): G => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), n, r, 6);
/** Bruchebene der aufgebrochenen Knollen, siehe Muster „geode“ */
const SCHNITT = new V(0.35, 0.25, 0.9).normalize();
const cache = new Map<string, G>();
/** Formen der Dinge im Feld, Radius etwa 1. klein = wenige Dreiecke für alles, was nur ein paar Bildpunkte groß ist */
export function itemGeo(name: Geo, klein = false): G {
  const key = name + (klein ? '-' : ''), c = cache.get(key); if (c) return c; const fein = (n: number): number => (klein ? Math.max(3, Math.round(n * 0.36)) : n);
  const rg = new Rng(hash('geo' + name)); const nz = vnoise(rg.s);
  let g: G;
  switch (name) {
    case 'ball': g = ico(3); break;
    case 'blob': g = lump(4, (v) => 0.88 + 0.2 * nz(v.x * 1.8, v.y * 1.8, v.z * 1.8)); break;
    case 'pebble': g = lump(4, (v) => 0.95 + 0.12 * nz(v.x * 1.4, v.y * 1.4, v.z * 1.4)).scale(1.08, 0.78, 0.85); break;
    case 'rock': g = lump(3, (v) => 0.86 + 0.2 * nz(v.x * 1.5, v.y * 1.5, v.z * 1.5) + 0.1 * nz(v.x * 4, v.y * 4, v.z * 4), true); break;
    case 'metal': g = lump(1, (v) => 0.92 + 0.14 * nz(v.x * 2, v.y * 2, v.z * 2), true); break;
    case 'moon': g = lump(4, (v) => 0.97 + 0.05 * nz(v.x * 3, v.y * 3, v.z * 3)); break;
    case 'planet': g = ico(4); break;
    case 'bubble': g = merge([ico(3), ...Array.from({ length: 6 }, (_, i) => at(ico(1), Math.cos(i * 1.05) * 1.18, Math.sin(i * 1.05) * 1.18, 0, 0.13))]); break;
    case 'shard': { g = merge([gem(4, 1.1, 0.42).rotateZ(0.2), gem(4, 0.7, 0.3).rotateZ(-0.9).translate(0.3, -0.25, 0.1)]); break; }
    case 'crystal': {
      const parts: G[] = [];
      for (let i = 0; i < 6; i++) { const q = gem(6, 0.55 + 0.3 * rg.next(), 0.2 + 0.08 * rg.next()).translate(0, 0.35, 0); q.rotateZ(rg.range(-1.4, 1.4) + (i % 2) * 3.1); q.rotateX(rg.range(-1.2, 1.2)); parts.push(q); }
      g = merge(parts); break;
    }
    case 'ring': g = new THREE.TorusGeometry(0.72, 0.26, 10, 28); break;
    case 'atom': {
      const parts: G[] = [at(ico(2), 0, 0, 0, 0.42)];
      for (let i = 0; i < 3; i++) parts.push(new THREE.TorusGeometry(0.95, 0.06, 6, 44).rotateX(1.15).rotateZ(i * 1.047));
      parts.push(at(ico(1), 0.95, 0, 0.1, 0.12), at(ico(1), -0.5, 0.75, 0.2, 0.12)); g = merge(parts); break;
    }
    case 'molekel': {
      const p = [new V(-0.55, -0.15, 0), new V(0.12, 0.3, 0.1), new V(0.68, -0.2, -0.05)];
      g = merge([at(ico(2), p[0]!.x, p[0]!.y, p[0]!.z, 0.42), at(ico(2), p[1]!.x, p[1]!.y, p[1]!.z, 0.5), at(ico(2), p[2]!.x, p[2]!.y, p[2]!.z, 0.34), bond(p[0]!, p[1]!, 0.13), bond(p[1]!, p[2]!, 0.13)]); break;
    }
    case 'flake': {
      const parts: G[] = [at(ico(1), 0, 0, 0, 0.25)];
      for (let i = 0; i < 6; i++) { const a = i * 1.047; parts.push(new THREE.CapsuleGeometry(0.09, 0.72, 3, 6).translate(0, 0.5, 0).rotateZ(a)); parts.push(new THREE.CapsuleGeometry(0.06, 0.26, 3, 5).rotateZ(0.9).translate(-0.12, 0.62, 0).rotateZ(a), new THREE.CapsuleGeometry(0.06, 0.26, 3, 5).rotateZ(-0.9).translate(0.12, 0.62, 0).rotateZ(a)); }
      g = merge(parts); break;
    }
    case 'ringed': g = merge([at(ico(3), 0, 0, 0, 0.7), new THREE.TorusGeometry(1.08, 0.13, 6, 44).scale(1, 1, 0.16).rotateX(1.2).rotateY(0.25), new THREE.TorusGeometry(0.88, 0.04, 5, 40).scale(1, 1, 0.3).rotateX(1.2).rotateY(0.25)]); break;
    case 'star': g = ico(klein ? 3 : 7); break;
    case 'krater': { const c = craters(rg.s, 11, 0.62); g = lump(fein(11), (v) => 0.97 + 0.05 * nz(v.x * 2, v.y * 2, v.z * 2) + c(v)); break; }
    case 'huelle': g = ico(fein(9)); break;
    case 'eis': {
      const parts: G[] = [lump(1, (v) => 0.72 + 0.16 * nz(v.x * 2, v.y * 2, v.z * 2), true).scale(0.72, 1.3, 0.62).rotateZ(0.35)];
      for (let i = 0; i < 4; i++) parts.push(gem(5, 0.62 + 0.25 * rg.next(), 0.2).translate(0, 0.42, 0).rotateZ(1.1 + i * 1.45).rotateX(rg.range(-0.6, 0.6)));
      g = merge(parts); break;
    }
    case 'tropfen': g = merge([lump(fein(6), (v) => 0.84 + 0.1 * nz(v.x * 1.3, v.y * 1.3, v.z * 1.3)), at(ico(3), 1.02, 0.42, 0.1, 0.17), at(ico(3), 0.86, 0.72, -0.1, 0.09), at(ico(3), -0.95, -0.5, 0.2, 0.12)]); break;
    case 'erz': {
      const parts: G[] = [lump(2, (v) => 0.78 + 0.26 * nz(v.x * 1.7, v.y * 1.7, v.z * 1.7), true).scale(1.15, 0.8, 0.9)];
      for (let i = 0; i < 5; i++) { const q = new THREE.BoxGeometry(0.34, 0.34, 0.34).rotateX(rg.range(0, 3)).rotateY(rg.range(0, 3)); const a = i * 1.257; parts.push(q.translate(Math.cos(a) * 0.72, Math.sin(a) * 0.5, rg.range(-0.35, 0.45))); }
      g = merge(parts); break;
    }
    case 'insel': {
      // flache, hügelige Oberseite, darunter ein zerklüfteter Zapfen
      const f = (v: THREE.Vector3): number => { const top = 0.2 + 0.09 * nz(v.x * 3, 1, v.z * 3); if (v.y > 0.02) return Math.min(1, top / Math.max(0.02, v.y)) * (0.98 + 0.05 * nz(v.x * 5, 2, v.z * 5)); const k = -v.y; return (1 - 0.32 * k * (1 - k) * 2) * (0.92 + 0.2 * nz(v.x * 4, v.y * 2, v.z * 4)) * (1 + 0.12 * k); };
      const parts: G[] = [lump(fein(9), f)];
      for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.16 + 0.5 * Math.sqrt(i / 9), s = 0.7 + 0.6 * rg.next(); parts.push(new THREE.ConeGeometry(0.115 * s, 0.34 * s, 6).translate(Math.cos(a) * r, 0.24 + 0.17 * s, Math.sin(a) * r), new THREE.ConeGeometry(0.085 * s, 0.26 * s, 6).translate(Math.cos(a) * r, 0.24 + 0.32 * s, Math.sin(a) * r)); }
      for (let i = 0; i < 3; i++) parts.push(at(lump(1, (v) => 0.8 + 0.3 * nz(v.x * 2 + i, v.y * 2, v.z * 2), true), Math.cos(i * 2.2) * 0.85, -0.5 - 0.2 * i, Math.sin(i * 2.2) * 0.7, 0.11));
      g = merge(parts).rotateX(0.5); break;
    }
    case 'schale': {
      // halber Mond: Der ebene Bruch legt die Schichten bis zum glühenden Kern frei
      const cut = new V(0.35, 0.25, 0.9).normalize(), c = craters(rg.s, 7, 0.5);
      const parts: G[] = [lump(fein(13), (v) => { const q = v.dot(cut), e = 0.2 + 0.05 * nz(v.x * 6, v.y * 6, v.z * 6); const r = 1 + c(v) * 0.7; return q > 0.05 ? Math.min(r, e / q) : r; })];
      for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.2, r = 0.55 + 0.5 * rg.next(); parts.push(at(lump(1, (v) => 0.75 + 0.4 * nz(v.x * 2 + i * 3, v.y * 2, v.z * 2), true), Math.cos(a) * r + cut.x * 0.7, Math.sin(a) * r + cut.y * 0.7, 0.75 + 0.2 * rg.next(), 0.07 + 0.09 * rg.next())); }
      g = merge(parts); break;
    }
    case 'welle': g = rohr(Array.from({ length: 26 }, (_, i) => { const x = i / 12.5 - 1, e = 0.42 * Math.cos(x * 1.5); return new V(x * 1.05, Math.sin(x * 9) * e, Math.cos(x * 9) * e); }), 0.11, klein ? 34 : 70); break;
    case 'knoten': g = new THREE.TorusKnotGeometry(0.62, 0.2, klein ? 40 : 90, klein ? 5 : 9, 2, 3); break;
    case 'helix': {
      const f = (o: number): THREE.Vector3[] => Array.from({ length: 16 }, (_, i) => { const x = i / 7.5 - 1, a = x * 4.2 + o; return new V(Math.cos(a) * 0.42, x * 1.1, Math.sin(a) * 0.42); });
      const A = f(0), B = f(2.6), parts: G[] = [rohr(A, 0.12, klein ? 22 : 44), rohr(B, 0.12, klein ? 22 : 44)];
      for (let i = 1; i < 15; i += 2) parts.push(bond(A[i]!, B[i]!, 0.055), at(ico(1), A[i]!.x, A[i]!.y, A[i]!.z, 0.19), at(ico(1), B[i]!.x, B[i]!.y, B[i]!.z, 0.19));
      g = merge(parts).rotateZ(0.5); break;
    }
    case 'gitter': {
      const parts: G[] = [], P = Array.from({ length: 8 }, (_, i) => new V(i & 1 ? 0.55 : -0.55, i & 2 ? 0.55 : -0.55, i & 4 ? 0.55 : -0.55));
      P.forEach((p, i) => { parts.push(at(ico(klein ? 1 : 2), p.x, p.y, p.z, (i ^ (i >> 1) ^ (i >> 2)) & 1 ? 0.3 : 0.21)); for (const b of [1, 2, 4]) if (!(i & b)) parts.push(bond(p, P[i | b]!, 0.075)); });
      g = merge(parts); break;
    }
    case 'sechseck': {
      const P = Array.from({ length: 6 }, (_, i) => new V(Math.cos(i * 1.047) * 0.68, Math.sin(i * 1.047) * 0.68, 0)), parts: G[] = [];
      P.forEach((p, i) => { const q = p.clone().multiplyScalar(1.52); parts.push(at(ico(klein ? 1 : 2), p.x, p.y, 0, 0.28), bond(p, P[(i + 1) % 6]!, 0.09), at(ico(1), q.x, q.y, 0, 0.15), bond(p, q, 0.05)); });
      g = merge(parts); break;
    }
    case 'faser': g = merge(Array.from({ length: klein ? 3 : 6 }, () => { let v = new V(rg.range(-0.5, 0.5), rg.range(-0.5, 0.5), rg.range(-0.5, 0.5)); return rohr(Array.from({ length: 7 }, () => (v = v.clone().add(new V(rg.range(-0.65, 0.65), rg.range(-0.65, 0.65), rg.range(-0.65, 0.65))).clampLength(0, 1)).clone()), 0.085, klein ? 14 : 30); })); break;
    case 'pollen': { const parts: G[] = [ico(3, 0.72)]; for (let i = 0; i < 26; i++) { const v = new V().setFromSphericalCoords(1, Math.acos(1 - (2 * (i + 0.5)) / 26), i * 2.4); parts.push(new THREE.ConeGeometry(0.12, 0.34, 5).translate(0, 0.84, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), v))); } g = merge(parts); break; }
    case 'ammonit': g = merge(Array.from({ length: 24 }, (_, i) => { const a = i * 0.46, r = 0.075 * Math.exp(a * 0.2), s = r * 0.62; return new THREE.TorusGeometry(s, s * 0.52, 6, 12).rotateX(Math.PI / 2).rotateZ(a).translate(Math.cos(a) * r, Math.sin(a) * r, 0).scale(1.25, 1.25, 1.35); })); break;
    case 'turm': g = merge([0.72, 0.52, 0.34, 0.2].map((r, i) => lump(fein(5), (v) => r * (0.95 + 0.1 * nz(v.x * 1.5 + i * 4, v.y, v.z * 1.5))).scale(1, 0.56, 0.9).rotateZ((i % 2 ? 1 : -1) * 0.09).translate((i % 2) * 0.09, [-0.55, 0.08, 0.53, 0.8][i]!, 0))); break;
    case 'geode': {
      // aufgebrochene Knolle, innen voller Kristalle
      const cut = SCHNITT, parts: G[] = [lump(fein(8), (v) => { const q = v.dot(cut), r = 0.92 + 0.1 * nz(v.x * 2, v.y * 2, v.z * 2); return q > 0.02 ? Math.min(r, (0.1 + 0.05 * nz(v.x * 5, v.y * 5, v.z * 5)) / q) : r; })], q0 = new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), cut);
      for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 0.64 * Math.sqrt(i / 15), h = 0.5 - 0.3 * r + 0.16 * rg.next(); parts.push(gem(5, h, 0.13 + 0.04 * rg.next()).translate(0, h * 0.4, 0).rotateZ(-Math.cos(a) * r * 0.5).rotateX(Math.sin(a) * r * 0.5).translate(Math.cos(a) * r, 0, Math.sin(a) * r).applyQuaternion(q0)); }
      g = merge(parts); break;
    }
    case 'doppel': { const c = craters(rg.s, 8, 0.5), f = (s: number) => (v: THREE.Vector3): number => s * (0.95 + 0.12 * nz(v.x * 2 + s * 9, v.y * 2, v.z * 2) + c(v)); g = merge([lump(fein(8), f(0.66)).translate(-0.42, -0.08, 0), lump(fein(7), f(0.48)).translate(0.56, 0.2, 0.05), at(lump(1, () => 1, true), 0.1, 0.5, 0.3, 0.08), at(lump(1, () => 1, true), 0.2, -0.5, 0.2, 0.1)]); break; }
    case 'scheibe': { const a = new THREE.RingGeometry(0.02, 1.15, klein ? 20 : 40, 1); g = merge([a, a.clone().rotateY(Math.PI)]); break; }
    case 'puls': g = merge([at(ico(klein ? 2 : 3), 0, 0, 0, 0.42), new THREE.ConeGeometry(0.2, 1.25, 12, 1, true).rotateX(Math.PI).translate(0, 0.82, 0), new THREE.ConeGeometry(0.2, 1.25, 12, 1, true).translate(0, -0.82, 0), new THREE.TorusGeometry(0.62, 0.035, 5, 32).rotateX(1.57), new THREE.TorusGeometry(0.8, 0.02, 4, 32).rotateX(1.57)]).rotateZ(0.5); break;
    case 'loch': { const a = new THREE.RingGeometry(0.5, 1.25, klein ? 24 : 48, 1); g = merge([ico(klein ? 2 : 4, 0.46), a.rotateX(-1.25), a.clone().rotateX(Math.PI), new THREE.TorusGeometry(0.5, 0.03, 6, 40)]); break; }
    case 'saeule': g = merge(Array.from({ length: 6 }, (_, i) => lump(fein(4), (v) => (0.5 - 0.055 * i) * (0.8 + 0.4 * nz(v.x * 2.4 + i, v.y * 2.4, v.z * 2.4))).scale(0.85, 1.15, 0.8).translate(0.16 * Math.sin(i * 1.9), -0.75 + i * 0.32, 0.1 * Math.cos(i * 2.3)))); break;
    case 'sanduhr': g = merge([1, -1].map((s) => lump(fein(7), (v) => (0.52 + 0.08 * nz(v.x * 4, v.y * 4, v.z * 4)) * (0.55 + 0.45 * Math.min(1, 0.5 + s * v.y * 0.9))).scale(1.05, 1.2, 1.05).translate(0, s * 0.46, 0)).concat([new THREE.TorusGeometry(0.42, 0.1, 7, 26).rotateX(1.57)])).rotateZ(0.45); break;
    case 'tesserakt': {
      const P = Array.from({ length: 16 }, (_, i) => { const s = i & 8 ? 0.68 : 0.34; return new V(i & 1 ? s : -s, i & 2 ? s : -s, i & 4 ? s : -s); }), parts: G[] = [];
      P.forEach((p, i) => { parts.push(at(ico(1), p.x, p.y, p.z, i & 8 ? 0.1 : 0.07)); for (const b of [1, 2, 4, 8]) if (!(i & b)) parts.push(bond(p, P[i | b]!, b === 8 ? 0.025 : 0.045)); });
      g = merge(parts); break;
    }
    case 'system': g = merge([at(ico(2), 0, 0, 0, 0.36), new THREE.TorusGeometry(0.64, 0.022, 4, 40).rotateX(1.0), new THREE.TorusGeometry(0.98, 0.022, 4, 46).rotateX(1.0), at(ico(1), 0.64, 0, 0, 0.12), at(ico(1), -0.7, 0.38, -0.55, 0.17)]); break;
    case 'cluster': g = merge(Array.from({ length: klein ? 22 : 40 }, (_, i) => { const v = new V(rg.range(-1, 1), rg.range(-1, 1), rg.range(-1, 1)).normalize().multiplyScalar(1.05 * Math.pow(rg.next(), 1.1)); return at(ico(i < 6 ? (klein ? 1 : 2) : klein ? 0 : 1), v.x, v.y, v.z, i < 6 ? 0.15 + 0.07 * rg.next() : 0.045 + 0.05 * rg.next()); })); break;
    case 'cloud': g = merge(Array.from({ length: 9 }, (_, i) => at(ico(klein ? 1 : 2), Math.cos(i * 0.9) * 0.55 * (i ? 1 : 0), Math.sin(i * 0.9) * 0.36 * (i ? 1 : 0), rg.range(-0.2, 0.2), 0.32 + 0.2 * rg.next()))); break;
    case 'spiral': {
      const parts: G[] = [at(ico(2), 0, 0, 0, 0.3)];
      for (let a = 0; a < 2; a++) for (let i = 0; i < 13; i++) { const t = i / 13, th = a * Math.PI + t * 4.2, r = 0.28 + t * 0.75; parts.push(at(ico(1), Math.cos(th) * r, Math.sin(th) * r, 0, 0.17 * (1 - t * 0.6))); }
      g = merge(parts).rotateX(-0.6); break;
    }
    case 'web': {
      const pts = Array.from({ length: 8 }, () => new V(rg.range(-1, 1), rg.range(-1, 1), rg.range(-0.5, 0.5)).normalize().multiplyScalar(rg.range(0.5, 1)));
      const parts: G[] = pts.map((p) => at(ico(1), p.x, p.y, p.z, 0.15));
      pts.forEach((p, i) => { parts.push(bond(p, pts[(i + 1) % 8]!, 0.035)); if (i % 2) parts.push(bond(p, new V(), 0.035)); });
      parts.push(at(ico(1), 0, 0, 0, 0.22)); g = merge(parts); break;
    }
  }
  const r = clean(g!); cache.set(key, r); return r;
}
