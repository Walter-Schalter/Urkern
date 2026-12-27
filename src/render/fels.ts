import * as THREE from 'three';
import { Rng } from '../core/rng';
import type { Fels } from '../core/data/stages';
import { NOISE } from './glsl';
import { col, U } from './mat';
import { vnoise } from './geo';
import url from './tex/gestein.webp?url';

/**
 * Echtes Gestein. Drei Bausteine:
 * 1. Kacheln aus Leons Vorlage (tools/material/bauen.py), nahtlos und ohne eingebackenes Licht, als ein Texturstapel.
 * 2. Ein Regal erzeugter Bruchformen in einer Datentextur: Jedes Stück eines Zeichenaufrufs kann eine andere Form haben.
 * 3. Ein Shader mit einem harten Hauptlicht, der je Stück zwei Stoffe mischt und auf die Form projiziert.
 */
const STOFF = { chondrit: 0, kruste: 1, basalt: 2, glut: 3, eisen: 4, eis: 5, amethyst: 6, regolith: 7, bruch: 8, granit: 9, staub: 10 } as const;
type Stoff = keyof typeof STOFF;
/** Rauheit, Metall, Relief, Helligkeit */
const EIG: Record<Stoff, [number, number, number, number]> = { chondrit: [0.82, 0, 0.7, 1], kruste: [0.55, 0.08, 1, 1], basalt: [0.88, 0, 1.15, 1.1], glut: [0.86, 0, 1.1, 1.2], eisen: [0.34, 0.9, 0.55, 1.1], eis: [0.16, 0, 0.7, 0.42], amethyst: [0.12, 0, 0.6, 1], regolith: [0.95, 0, 0.5, 0.95], bruch: [0.8, 0, 1, 1], granit: [0.3, 0, 0.35, 1], staub: [0.97, 0, 1.3, 0.9] };
const N = Object.keys(STOFF).length;
const grau = (): THREE.DataArrayTexture => { const t = new THREE.DataArrayTexture(new Uint8Array(4 * N).fill(110), 1, 1, N); t.needsUpdate = true; return t; };
const TEX = { value: grau() };
/** Farbraum je Kachel: Mitte und die zwei wichtigsten Farbrichtungen */
const uFarb = { value: Array.from({ length: N * 3 }, (_, i) => new THREE.Vector3(...(i % 3 ? [0, 0, 0] : [0.45, 0.42, 0.4]))) };
let geladen = false;
/**
 * Ein Zugriff soll Farbe und Relief liefern: Die Farben einer Kachel liegen fast in einer Ebene, also reichen zwei Zahlen dafür.
 * Rot und Grün tragen sie, Blau und Alpha die Steigung der Oberfläche.
 */
async function umrechnen(d: Uint8ClampedArray, s: number): Promise<Uint8Array<ArrayBuffer>> {
  const o = new Uint8Array(d.length), n = s * s, L = new Float32Array(n);
  for (let l = 0; l < N; l++) {
    await new Promise((r) => setTimeout(r, 0)); // je Kachel eine Pause, sonst steht der Start
    const b = l * n * 4, m = [0, 0, 0], C = [0, 0, 0, 0, 0, 0, 0, 0, 0]; let z = 0;
    for (let i = b; i < b + n * 4; i += 68) { m[0]! += d[i]!; m[1]! += d[i + 1]!; m[2]! += d[i + 2]!; z++; } for (let k = 0; k < 3; k++) m[k]! /= z;
    for (let i = b; i < b + n * 4; i += 68) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) C[j * 3 + k]! += (d[i + j]! - m[j]!) * (d[i + k]! - m[k]!) / z;
    const haupt = (weg?: number[]): number[] => { let v = weg ? [0.7, 0.1, -0.7] : [0.6, 0.6, 0.5]; for (let q = 0; q < 24; q++) { let w = [0, 1, 2].map((j) => C[j * 3]! * v[0]! + C[j * 3 + 1]! * v[1]! + C[j * 3 + 2]! * v[2]!); if (weg) { const p = w[0]! * weg[0]! + w[1]! * weg[1]! + w[2]! * weg[2]!; w = w.map((a, k) => a - p * weg[k]!); } const y = Math.hypot(...w) || 1; v = w.map((a) => a / y); } return v; };
    const a = haupt(), e = haupt(a); uFarb.value[l * 3]!.set(m[0]! / 255, m[1]! / 255, m[2]! / 255); uFarb.value[l * 3 + 1]!.set(a[0]!, a[1]!, a[2]!).multiplyScalar(2); uFarb.value[l * 3 + 2]!.set(e[0]!, e[1]!, e[2]!).multiplyScalar(2);
    for (let i = 0; i < n; i++) { const k = b + i * 4, x = d[k]! - m[0]!, y = d[k + 1]! - m[1]!, w = d[k + 2]! - m[2]!; o[k] = Math.max(0, Math.min(255, 127.5 + (x * a[0]! + y * a[1]! + w * a[2]!) / 2)); o[k + 1] = Math.max(0, Math.min(255, 127.5 + (x * e[0]! + y * e[1]! + w * e[2]!) / 2)); L[i] = 0.3 * d[k]! + 0.59 * d[k + 1]! + 0.11 * d[k + 2]!; }
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const u = (x + 1) % s, v = (x + s - 1) % s, h = ((y + 1) % s) * s, t = ((y + s - 1) % s) * s, k = b + (y * s + x) * 4, g = (q: number): number => Math.max(0, Math.min(255, 127.5 + q * 0.45)); o[k + 2] = g(L[y * s + u]! - L[y * s + v]! + (L[h + u]! - L[h + v]! + L[t + u]! - L[t + v]!) / 2); o[k + 3] = g(L[h + x]! - L[t + x]! + (L[h + u]! - L[t + u]! + L[h + v]! - L[t + v]!) / 2); }
  }
  return o;
}
/** Kacheln laden und sofort auf die Grafikkarte legen, damit es später nicht stockt. Fehlen sie, bleibt das Gestein einfarbig. */
export async function ladeGestein(r: THREE.WebGLRenderer): Promise<void> {
  if (geladen) return; geladen = true;
  try {
    const b = await createImageBitmap(await (await fetch(url)).blob()), s = b.width, c = document.createElement('canvas'); c.width = s; c.height = b.height; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(b, 0, 0);
    const t = new THREE.DataArrayTexture(await umrechnen(x.getImageData(0, 0, s, s * N).data, s), s, s, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 1; t.needsUpdate = true;
    r.initTexture(t); TEX.value.dispose(); TEX.value = t; b.close();
  } catch { geladen = false; setTimeout(() => void ladeGestein(r), 20000); }
}

// ---- Formen
type Art = 'bruch' | 'splitter' | 'platte' | 'kruste' | 'eisen' | 'klumpen' | 'blasig' | 'riese' | 'doppel' | 'kristall' | 'kiesel' | 'kugel' | 'flocke' | 'wuerfel' | 'nadel' | 'pollen' | 'krater';
const ARTEN: Art[] = ['bruch', 'splitter', 'platte', 'kruste', 'eisen', 'klumpen', 'blasig', 'riese', 'doppel', 'kristall', 'kiesel', 'kugel', 'flocke', 'wuerfel', 'nadel', 'pollen', 'krater'];
/** Je Art so viele verschiedene Stücke */
const JE = 4, FORMEN = ARTEN.length * JE;
const V = THREE.Vector3;
type R = (x: number, y: number, z: number) => number;
/** Abstand vom Mittelpunkt in Richtung (x,y,z): der Schnitt schräger Ebenen, darauf Dellen, Löcher und Bruchrauheit */
function form(art: Art, seed: number): R {
  const g = new Rng(seed * 7919 + ARTEN.indexOf(art) * 104729 + 13), nz = vnoise(g.s), v = new V();
  const dir = (): THREE.Vector3 => { do v.set(g.range(-1, 1), g.range(-1, 1), g.range(-1, 1)); while (v.lengthSq() > 1 || v.lengthSq() < 0.01); return v.clone().normalize(); };
  const ebenen = (n: number, a: number, b: number, sx = 1, sy = 1, sz = 1): number[] => { const o: number[] = []; for (let i = 0; i < n; i++) { const d = dir(), h = g.range(a, b); o.push(d.x / sx / h, d.y / sy / h, d.z / sz / h); } return o; };
  /** Dellen und Löcher: Richtung, Radius, Tiefe, Rand */
  const mulden = (n: number, a: number, b: number, t: number, rand: number): number[][] => Array.from({ length: n }, () => { const d = dir(), r = a + (b - a) * g.next() ** 2; return [d.x, d.y, d.z, r, r * t, r * rand, Math.cos(Math.min(3, r * 1.5))]; });
  let E: number[] = [], M: number[][] = [], K: number[][] = [], rauh = 0.035, wo = 0.06, rund = 26;
  if (art === 'bruch') { E = ebenen(13, 0.72, 1); M = mulden(3, 0.3, 0.6, 0.16, 0); }
  else if (art === 'splitter') { E = ebenen(11, 0.75, 1, 1.5, 0.62, 0.5); rund = 40; rauh = 0.07; }
  else if (art === 'platte') { E = ebenen(12, 0.8, 1, 1.15, 0.95, 0.42); M = mulden(2, 0.3, 0.5, 0.12, 0); rauh = 0.06; }
  else if (art === 'kruste') { wo = 0.2; M = mulden(16, 0.3, 0.62, 0.2, 0.05); rauh = 0.012; E = ebenen(6, 0.85, 1.1); rund = 9; }
  else if (art === 'eisen') { wo = 0.12; E = ebenen(9, 0.8, 1.02); M = mulden(9, 0.24, 0.5, 0.42, 0.05); rauh = 0.01; rund = 18; }
  else if (art === 'klumpen') { K = Array.from({ length: 9 }, () => { const d = dir().multiplyScalar(g.range(0.42, 0.6)); return [d.x, d.y, d.z, g.range(0.32, 0.5)]; }); rauh = 0.05; }
  else if (art === 'blasig') { E = ebenen(12, 0.78, 1); M = mulden(26, 0.1, 0.36, 0.55, 0.06); }
  else if (art === 'riese') { wo = 0.24; E = ebenen(8, 0.88, 1.15); M = mulden(18, 0.12, 0.62, 0.22, 0.09); rauh = 0.03; rund = 12; }
  else if (art === 'doppel') { K = [[0.46, 0.1, 0, 0.56], [-0.5, -0.12, 0.06, 0.46]]; M = mulden(10, 0.14, 0.36, 0.24, 0.08); rauh = 0.03; }
  else if (art === 'kristall') { const w = g.range(0.36, 0.46); for (let i = 0; i < 6; i++) { const a = i * 1.0472; E.push(Math.cos(a) / w, 0, Math.sin(a) / w); for (const s of [1, -1]) { const h = g.range(0.92, 1.05), k = [Math.cos(a) * 0.8, s * 0.62, Math.sin(a) * 0.8]; E.push(k[0]! / (0.62 * h), k[1]! / (0.62 * h), k[2]! / (0.62 * h)); } } rauh = 0.006; wo = 0; rund = 80; }
  else if (art === 'kiesel') { wo = 0.12; E = ebenen(5, 0.9, 1.1, 1.1, 0.8, 0.9); rund = 7; rauh = 0.008; }
  else if (art === 'flocke') { K = Array.from({ length: 22 }, () => { const d = dir().multiplyScalar(g.range(0.35, 0.82)); return [d.x, d.y, d.z, g.range(0.16, 0.36)]; }); rauh = 0.11; }
  else if (art === 'wuerfel') { const a = g.range(0.62, 0.72); for (const [x, y, z] of [[1, 0, 0], [0, 1, 0], [0, 0, 1]] as const) for (const q of [1, -1]) { const w = a * g.range(0.9, 1.1); E.push((q * x) / w, (q * y) / w, (q * z) / w); } E.push(...ebenen(2, 0.86, 0.98)); rund = 90; rauh = 0.006; wo = 0; }
  else if (art === 'nadel') { E = ebenen(12, 0.85, 1, 1.35, 0.3, 0.3); rund = 50; rauh = 0.03; wo = 0.03; }
  else if (art === 'pollen') { rauh = 0.012; wo = 0; M = Array.from({ length: 34 }, (_, i) => { const u = Math.acos(1 - (2 * (i + 0.5)) / 34), w = i * 2.4; return [Math.sin(u) * Math.cos(w), Math.cos(u), Math.sin(u) * Math.sin(w), 0.17, -0.34, 0, Math.cos(0.3)]; }); }
  else if (art === 'krater') { wo = 0.1; M = mulden(24, 0.12, 0.7, 0.17, 0.07); rauh = 0.012; }
  else { rauh = 0; wo = 0; }
  return (x, y, z) => {
    let r = 1;
    if (E.length) { let s = 0; for (let i = 0; i < E.length; i += 3) { const q = x * E[i]! + y * E[i + 1]! + z * E[i + 2]!; if (q > 0.05) s += Math.exp(rund * (q - 1)); } r = 1 / Math.max(0.55, 1 + Math.log(Math.max(1e-9, s)) / rund); }
    if (art === 'pollen') r = 0.7;
    if (K.length) { r = 0.3; for (const k of K) { const b = x * k[0]! + y * k[1]! + z * k[2]!, d = b * b - k[0]! ** 2 - k[1]! ** 2 - k[2]! ** 2 + k[3]! ** 2; if (d > 0) r = Math.max(r, b + Math.sqrt(d)); } }
    if (wo) r += wo * nz(x * 1.7, y * 1.7, z * 1.7);
    for (const m of M) { const c = x * m[0]! + y * m[1]! + z * m[2]!; if (c < m[6]!) continue; const q = Math.acos(Math.min(1, c)) / m[3]!; r += q < 1 ? -m[4]! * (1 - q * q) : 0; r += m[5]! * Math.exp(-(((q - 1) * 4.5) ** 2)); }
    if (rauh) r += rauh * nz(x * 6, y * 6, z * 6) + rauh * 0.6 * nz(x * 13, y * 13, z * 13);
    return Math.max(0.22, r);
  };
}
/** Kugelnetz mit gemeinsamen Ecken */
function netz(detail: number): { dir: Float32Array; ix: number[] } {
  const p = new THREE.IcosahedronGeometry(1, detail).attributes.position as THREE.BufferAttribute, da = new Map<number, number>(), dir: number[] = [], ix: number[] = [];
  for (let i = 0; i < p.count; i++) { const k = ((Math.round(p.getX(i) * 4e3) + 4000) * 8192 + Math.round(p.getY(i) * 4e3) + 4000) * 8192 + Math.round(p.getZ(i) * 4e3) + 4000; let j = da.get(k); if (j === undefined) { j = dir.length / 3; da.set(k, j); dir.push(p.getX(i), p.getY(i), p.getZ(i)); } ix.push(j); }
  return { dir: new Float32Array(dir), ix };
}
/** Ecken, Normalen und Höhlung (über 0 = Kante, unter 0 = Kehle) einer Form */
function ecken(f: R, dir: Float32Array, P: Float32Array, o: number, von: number, bis: number): void { for (let i = von; i < bis; i++) { const x = dir[i * 3]!, y = dir[i * 3 + 1]!, z = dir[i * 3 + 2]!, r = f(x, y, z), k = (o + i) * 4; P[k] = x * r; P[k + 1] = y * r; P[k + 2] = z * r; } }
function backe(f: R | null, dir: Float32Array, ix: number[], P: Float32Array, Nr: Float32Array, o: number): void {
  const n = dir.length / 3, S = new Float32Array(n * 4); if (f) ecken(f, dir, P, o, 0, n);
  for (let i = o * 4; i < (o + n) * 4; i++) Nr[i] = 0;
  for (let t = 0; t < ix.length; t += 3) {
    const T = [ix[t]!, ix[t + 1]!, ix[t + 2]!], [a, b, c] = T.map((i) => (o + i) * 4) as [number, number, number], ux = P[b]! - P[a]!, uy = P[b + 1]! - P[a + 1]!, uz = P[b + 2]! - P[a + 2]!, vx = P[c]! - P[a]!, vy = P[c + 1]! - P[a + 1]!, vz = P[c + 2]! - P[a + 2]!, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const k of [a, b, c]) { Nr[k]! += nx; Nr[k + 1]! += ny; Nr[k + 2]! += nz; }
    for (const i of T) for (const q of [a, b, c]) { S[i * 4]! += P[q]!; S[i * 4 + 1]! += P[q + 1]!; S[i * 4 + 2]! += P[q + 2]!; S[i * 4 + 3]!++; }
  }
  const kante = Math.sqrt(4 * Math.PI / ix.length * 3); // mittlere Kantenlänge
  for (let i = 0; i < n; i++) { const k = (o + i) * 4, l = Math.hypot(Nr[k]!, Nr[k + 1]!, Nr[k + 2]!) || 1; Nr[k]! /= l; Nr[k + 1]! /= l; Nr[k + 2]! /= l; const m = S[i * 4 + 3]!; Nr[k + 3] = ((P[k]! - S[i * 4]! / m) * Nr[k]! + (P[k + 1]! - S[i * 4 + 1]! / m) * Nr[k + 1]! + (P[k + 2]! - S[i * 4 + 2]! / m) * Nr[k + 2]!) / kante; }
}
interface Regal { geo: THREE.BufferGeometry; pos: THREE.DataTexture; nor: THREE.DataTexture; dir: Float32Array; ix: number[]; n: number; offen: number }
/** 0 klein (320 Dreiecke), 1 fein (1280) */
const regale: Regal[] = [];
function regal(l: 0 | 1): Regal {
  return (regale[l] ??= ((): Regal => {
    const { dir, ix } = netz([3, 7][l]!), n = dir.length / 3, mk = (): THREE.DataTexture => { const t = new THREE.DataTexture(new Float32Array(n * FORMEN * 4), n, FORMEN, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; return t; };
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(dir, 3)); geo.setIndex(ix); return { geo, pos: mk(), nor: mk(), dir, ix, n, offen: 0 };
  })());
}
function einlegen(l: 0 | 1): void { const r = regal(l); if (r.offen >= FORMEN) return; const k = r.offen++; backe(form(ARTEN[Math.floor(k / JE)]!, k % JE + 1), r.dir, r.ix, r.pos.image.data as Float32Array, r.nor.image.data as Float32Array, k * r.n); if (r.offen >= FORMEN) r.pos.needsUpdate = r.nor.needsUpdate = true; }
/** Alle Formen als kleine Bauschritte; wer sie sofort braucht, arbeitet sie am Stück ab */
export function felsSchritte(): (() => void)[] { const o: (() => void)[] = []; for (const l of [0, 1] as const) for (let k = regal(l).offen; k < FORMEN; k += 2) o.push(() => { einlegen(l); einlegen(l); }); return o; }

// ---- Sorten
/** Eine Spielart: zwei Stoffe, wie viel vom zweiten, Farbton, Glut */
interface Spiel { a: Stoff; b: Stoff; m: number; t: string; g?: number }
interface Sorte { arten: Art[]; spiele: Spiel[]; staub: string; /** Farbstreuung */ bunt?: number }
/** Farbtöne einmal lesen, nicht für jeden Brocken in jedem Bild */
const TON = new Map<string, THREE.Color>();
const SORTEN: Record<Fels, Sorte> = {
  splitt: { arten: ['splitter', 'bruch', 'platte', 'blasig'], staub: '#8a7866', spiele: [{ a: 'basalt', b: 'regolith', m: 0.3, t: '#a89a90' }, { a: 'chondrit', b: 'bruch', m: 0.4, t: '#d8d0c8' }, { a: 'bruch', b: 'kruste', m: 0.4, t: '#e0dcd8' }, { a: 'kruste', b: 'eisen', m: 0.2, t: '#c8a894' }] },
  chondrit: { arten: ['bruch', 'platte', 'riese', 'bruch'], staub: '#9a8468', spiele: [{ a: 'chondrit', b: 'kruste', m: 0.42, t: '#e4d8cc' }, { a: 'chondrit', b: 'bruch', m: 0.35, t: '#ccccd0' }, { a: 'bruch', b: 'kruste', m: 0.5, t: '#e8e4e0' }] },
  basalt: { arten: ['blasig', 'bruch', 'blasig', 'klumpen'], staub: '#5a5450', spiele: [{ a: 'basalt', b: 'regolith', m: 0.25, t: '#a8acb4' }, { a: 'basalt', b: 'glut', m: 0.28, t: '#948c8a', g: 0.35 }, { a: 'basalt', b: 'kruste', m: 0.45, t: '#b09a8c' }] },
  eisen: { arten: ['eisen', 'eisen', 'kruste', 'splitter'], staub: '#7a5a44', spiele: [{ a: 'eisen', b: 'kruste', m: 0.25, t: '#f0f0f2' }, { a: 'eisen', b: 'kruste', m: 0.42, t: '#e8d8c8' }, { a: 'kruste', b: 'eisen', m: 0.35, t: '#d0b09c' }] },
  kruste: { arten: ['kruste', 'kruste', 'riese', 'eisen'], staub: '#5c4438', spiele: [{ a: 'kruste', b: 'chondrit', m: 0.3, t: '#d8b8a4' }, { a: 'kruste', b: 'glut', m: 0.25, t: '#c4a698', g: 0.4 }, { a: 'kruste', b: 'bruch', m: 0.38, t: '#dcc4b0' }] },
  schlacke: { arten: ['klumpen', 'bruch', 'blasig', 'klumpen'], staub: '#54433c', spiele: [{ a: 'glut', b: 'basalt', m: 0.45, t: '#b0a6a2', g: 0.9 }, { a: 'glut', b: 'basalt', m: 0.3, t: '#a89a94', g: 0.7 }, { a: 'glut', b: 'kruste', m: 0.5, t: '#b8a294', g: 0.8 }] },
  riese: { arten: ['riese', 'doppel', 'bruch', 'blasig', 'kruste', 'eisen'], staub: '#7c6a5c', spiele: [{ a: 'regolith', b: 'chondrit', m: 0.35, t: '#b8a698' }, { a: 'kruste', b: 'regolith', m: 0.4, t: '#b09080' }, { a: 'basalt', b: 'glut', m: 0.3, t: '#8c8480', g: 0.35 }, { a: 'chondrit', b: 'kruste', m: 0.5, t: '#c0b8b0' }, { a: 'eisen', b: 'kruste', m: 0.6, t: '#b8a898' }] },
  gold: { arten: ['kristall'], staub: '#e8b860', spiele: [{ a: 'amethyst', b: 'amethyst', m: 0, t: '#ffd070', g: 0.12 }] },
  nugget: { arten: ['klumpen', 'eisen', 'klumpen'], staub: '#c89a4c', spiele: [{ a: 'eisen', b: 'kruste', m: 0.12, t: '#ffc65a' }, { a: 'eisen', b: 'bruch', m: 0.16, t: '#ffb840' }] },
  eis: { arten: ['bruch', 'splitter'], staub: '#bcd4e4', spiele: [{ a: 'eis', b: 'regolith', m: 0.24, t: '#fbe8d8' }, { a: 'eis', b: 'bruch', m: 0.36, t: '#f4e2d4' }] },
  russ: { arten: ['flocke'], staub: '#4a4440', spiele: [{ a: 'staub', b: 'staub', m: 0, t: '#c4beb8' }, { a: 'staub', b: 'basalt', m: 0.3, t: '#8a8684' }, { a: 'staub', b: 'kruste', m: 0.3, t: '#b89c88' }] },
  faser: { arten: ['nadel'], staub: '#8a7a70', spiele: [{ a: 'bruch', b: 'staub', m: 0.35, t: '#d0a898' }, { a: 'staub', b: 'bruch', m: 0.35, t: '#a8b0c0' }, { a: 'bruch', b: 'granit', m: 0.4, t: '#e0d4b8' }] },
  eisnadel: { arten: ['nadel', 'nadel', 'splitter'], staub: '#bcd4e4', spiele: [{ a: 'eis', b: 'eis', m: 0, t: '#fbe8d8' }, { a: 'eis', b: 'bruch', m: 0.25, t: '#f0dccc' }] },
  pollen: { arten: ['pollen'], staub: '#c0a050', spiele: [{ a: 'granit', b: 'staub', m: 0.3, t: '#e8b850' }, { a: 'granit', b: 'bruch', m: 0.4, t: '#d89048' }, { a: 'bruch', b: 'staub', m: 0.4, t: '#d8c878' }] },
  salz: { arten: ['wuerfel'], staub: '#d0c8c8', spiele: [{ a: 'eis', b: 'eis', m: 0, t: '#ffe2cc' }, { a: 'eis', b: 'bruch', m: 0.45, t: '#ffd4c4' }, { a: 'bruch', b: 'eis', m: 0.5, t: '#f0ece8' }] },
  balle: { arten: ['flocke', 'flocke', 'klumpen'], staub: '#6a5648', spiele: [{ a: 'staub', b: 'regolith', m: 0.35, t: '#c0a48c' }, { a: 'staub', b: 'kruste', m: 0.4, t: '#a08874' }, { a: 'staub', b: 'bruch', m: 0.25, t: '#a8a09c' }] },
  kiesel: { arten: ['kiesel', 'kiesel', 'kiesel', 'kugel'], staub: '#a08c84', spiele: [{ a: 'granit', b: 'granit', m: 0, t: '#f0e0dc' }, { a: 'granit', b: 'bruch', m: 0.45, t: '#c8ccd4' }, { a: 'kruste', b: 'granit', m: 0.3, t: '#c8a898' }, { a: 'chondrit', b: 'granit', m: 0.4, t: '#b8c0b4' }, { a: 'basalt', b: 'bruch', m: 0.3, t: '#a8acb8' }] },
  glas: { arten: ['kiesel', 'splitter', 'kiesel'], staub: '#a8c8c0', spiele: [{ a: 'eis', b: 'eis', m: 0, t: '#a0e8c8' }, { a: 'eis', b: 'eis', m: 0, t: '#a8d0f0' }, { a: 'eis', b: 'eis', m: 0, t: '#e8c890' }, { a: 'eis', b: 'eis', m: 0, t: '#e4f0ec' }] },
  bernstein: { arten: ['kiesel', 'klumpen'], staub: '#c08a48', spiele: [{ a: 'eis', b: 'granit', m: 0.3, t: '#ffb060' }, { a: 'eis', b: 'kruste', m: 0.34, t: '#f09a48' }] },
  druse: { arten: ['bruch', 'kristall', 'splitter'], staub: '#a89ab0', spiele: [{ a: 'amethyst', b: 'bruch', m: 0.42, t: '#e0e0ff' }, { a: 'amethyst', b: 'basalt', m: 0.45, t: '#ccccec' }, { a: 'amethyst', b: 'granit', m: 0.35, t: '#fff0f4' }] },
  findling: { arten: ['riese', 'kiesel', 'bruch', 'kiesel'], staub: '#8a7a74', spiele: [{ a: 'granit', b: 'kruste', m: 0.35, t: '#b8a4a0' }, { a: 'granit', b: 'bruch', m: 0.45, t: '#a8a8ac' }, { a: 'bruch', b: 'granit', m: 0.4, t: '#b0a498' }] },
  erz: { arten: ['eisen', 'bruch', 'kruste'], staub: '#7a5a44', spiele: [{ a: 'eisen', b: 'kruste', m: 0.45, t: '#e8a880' }, { a: 'eisen', b: 'bruch', m: 0.5, t: '#d0b8a8' }, { a: 'eisen', b: 'basalt', m: 0.5, t: '#c89070' }] },
  silber: { arten: ['klumpen', 'eisen', 'bruch'], staub: '#9a9aa4', spiele: [{ a: 'eisen', b: 'regolith', m: 0.35, t: '#f0f2f8' }, { a: 'eisen', b: 'bruch', m: 0.45, t: '#dce0ea' }] },
  tuerkis: { arten: ['bruch', 'klumpen', 'kristall'], staub: '#8aa8a4', spiele: [{ a: 'amethyst', b: 'regolith', m: 0.45, t: '#90f0dc' }, { a: 'amethyst', b: 'bruch', m: 0.5, t: '#a0d8e8' }] },
  regolith: { arten: ['krater', 'doppel', 'riese', 'bruch'], staub: '#8c8078', spiele: [{ a: 'regolith', b: 'bruch', m: 0.35, t: '#d0c4b8' }, { a: 'regolith', b: 'chondrit', m: 0.4, t: '#b0a49c' }, { a: 'regolith', b: 'basalt', m: 0.35, t: '#a8a8ac' }] },
  mondstein: { arten: ['krater', 'bruch', 'krater', 'platte'], staub: '#a4a4a8', spiele: [{ a: 'regolith', b: 'regolith', m: 0, t: '#e8e8ec' }, { a: 'regolith', b: 'basalt', m: 0.4, t: '#c4c8d0' }, { a: 'bruch', b: 'regolith', m: 0.5, t: '#d8d8dc' }] },
  grauriese: { arten: ['krater', 'doppel', 'riese', 'krater', 'bruch'], staub: '#7c746c', spiele: [{ a: 'regolith', b: 'bruch', m: 0.35, t: '#a89c90' }, { a: 'regolith', b: 'basalt', m: 0.45, t: '#94908e' }, { a: 'basalt', b: 'regolith', m: 0.45, t: '#8c8c94' }, { a: 'chondrit', b: 'regolith', m: 0.5, t: '#a49888' }] },
  perle: { arten: ['kugel'], staub: '#d8b080', spiele: [{ a: 'eisen', b: 'eisen', m: 0, t: '#ffd8a0' }] },
};
export const felsStaub = (f: Fels): string => SORTEN[f].staub;
/** Funken: Kristall und Eis glitzern kühl, Metall und Gestein glühen */
export const felsGlut = (f: Fels): string => (/^(eis|eisnadel|glas|salz|silber|mondstein)$/.test(f) ? '#d4e6f4' : /^(gold|nugget|bernstein|pollen)$/.test(f) ? '#ffcc70' : /^(druse|tuerkis)$/.test(f) ? '#e4d4f4' : '#ff9a48');
const h = (s: number, k: number): number => { const x = Math.sin(s * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

// ---- Shader
const VERT = (kern: boolean): string => /* glsl */ `
  varying vec3 vP,vG,vN,vW,vT; varying vec4 vF,vI; varying float vH,vS; varying mat3 vM; uniform vec3 uCore;
  ${kern ? 'attribute float hoehl; uniform vec4 kF,kI; uniform vec3 kT;' : 'attribute vec4 iF,iI; attribute vec3 iT; uniform highp sampler2D fPos,fNor;'}
  void main(){ ${kern ? 'vec4 F=kF,I=kI; vT=kT; vec3 q=position,n=normal; vH=hoehl; mat4 m=modelMatrix;'
    : 'vec4 F=iF,I=iI; vT=iT; ivec2 z=ivec2(gl_VertexID,int(F.x+.5)); vec3 q=texelFetch(fPos,z,0).xyz; vec4 e=texelFetch(fNor,z,0); vec3 n=e.xyz; vH=e.w; vec3 st=1.+.34*(fract(F.w*vec3(17.3,41.7,73.1))-.5); if(F.x>43.5) st=vec3(1.); q*=st; n/=st; mat4 m=modelMatrix*instanceMatrix;'}
    vP=q; vG=normalize(n); vF=F; vI=I; vec4 w=m*vec4(q,1.); vS=length(m[1].xyz); vW=w.xyz; mat3 k=mat3(m); vM=mat3(normalize(k[0]),normalize(k[1]),normalize(k[2])); vN=normalize(vM*normalize(n)); gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = (kern: boolean, hits: string): string => /* glsl */ `
  precision highp sampler2DArray; uniform sampler2DArray tG; uniform vec4 uEig[${N}]; uniform vec3 uFarb[${N * 3}]; uniform float uT,uCorePow; uniform vec3 uCore,uCoreCol,uRim,uDeep,uFog;
  varying vec3 vP,vG,vN,vW,vT; varying vec4 vF,vI; varying float vH,vS; varying mat3 vM; ${NOISE} ${kern ? 'uniform float uFein;' : ''} ${hits}
  // von drei Seiten projiziert, weich überblendet: keine Naht, keine Verzerrung
  // Seiten ohne Anteil werden nicht gelesen, das spart auf dem Handy die meisten Zugriffe
  // g = Steigung des Reliefs im Raum von p
  vec3 tri(vec3 p,vec3 dx,vec3 dy,vec3 w,float l,out vec3 g){ vec2 c=vec2(0.); g=vec3(0.); vec4 t; if(w.x>.01){ t=textureGrad(tG,vec3(p.zy,l),dx.zy,dy.zy)-.5; c+=t.xy*w.x; g.zy+=t.zw*w.x; } if(w.y>.01){ t=textureGrad(tG,vec3(p.xz+.37,l),dx.xz,dy.xz)-.5; c+=t.xy*w.y; g.xz+=t.zw*w.y; } if(w.z>.01){ t=textureGrad(tG,vec3(p.xy+.71,l),dx.xy,dy.xy)-.5; c+=t.xy*w.z; g.xy+=t.zw*w.z; }
    int i=int(l+.5)*3; return clamp(uFarb[i]+uFarb[i+1]*c.x+uFarb[i+2]*c.y,0.,1.); }
  float ggx(float nh,float a){ float k=nh*nh*(a*a-1.)+1.; return a*a/(3.1416*k*k); }
  void main(){ float s=vF.w; vec3 N=normalize(vN),w=max(pow(abs(vG),vec3(5.))-.02,0.); w/=w.x+w.y+w.z+1e-5;
    // kleine Stücke zeigen einen größeren Ausschnitt, sonst verschwimmt das Muster zu Grau
    float fein=${kern ? 'uFein' : '(mix(.2,.36,smoothstep(.2,1.2,vS))+.6*smoothstep(1.4,3.,vS))*(.8+.45*fract(s*9.7))'}; vec3 p=vP*fein+s*vec3(3.7,9.1,5.3);
    vec3 px=dFdx(p),py=dFdy(p); float g0=(n3(vP*1.9+s*31.)*.7+n3(vP*5.3+s*17.)*.3)*.84+.06; // erst die grobe Verteilung: meist reicht ein Stoff
    ${kern ? 'g0-=clamp(vH*5.,-.42,.12);' : ''} // beim Kern sitzt die Glut in den Spalten
    vec3 A=vec3(.5),B=A,gA=vec3(0.),gB=gA; if(vI.x-g0<.14) A=tri(p,px,py,w,vF.y,gA); if(vI.x-g0>-.14){ B=tri(p.yzx*1.13+.5,px.yzx*1.13,py.yzx*1.13,w.yzx,vF.z,gB); gB=gB.zxy; } float hA=dot(A,vec3(.3,.59,.11)),hB=dot(B,vec3(.3,.59,.11));
    // Grenze der beiden Stoffe folgt ihrem Relief, wie abgeplatzte Kruste
    float k=smoothstep(-.035,.035,vI.x-g0-(hA-hB)*.1);
    vec3 roh=mix(A,B,k); vec4 e=mix(uEig[int(vF.y+.5)],uEig[int(vF.z+.5)],k); float H=mix(hA,hB,k);
    float glutS=k*step(2.5,vF.z)*step(vF.z,3.5)+(1.-k)*step(2.5,vF.y)*step(vF.y,3.5);
    float riss=smoothstep(.16,.62,roh.r-roh.b)*glutS; vec3 alb=mix(roh,vec3(.05,.03,.03),riss); alb=pow(alb,vec3(2.2))*vT*vT*e.w*1.25*(1.-1.6*k*(1.-k));
    // Relief aus der Kachel; Mipmaps mitteln die Steigung mit, darum flimmert in der Ferne nichts
    vec3 nO=normalize(vG),g=mix(gA,gB,k)*e.z*(1.-riss*.7); vec3 n=normalize(vM*normalize(nO-(g-nO*dot(g,nO))*3.));
    ${kern ? '' : `// frischer Bruch: eine Seite ist heller und rau
    float fr=smoothstep(.5,.58,dot(nO,normalize(fract(s*vec3(91.7,37.3,63.1))-.5))+(H-.45)*.5)*(1.-glutS); alb=mix(alb,alb*1.5+.035,fr*.75*(1.-min(1.,alb.g*2.))); e.x=mix(e.x,.92,fr);`}
    // Kanten sind abgewetzt und heller, in Kehlen liegt Schmutz
    float kan=smoothstep(.02,.12,vH),keh=smoothstep(.0,-.12,vH); alb*=1.+.55*kan-.5*keh; float ao=(1.-.6*keh)*(.45+.55*smoothstep(.08,.42,H));
    vec3 L=normalize(vec3(-.62,.62,.42)),V=normalize(cameraPosition-vW); float nv=max(dot(n,V),.02),nl=max(dot(n,L),0.)*smoothstep(-.02,.12,dot(N,L));
    // Der Kern wirft einen Schatten auf alles hinter ihm
    vec3 zc=uCore-vW; ${kern ? 'float sch=1.;' : 'float tl=dot(zc,L); float dl=length(zc-L*tl); float sch=1.-.85*smoothstep(1.5,.95,dl)*step(0.,tl);'}
    vec3 f0=mix(vec3(.04),alb*1.6,e.y),dif=alb*(1.-e.y); float a=e.x*e.x*(.75+.5*H); vec3 hv=normalize(L+V); float nh=max(dot(n,hv),0.); vec3 F=f0+(1.-f0)*pow(1.-max(dot(hv,V),0.),5.);
    vec3 son=vec3(1.,.93,.82)*4.2*sch; vec3 c=(dif+F*min(ggx(nh,max(a,.05)),mix(14.,6.,e.y))*.28)*son*nl;
    // Umgebung: fast schwarz, ein Hauch vom Himmel, unten Widerschein der Glut
    vec3 R=reflect(-V,n); vec3 him=pow(mix(uDeep*.8+.01,uRim*.42,smoothstep(-.6,.9,R.x*-.4+R.y*.55+R.z*.2)),vec3(1.6)); vec3 hu=pow(uFog,vec3(1.7))*.5*(.6-.4*n.y)+vec3(.010,.013,.02)*(1.+n.y);
    c+=dif*hu*ao*1.5; vec3 Fe=f0+(max(vec3(1.-e.x),f0)-f0)*pow(1.-nv,4.); c+=Fe*him*ao*mix(1.,5.,e.y)+Fe*vec3(1.,.92,.8)*smoothstep(.72,.96,dot(R,L))*(1.-e.x)*1.4*sch;
    ${kern ? '' : `float dc=length(zc); float lc=max(dot(n,zc/dc)*.85+.15,0.)*uCorePow/(1.+dc*dc*.45); c+=(dif+f0*.5)*pow(uCoreCol,vec3(1.8))*lc*1.9*step(vI.z,1.5);`}
    // Glut: in Rissen immer, bei Hitze auch in den Kehlen und Poren
    float he=vI.y; vec3 gl=pow(roh,vec3(2.))*riss*(.25+1.9*he)*(.85+.15*sin(uT*1.7+s*40.+vP.y*3.)); float hz=max(0.,he-1.); float po=clamp(hz*1.6-H*1.1+keh*.5,0.,1.); gl+=vec3(1.9,.42,.06)*po*po*1.6;
    c+=gl;
    ${kern ? '' : `float es=min(vI.z,1.); c=mix(c*.55,c,es); c+=pow(uCoreCol,vec3(1.5))*pow(1.-max(dot(N,V),0.),3.)*.16*es;`}
    c=c/(1.+c*.22); c=pow(max(c,0.),vec3(.4545)); // zurück in Bildschirmwerte
    ${kern ? 'c=hits(c,normalize(vW-uCore));' : `c=mix(c,uFog*.8,smoothstep(-6.,-80.,vW.z)*.86); c=mix(c,vec3(1.3,1.1,.9),vI.w);`}
    gl_FragColor=vec4(c,1.); }`;
const uEig = { value: Object.values(EIG).map((e) => new THREE.Vector4(...e)) };
let feld: THREE.ShaderMaterial[] = [];
function material(l: 0 | 1): THREE.ShaderMaterial { return (feld[l] ??= new THREE.ShaderMaterial({ uniforms: { ...U, tG: TEX, uEig, uFarb, fPos: { value: regal(l).pos }, fNor: { value: regal(l).nor } }, vertexShader: VERT(false), fragmentShader: FRAG(false, '') })); }

/** Viele Stücke in einem Zeichenaufruf, jedes mit eigener Form, eigenen Stoffen und eigenem Ton */
export class FelsMesh extends THREE.InstancedMesh {
  private f: THREE.InstancedBufferAttribute; private p: THREE.InstancedBufferAttribute; private t: THREE.InstancedBufferAttribute;
  n = 0;
  /** leer = nur zum Übersetzen beim Start, ohne die Formen zu bauen */
  constructor(readonly fein: 0 | 1, readonly cap: number, leer = false) {
    if (!leer) for (const s of felsSchritte()) s();
    super(regal(fein).geo.clone(), material(fein), cap);
    this.f = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.p = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.t = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    this.geometry.setAttribute('iF', this.f); this.geometry.setAttribute('iI', this.p); this.geometry.setAttribute('iT', this.t); for (const a of [this.f, this.p, this.t, this.instanceMatrix]) a.setUsage(THREE.DynamicDrawUsage); this.frustumCulled = false; this.count = 0;
  }
  /** Aussehen folgt allein aus Sorte und Zufallszahl des Stücks. hitze 0..2, ess 1 = passt in den Kern */
  put(m: THREE.Matrix4, sorte: Fels, s: number, hitze: number, ess: number, blitz = 0): void {
    if (this.n >= this.cap) return; const i = this.n++, S = SORTEN[sorte], x = S.spiele[Math.floor(h(s, 1) * S.spiele.length)]!, art = ARTEN.indexOf(S.arten[Math.floor(h(s, 2) * S.arten.length)]!);
    this.setMatrixAt(i, m); this.f.setXYZW(i, art * JE + Math.floor(h(s, 3) * JE), STOFF[x.a], STOFF[x.b], s); this.p.setXYZW(i, x.m ? x.m * (0.55 + 0.9 * h(s, 4)) : -1, (x.g ?? 0) * (0.6 + 0.6 * h(s, 5)) + hitze, ess, blitz);
    let c = TON.get(x.t); if (!c) TON.set(x.t, c = col(x.t)); const l = 0.8 + 0.4 * h(s, 6), w = (h(s, 7) - 0.5) * 0.14; this.t.setXYZ(i, c.r * l * (1 + w), c.g * l, c.b * l * (1 - w));
  }
  begin(): void { this.n = 0; }
  end(): void { this.count = this.n; this.visible = this.n > 0; if (this.n) for (const a of [this.f, this.p, this.t, this.instanceMatrix]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; } }
  free(): void { this.geometry.dispose(); super.dispose(); }
}

/** Kerne aus Gestein: Form und Feinheit. Einmal in kleinen Schritten gerechnet, dann behalten, damit der Aufstieg nicht stockt */
const KERNE = { staub: [() => flockenForm(4), 27], kiesel: [() => glattForm(3), 27], meteorit: [() => kernForm('kruste', 2), 27], asteroid: [() => kraterForm(2), 30] } as const;
type Kern = keyof typeof KERNE;
interface Rohling { dir: Float32Array; ix: number[]; P: Float32Array; Q: Float32Array; bis: number; fertig: boolean; f: R }
const rohlinge = new Map<Kern, Rohling>();
const rohling = (k: Kern): Rohling => { let r = rohlinge.get(k); if (!r) { const { dir, ix } = netz(KERNE[k][1]), n = dir.length / 3; rohlinge.set(k, r = { dir, ix, P: new Float32Array(n * 4), Q: new Float32Array(n * 4), bis: 0, fertig: false, f: KERNE[k][0]() }); } return r; };
const STUECK = 600;
function weiter(k: Kern): boolean { const r = rohling(k), n = r.dir.length / 3; if (r.bis < n) { const b = Math.min(n, r.bis + STUECK); ecken(r.f, r.dir, r.P, 0, r.bis, b); r.bis = b; } else if (!r.fertig) { backe(null, r.dir, r.ix, r.P, r.Q, 0); r.fertig = true; } return !r.fertig; }
export function kernSchritte(k: string): (() => void)[] { return k in KERNE && !rohlinge.get(k as Kern)?.fertig ? Array.from({ length: 20 }, () => () => void weiter(k as Kern)) : []; }
/** Ein einzelner großer Körper mit eigener Form: der Kern */
export function felsKern(kern: Kern, a: Stoff, b: Stoff, misch: number, ton: string, hits: string, fein = 0.42): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  while (weiter(kern)); const { P, Q, ix } = rohling(kern), n = P.length / 4, g = new THREE.BufferGeometry();
  const drei = (x: Float32Array): THREE.BufferAttribute => { const o = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) o[i * 3 + k] = x[i * 4 + k]!; return new THREE.BufferAttribute(o, 3); };
  g.setAttribute('position', drei(P)); g.setAttribute('normal', drei(Q)); g.setAttribute('hoehl', new THREE.BufferAttribute(Float32Array.from({ length: n }, (_, i) => Q[i * 4 + 3]!), 1)); g.setIndex(ix);
  const t = col(ton); return new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, tG: TEX, uEig, uFarb, kF: { value: new THREE.Vector4(0, STOFF[a], STOFF[b], 0.37) }, uFein: { value: fein }, kI: { value: new THREE.Vector4(misch, 1, 1, 0) }, kT: { value: new THREE.Vector3(t.r, t.g, t.b) } }, vertexShader: VERT(true), fragmentShader: FRAG(true, hits) }));
}
/** Staubflocke als Kern: ein lockeres Gewirr aus Körnern */
function flockenForm(seed: number): R { const g = new Rng(seed), nz = vnoise(seed), K = Array.from({ length: 46 }, () => { const d = new V(g.range(-1, 1), g.range(-1, 1), g.range(-1, 1)).normalize().multiplyScalar(g.range(0.45, 0.84)); return [d.x, d.y, d.z, g.range(0.13, 0.3)]; }); return (x, y, z) => { let r = 0.5 + 0.12 * nz(x * 2, y * 2, z * 2); for (const k of K) { const b = x * k[0]! + y * k[1]! + z * k[2]!, d = b * b - k[0]! ** 2 - k[1]! ** 2 - k[2]! ** 2 + k[3]! ** 2; if (d > 0) r = Math.max(r, b + Math.sqrt(d)); } return r + 0.05 * nz(x * 9, y * 9, z * 9) + 0.035 * nz(x * 19, y * 19, z * 19); }; }
/** Runder, vom Wasser geschliffener Stein */
function glattForm(seed: number): R { const nz = vnoise(seed); return (x, y, z) => { const e = 1 / Math.sqrt((x / 1.1) ** 2 + (y / 0.86) ** 2 + (z / 0.95) ** 2); return e * (1 + 0.05 * nz(x * 1.4, y * 1.4, z * 1.4) + 0.004 * nz(x * 12, y * 12, z * 12)); }; }
/** Asteroid: Kartoffel mit Kratern in allen Größen und losen Felsblöcken */
function kraterForm(seed: number): R { const f = form('krater', seed), g = new Rng(seed * 77), nz = vnoise(seed + 5), B = Array.from({ length: 40 }, () => ({ d: new V(g.range(-1, 1), g.range(-1, 1), g.range(-1, 1)).normalize(), r: g.range(0.025, 0.07) })); return (x, y, z) => { let r = f(x, y, z) * (1 / Math.sqrt((x / 1.12) ** 2 + (y / 0.9) ** 2 + (z / 0.95) ** 2)); for (const b of B) { const q = Math.hypot(x - b.d.x, y - b.d.y, z - b.d.z) / b.r; if (q < 1) r += b.r * 0.7 * Math.sqrt(1 - q * q); } return r + 0.014 * nz(x * 11, y * 11, z * 11) + 0.008 * nz(x * 23, y * 23, z * 23); }; }
/** Treffer auf echtem Gestein: rußiger, unregelmäßiger Fleck, dessen Mitte weiß bis dunkelrot auskühlt */
export const FELSTREFFER = `uniform vec4 uHit[5]; uniform vec4 uHitC[5];
  vec3 hits(vec3 b,vec3 wn){ for(int i=0;i<5;i++){ float a=uT-uHit[i].w; if(a<0.||a>5.) continue; float k=uHitC[i].w, g=length(wn-normalize(uHit[i].xyz)), R=.07+.36*k; if(g>R*2.) continue;
    float w=n3(wn*7.+float(i)*9.)*.65+n3(wn*19.+float(i)*5.)*.35, q=g/R+(w-.5)*1.5; float fl=1.-smoothstep(.35,1.15,q), T=fl*exp(-a*2.1)*(.75+.7*w); b*=1.-.55*(1.-smoothstep(.6,1.5,q))*(1.-smoothstep(2.5,5.,a));
    b+=vec3(1.5,.36,.05)*T*T*1.25+vec3(.5,.42,.2)*pow(T,5.)+vec3(1.,.85,.6)*fl*exp(-a*24.)*(.4+k); } return b; }`;
/** Kern: grobe Bruchflächen und ein paar echte Spalten, in denen die Glut sitzt */
function kernForm(art: Art, seed: number): R {
  const f = form(art, seed), g = new Rng(seed * 311 + 5), nz = vnoise(seed + 90), d = (): THREE.Vector3 => new V(g.range(-1, 1), g.range(-1, 1), g.range(-1, 1)).normalize();
  const E = Array.from({ length: 11 }, () => ({ d: d(), h: g.range(0.8, 0.98) })), S = Array.from({ length: 5 }, () => ({ d: d(), m: d(), b: g.range(0.055, 0.085), t: g.range(0.13, 0.2) }));
  return (x, y, z) => {
    let r = 0.55 * f(x, y, z) + 0.45; for (const e of E) { const c = x * e.d.x + y * e.d.y + z * e.d.z; if (c > 0.3) { const q = e.h / c; r = Math.min(r, q + 0.02 * nz(x * 5, y * 5, z * 5)); } }
    for (const s of S) { const q = x * s.d.x + y * s.d.y + z * s.d.z + 0.16 * nz(x * 2.3 + s.b * 99, y * 2.3, z * 2.3) + 0.05 * nz(x * 7, y * 7, z * 7), l = x * s.m.x + y * s.m.y + z * s.m.z; r -= s.t * Math.exp(-((q / s.b) ** 2)) * Math.max(0, Math.min(1, (l + 0.25) * 2.5)); }
    return r + 0.02 * nz(x * 8, y * 8, z * 8) + 0.012 * nz(x * 16, y * 16, z * 16);
  };
}
