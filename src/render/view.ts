import * as THREE from 'three';
import { stage } from '../core/data/stages';
import { Field, FieldEvent, FieldParams, Item } from '../core/field';
import { Backdrop, Stars } from './backdrop';
import { CoreView, PX } from './core';
import { Blitze, Particles, Rings, RingArc, Vortex } from './fx';
import { Far, Near } from './depth';
import { itemGeo } from './geo';
import { ItemsView } from './items';
import { ALL_PATS, col, Glows, ToonMesh, U } from './mat';
import { Post } from './post';
import { Buehne } from './buehne';
import { FelsMesh, felsStaub, ladeGestein } from './fels';
import { Druckwelle, Sogscheibe } from './rausch';
import { maleRausch } from './rauschbild';
import { Umlauf } from './umlauf';
import { Vorschau } from './vorschau';
import { Urknall } from './urknall';

export type Quality = 'niedrig' | 'mittel' | 'hoch' | 'akku';
const Q: Record<Quality, { dpr: number; sky: number; every: number; parts: number; bloom: number }> = {
  niedrig: { dpr: 1.2, sky: 300, every: 4, parts: 0.45, bloom: 0 }, akku: { dpr: 1, sky: 300, every: 3, parts: 0.4, bloom: 0 },
  mittel: { dpr: 1.8, sky: 480, every: 3, parts: 0.8, bloom: 2 }, hoch: { dpr: 2.25, sky: 720, every: 2, parts: 1.2, bloom: 4 },
};
const FOV = 30;

export class View {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly cam = new THREE.PerspectiveCamera(FOV, 0.5, 0.5, 400);
  readonly back = new Backdrop(); readonly stars = new Stars();
  readonly items = new ItemsView(); readonly parts = new Particles(); readonly rings = new Rings(); readonly vortex = new Vortex(); readonly arc = new RingArc();
  private heissF = col('#ff8a3c'); readonly coreGlow = new Glows(4); readonly far = new Far(); readonly nah = new Near(); readonly blitze = new Blitze(); private post: Post | null = null; private hitN = 0;
  readonly umlauf = new Umlauf((v, ok) => { void this.renderer.compileAsync(v, this.cam, this.scene).catch(() => undefined).then(ok); });
  readonly buehne = new Buehne((v, s, c) => this.renderer.compileAsync(v, c, s)); vorschau!: Vorschau;
  readonly urknall = new Urknall((v, s, c) => this.renderer.compileAsync(v, c, s));
  readonly scheibe = new Sogscheibe(); readonly welle = new Druckwelle(); /** 0..1: wie sehr der Rausch gerade tobt */ private rk = 0; private boom = 0; private glutT = 0;
  get px(): number { return PX.value; }
  get teile(): number { return Q[this.quality].parts; }
  core!: CoreView; private oldCore: CoreView | null = null;
  quality: Quality = 'mittel';
  shakeOn = true; flashOn = true;
  /** Kamerafaktor beim Stufenaufstieg, 1 = normal */
  zoom = 1; private zoomT = 1; private zoomDur = 1; private zoomFrom = 1;
  private shake = 0; private pulse = 0; private pv = 0; private look = new THREE.Vector2(); private dist = 40;
  /** Realistischer Ort */ private echt = false;
  private stageN = -1; private t = 0; private lead = new THREE.Vector2();
  private cA = new THREE.Color(); private cB = new THREE.Color(); private cC = new THREE.Color(); private accent = new THREE.Color();
  /** Beule des Kerns in Richtung des letzten Treffers */
  private bx = 0; private by = 0; private bvx = 0; private bvy = 0;
  private trail = 0; private phase = 0;
  halfW = 5; halfH = 10;
  /** Bild wird von Menüs verdeckt: sparsam zeichnen */
  covered = false; /** ein Menü verdeckt fast alles: dann reicht jedes sechste Bild, das schont den Akku */ verdeckt = false; private bildN = 0;

  constructor(readonly canvas: HTMLCanvasElement) {
    THREE.ColorManagement.enabled = false;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.info.autoReset = false;
    maleRausch(this.renderer); this.scene.add(this.scheibe, this.welle, this.back.mesh, this.stars, this.vortex, this.coreGlow, this.items, this.rings, this.arc, this.parts, this.far, this.nah, this.blitze, this.umlauf); this.vorschau = new Vorschau(this.renderer);
    this.coreGlow.renderOrder = -12; void ladeGestein(this.renderer);
    // Alle Muster einmal beim Start übersetzen, nie mitten im Spiel
    const warm = new THREE.Scene(); const g = itemGeo('metal'); for (const p of ALL_PATS) { const m = new ToonMesh(g, p, 1); m.count = 1; warm.add(m); }
    const fm = new FelsMesh(0, 1, true); fm.put(new THREE.Matrix4(), 'splitt', 0.5, 0, 1); fm.end(); warm.add(fm); this.renderer.compile(warm, this.cam); this.warm = warm;
  }
  private warm: THREE.Scene | null = null;
  /** Einmal vor dem Spiel alles wirklich zeichnen, auch was noch unsichtbar ist: Viele Handys übersetzen erst beim ersten Zeichnen, und das stockt sonst mitten im Spiel */
  aufwaermen(): void {
    if (!this.warm) return; const w = this.warm, rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType }), aus: THREE.Object3D[] = []; this.warm = null;
    this.scene.traverse((o) => { if (!o.visible) { aus.push(o); o.visible = true; } });
    for (const o of w.children) (o as THREE.InstancedMesh).setMatrixAt(0, new THREE.Matrix4());
    this.renderer.setRenderTarget(rt); this.renderer.render(w, this.cam); this.renderer.render(this.scene, this.cam); this.renderer.setRenderTarget(null);
    for (const o of aus) o.visible = false; rt.dispose(); for (const o of w.children) (o as ToonMesh | FelsMesh).free();
    (this.post ??= new Post()).size(16, 16, 2, 4); this.post.render(this.renderer, new THREE.Scene(), this.cam); this.resize();
  }
  setQuality(q: Quality): void { this.quality = q; this.resize(); }
  resize(): void {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight, q = Q[this.quality];
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, q.dpr)); this.renderer.setSize(w, h, false);
    const asp = w / h; this.cam.aspect = asp;
    const tan = Math.tan((FOV * Math.PI) / 360);
    this.halfW = asp < 0.75 ? 5 : Math.min(13, 6.7 * asp); this.halfH = this.halfW / asp;
    this.dist = this.halfH / tan; this.cam.updateProjectionMatrix();
    this.back.size(Math.min(asp, 2.2), q.sky); this.items.schein = q.bloom ? 0.35 : 1;
    if (q.bloom) { this.post ??= new Post(); const p = this.renderer.getPixelRatio(); this.post.size(Math.round(w * p), Math.round(h * p), q.bloom, 4); }
    PX.value = this.renderer.getPixelRatio() * h / (2 * tan); this.buehne.size(asp); this.urknall.size(this.halfW, this.halfH, asp);
    this.parts.px = PX.value * 0.9; this.stars.u.asp!.value = asp; this.stars.u.px!.value = this.renderer.getPixelRatio();
  }
  setStage(n: number, zoom: boolean, dur = 2.1): void {
    if (n === this.stageN && this.core) return;
    const s = stage(n);
    if (this.oldCore) { this.scene.remove(this.oldCore); this.oldCore.free(); this.oldCore = null; }
    if (this.core) { if (zoom) this.oldCore = this.core; else { this.scene.remove(this.core); this.core.free(); } }
    this.core = this.nextCore?.n === n ? this.nextCore : new CoreView(n); if (this.core === this.nextCore) this.nextCore = null; this.scene.add(this.core);
    this.back.set(n, zoom); this.items.setStage(n, zoom, this.fx0, this.fy0); this.items.chainColors(s.rules.includes('kette'));
    this.cA.set(s.coreA); this.cB.set(s.coreB); this.cC.set(s.coreC); this.accent.set(s.sky[3]);
    U.uRim.value.set(s.sky[2]).lerp(col('#ffffff'), 0.25); U.uDeep.value.set(s.sky[0]); U.uCoreCol.value.set(s.coreA).lerp(this.cB, 0.4);
    U.uFog.value.set(s.sky[1]).lerp(col(s.sky[2]), 0.3); this.far.setStage([s.krumen ?? s.kinds[0], ...s.kinds.flatMap((k) => (k.auch ? [k, k.auch] : [k])).slice(0, 4)]); this.nah.setStage(s.giant);
    this.stars.u.col!.value.set(s.sky[3]).lerp(col('#ffffff'), 0.4);
    this.vortex.u.c!.value.copy(this.cC); this.vortex.u.c2!.value.copy(this.cB);
    this.stageN = n; this.echt = !!s.echt; for (const u of [this.scheibe.u, this.welle.u]) { u.echt.value = s.echt ? 1 : 0; u.cA.value.copy(this.cC); u.cB.value.copy(this.cB); } if (this.echt) { this.vortex.u.c!.value.multiplyScalar(0.3); this.vortex.u.c2!.value.multiplyScalar(0.3); this.stars.u.col!.value.set('#cfd8e8'); }
    if (zoom) { this.zoomFrom = 0.13; this.zoom = 0.13; this.zoomT = 0; this.zoomDur = dur; this.addShake(0.5); }
  }
  /** Nach dem Urknall: Die Kamera kommt aus dem neuen Kern heraus */
  neuAnfang(n: number, dur: number): void { if (this.oldCore) { this.scene.remove(this.oldCore); this.oldCore.free(); this.oldCore = null; } this.setStage(n, false); this.zoomFrom = 0.3; this.zoom = 0.3; this.zoomT = 0; this.zoomDur = dur; }
  private nextCore: CoreView | null = null; private fx0 = 0; private fy0 = 0;
  /** Nächste Stufe im Hintergrund bauen und übersetzen: je Bild nur eine Form, damit nichts stockt */
  private vor = -1; private vorL: (() => void)[] = [];
  prepare(n: number): void {
    if (this.nextCore?.n === n || this.zoomT < 1) return;
    if (this.vor !== n) { this.vor = n; this.vorL = this.items.formen(n); return; }
    if (this.vorL.length) { const t = performance.now(); do this.vorL.pop()!(); while (this.vorL.length && performance.now() - t < 3); return; }
    if (this.nextCore) { this.nextCore.free(); this.nextCore = null; return; }
    const c = this.nextCore = new CoreView(n); // die Übersetzung folgt in eigenen Bildern
    setTimeout(() => { if (this.nextCore !== c) return; void this.renderer.compileAsync(c, this.cam, this.scene); setTimeout(() => { if (this.nextCore === c) this.back.prepare(this.renderer, n); }, 60); }, 60);
  }
  /** Steht alles für Stufe n bereit, Formen, Kern und übersetzte Kulisse? */
  bereit(n: number): boolean { return this.stageN === n || (this.nextCore?.n === n && this.back.bereit(n)); }
  get zooming(): boolean { return this.zoomT < 1; }
  addShake(a: number): void { if (this.shakeOn) this.shake = Math.min(1, this.shake + a); }
  kick(a: number): void { this.pv += a; }

  fx(e: FieldEvent, f: Field, energy: number): void {
    const n = Q[this.quality].parts;
    if (e.t === 'perle') { if (e.n <= 0) { const c = this.items.color(e.it); this.parts.burst(f.x, f.y, Math.round(46 * n), 6, 0.28, 0.9, c, this.cC); for (let i = 0; i < 2; i++) this.rings.ping(f.x, f.y, f.r, 3.4 + i * 1.6, 0.6 + 0.2 * i, c, 0.13, true); this.kick(4); this.addShake(0.15); } return; }
    if (e.t === 'rausch') { this.kick(3); this.addShake(0.35); if (this.echt) this.wolke(f.x, f.y, 16, 0.4, 2.4, '#5c5048', n, f.r); else for (let i = 0; i < 3; i++) this.rings.ping(f.x, f.y, 6.5 - i, f.r, 0.5 + i * 0.12, this.cC, 0.12, true); return; }
    if (e.t === 'rauschEnde') { this.explosion(f, n); return; }
    if (e.t === 'gold') { this.goldTreffer(e.it, e.n, f, n); return; }
    if (e.t === 'schauer') return;
    if (e.t === 'flut') { for (let i = 0; i < 3; i++) this.rings.ping(f.x, f.y, f.r + 7 + i * 1.4, f.r, 0.9 + i * 0.16, this.cC, 0.12, true); return; }
    if (e.t === 'schnuppe') {
      // Schweif nach außen, der Kopf glüht und fliegt mit dem Ding zum Kern
      const a = Math.atan2(e.it.y - f.y, e.it.x - f.x) + 0.5, g = col('#fff2b8'), l = Math.round(18 * n);
      for (let i = 0; i < l; i++) { const q = i / l; this.parts.emit(e.it.x + Math.cos(a) * q * 2.6, e.it.y + Math.sin(a) * q * 2.6, 0.2, -Math.cos(a) * 3, -Math.sin(a) * 3, 0, 0.35 + 0.45 * (1 - q), 0.34 * (1 - q) + 0.06, q < 0.35 ? g : this.cC, 0.3); }
      this.parts.burst(e.it.x, e.it.y, Math.round(8 * n), 3.5, 0.2, 0.5, g, this.cC); return;
    }
    if (e.t === 'puls') { this.rings.ping(f.x, f.y, f.r, f.r + 3.2, 0.55, this.cC, 0.04, true); return; }
    if (e.t === 'catch') { const c = this.items.color(e.it); this.parts.emit(e.it.x, e.it.y, 0, 0, 0, 0, 0.3, e.it.r * 1.5, c, 0.6); }
    else if (e.t === 'absorb') {
      const c = this.items.color(e.it), big = e.it.k + (e.it.sp ? 1.5 : 0);
      const k = Math.round((3 + big * 5 + energy * 3) * n);
      const a = Math.atan2(e.it.y - f.y, e.it.x - f.x);
      const fels = this.items.sorte(e.it); if (fels) { this.einschlag(e.it, a, big, f, n, felsStaub(fels)); return; }
      for (let i = 0; i < k; i++) { const b = a + (Math.random() - 0.5) * 2.4, s = (2 + big * 1.5) * (0.4 + Math.random()); this.parts.emit(f.x + Math.cos(b) * f.r, f.y + Math.sin(b) * f.r, 0.2, Math.cos(b) * s + f.vx * 0.5, Math.sin(b) * s + f.vy * 0.5, Math.random(), 0.35 + 0.3 * Math.random() + big * 0.06, 0.13 + 0.05 * big, i % 3 ? c : this.cC, 0.55); }
      // Einschlag, nach Größe gestaffelt: Kleines gibt Funken, Mittleres Blitz und Bruchstücke, Großes dazu eine Welle
      const h = this.hitN++ % 5, cx = f.x + Math.cos(a) * f.r, cy = f.y + Math.sin(a) * f.r; U.uHit.value[h]!.set(Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0.52, this.t); U.uHitC.value[h]!.set(c.r, c.g, c.b, Math.min(1, 0.12 + 0.24 * big) * (this.flashOn ? 1 : 0.5));
      if (big >= 1.5) { if (this.flashOn) this.blitze.zack(Math.cos(a) * f.r * 0.96, Math.sin(a) * f.r * 0.96, a, 0.35 + 0.42 * big, c); this.items.splitter(e.it, f, Math.round((3 + 2.2 * big) * Math.max(0.6, n))); }
      for (let i = 0, l = Math.round((3 + big * 4) * n); i < l; i++) { const q = i % 2 ? 1 : -1, s = (3.5 + 3 * big) * (0.4 + Math.random()), b = a + q * (1.25 - Math.random() * 0.75); this.parts.emit(cx, cy, 0.3, Math.cos(b) * s + f.vx, Math.sin(b) * s + f.vy, Math.random() * 2, 0.22 + 0.3 * Math.random(), 0.09 + 0.05 * big, c); }
      if (this.flashOn) this.core.hit = Math.min(1, this.core.hit + 0.12 + 0.2 * big); this.kick(1.1 + big * 1.1); const bu = 0.35 + 0.3 * big; this.bvx += Math.cos(a) * bu * 9; this.bvy += Math.sin(a) * bu * 9;
      if (big >= 2.8) this.rings.ping(f.x, f.y, f.r * 0.9, f.r * (1.3 + 0.22 * big), 0.4 + 0.05 * big, c, 0.03 + 0.012 * big, true);
      if (big >= 3) this.addShake(0.1);
    } else if (e.t === 'bounce' || e.t === 'crack') {
      const x = f.x + e.nx * f.r, y = f.y + e.ny * f.r;
      const st = this.items.sorte(e.it);
      if (st) { this.wolke(x, y, e.t === 'crack' ? 9 : 5, e.t === 'crack' ? 0.3 : 0.2, 1.3, felsStaub(st), n); if (e.t === 'crack') this.items.splitter(e.it, f, 4); this.parts.burst(x, y, Math.round(5 * n), 2.4, 0.07, 0.4, col('#ff9a48'), col('#ffd9a8')); this.pv -= 1.4; if (e.t === 'crack') this.addShake(0.14); return; }
      this.rings.ping(x, y, 0.1, e.t === 'crack' ? 1.4 : 0.9, 0.4, this.accent, 0.12);
      this.parts.burst(x, y, Math.round((e.t === 'crack' ? 14 : 6) * n), 2.6, 0.13, 0.5, this.accent, this.items.color(e.it)); this.pv -= 1.4;
      if (e.t === 'crack') this.addShake(0.14);
    } else if (e.t === 'break') {
      const st = this.items.sorte(e.it); if (st) { this.wolke(e.it.x, e.it.y, 22, e.it.r * 0.5, 2.6, felsStaub(st), n, e.it.r * 0.6); this.addShake(0.3); return; }
      const c = this.items.color(e.it); this.parts.burst(e.it.x, e.it.y, Math.round(42 * n), 5.5, 0.26, 0.9, c, this.accent);
      this.rings.ping(e.it.x, e.it.y, e.it.r * 0.5, e.it.r * 1.7, 0.5, this.accent, 0.06); this.addShake(0.3);
    } else if (e.t === 'dash' && this.echt) { this.wolke(f.x - f.vx * 0.06, f.y - f.vy * 0.06, 14, 0.4, 2.2, '#5c5048', n, f.r); this.parts.burst(f.x, f.y, Math.round(18 * n), 4, 0.07, 0.5, col('#ff9a48'), col('#ffd9a8')); }
    else if (e.t === 'dash') { this.rings.ping(f.x, f.y, f.r, f.r * 3, 0.45, this.cC, 0.1); this.parts.burst(f.x, f.y, Math.round(18 * n), 3, 0.2, 0.6, this.cC, this.cB); }
    else if (e.t === 'eruption') { for (let i = 0; i < 3; i++) this.rings.ping(f.x, f.y, f.r, 5 + i * 2.5, 0.8 + i * 0.25, i % 2 ? this.cA : this.cB, 0.18, true); this.parts.burst(f.x, f.y, Math.round(90 * n), 11, 0.4, 1.1, this.cA, this.cB); this.addShake(0.5); this.kick(6); }
    else if (e.t === 'birth') { this.rings.ping(e.x, e.y, 0.1, 1.8, 0.7, this.cC, 0.2); this.parts.burst(e.x, e.y, Math.round(24 * n), 2.4, 0.3, 0.9, this.cA, this.cC); }
    else if (e.t === 'chain') { this.rings.ping(f.x, f.y, f.r, 5, 0.7, this.items.color({ sp: '', k: 1, hue: e.hue } as never), 0.12, true); }
    else if (e.t === 'lens' || e.t === 'portal') { this.rings.ping(e.it.x, e.it.y, 0.4, 4, 0.8, this.accent, 0.2); this.parts.burst(e.it.x, e.it.y, Math.round(40 * n), 5, 0.3, 0.9, this.accent, this.cB); }
  }
  /** Ende des Rauschs. Echt: heller Schlag, Trümmer, eine Front aus Staub und lange nachglühende Funken. Sonst Lichtwellen und Splitter in Stufenfarben. */
  private explosion(f: Field, n: number): void {
    this.boom = 1; this.welle.zuende(f.x, f.y, 8.2, this.flashOn); this.kick(7); this.addShake(0.95); if (this.flashOn) this.core.hit = 0.4; const S = this.items.staub;
    this.items.trumm(f, Math.round(26 * Math.max(0.6, n)));
    if (this.echt) {
      for (let i = 0, l = Math.round(46 * Math.max(0.6, n)); i < l; i++) { const front = i % 3 < 2, b = (i / l) * 12.566 + Math.random() * 0.5, s = front ? 9 + 3 * Math.random() : 1.5 + 4 * Math.random(); S.puff(f.x + Math.cos(b) * f.r * 0.9, f.y + Math.sin(b) * f.r * 0.9, Math.cos(b) * s, Math.sin(b) * s, (front ? 0.55 : 0.8) * (0.7 + 0.7 * Math.random()), 1.3 + 1.2 * Math.random(), i % 4 ? '#8a7260' : '#b09a84', front ? 0.42 : 0.5); }
      const g = col('#ff8a38'), h = col('#ffd9a8'); for (let i = 0, l = Math.round(190 * n); i < l; i++) { const b = Math.random() * 6.283, s = 4 + 15 * Math.random() ** 1.5; this.parts.emit(f.x + Math.cos(b) * f.r * 0.8, f.y + Math.sin(b) * f.r * 0.8, 0.3, Math.cos(b) * s, Math.sin(b) * s, Math.random(), 0.7 + 1.5 * Math.random(), 0.09 + 0.12 * Math.random(), i % 4 ? g : h); }
      return;
    }
    for (let i = 0; i < 2; i++) this.rings.ping(f.x, f.y, f.r * 0.6, 6 + i * 3, 0.7 + i * 0.25, i ? this.cC : this.cB, 0.07, true);
    if (this.flashOn) for (let i = 0; i < 5; i++) this.blitze.zack(Math.cos(i * 1.257) * f.r, Math.sin(i * 1.257) * f.r, i * 1.257, 2, this.cC);
    this.parts.burst(f.x, f.y, Math.round(80 * n), 15, 0.2, 1.4, this.cC, this.cA); this.parts.burst(f.x, f.y, Math.round(40 * n), 7, 0.15, 1.7, this.accent, this.cB);
  }
  /** Goldbrocken: jeder Treffer schlägt Späne ab, der letzte zerlegt ihn */
  private goldTreffer(it: Item, uebrig: number, f: Field, n: number): void {
    const a = Math.atan2(it.y - f.y, it.x - f.x), x = it.x - Math.cos(a) * it.r * 0.8, y = it.y - Math.sin(a) * it.r * 0.8, g = col('#ffc24a'), h = col('#fff0c0'), aus = uebrig <= 0;
    this.parts.burst(aus ? it.x : x, aus ? it.y : y, Math.round((aus ? 60 : 18) * n), aus ? 8 : 5, this.echt ? 0.08 : 0.2, aus ? 1.1 : 0.6, g, h); this.kick(aus ? 4 : 1.6); this.addShake(aus ? 0.45 : 0.16); if (this.echt) this.core.stoss(a, 0.5);
    this.wolke(it.x, it.y, aus ? 16 : 5, aus ? 0.4 : 0.22, aus ? 3 : 1.6, '#a8764a', n); if (!this.echt) this.rings.ping(it.x, it.y, 0.2, aus ? 4 : 1.6, aus ? 0.7 : 0.4, g, 0.12);
  }
  /** Rausch in jedem Bild: Sog aus Staub, Glut und Licht, der sich zum Schluss zusammenzieht */
  private tobe(f: Field, dt: number, grow: number): void {
    const an = f.rauschT > 0, ende = an ? Math.min(1, f.rauschT / 0.4) : 1; this.rk += ((an ? 1 : 0) - this.rk) * Math.min(1, dt * (an ? 3.2 : 9)); if (!an && this.rk < 0.01) this.rk = 0;
    this.boom = Math.max(0, this.boom - dt * 2.6); this.welle.schritt(dt); const k = this.rk, S = this.scheibe; S.visible = k > 0 && grow >= 1; if (!k) return;
    const R = 6.4 * (0.35 + 0.65 * ende) * (0.75 + 0.25 * k); S.position.set(f.x, f.y, -0.45); S.scale.setScalar(R); S.u.k.value = k; S.u.kern.value = f.r / R; S.u.ph.value += dt * (0.9 + 0.5 * k + 1.6 * (1 - ende));
    this.core.hit = Math.max(this.core.hit, (this.echt ? 0.1 : 0.16) * k); if (this.shakeOn) this.shake = Math.max(this.shake, 0.24 * k + 0.2 * (1 - ende));
    if (!an) return; const n = this.teile; this.glutT += dt * 60 * n; const glut = this.heissF;
    while (this.glutT > 1) {
      this.glutT -= this.echt ? 1.6 : 1; const b = Math.random() * 6.283, d = 2.2 + 3.4 * Math.random(), x = f.x + Math.cos(b) * d, y = f.y + Math.sin(b) * d, v = 3.4;
      if (this.echt && Math.random() < 0.3) this.items.staub.puff(x, y, -Math.sin(b) * v - Math.cos(b) * d * 1.3, Math.cos(b) * v - Math.sin(b) * d * 1.3, 0.2 + 0.25 * Math.random(), 0.9, '#5c4e44', 0.3);
      else this.parts.emit(x, y, 0.2, -Math.sin(b) * v + f.vx * 0.5, Math.cos(b) * v + f.vy * 0.5, 0, 0.6 + 0.4 * Math.random(), this.echt ? 0.05 + 0.04 * Math.random() : 0.12 + 0.1 * Math.random(), this.echt ? glut : Math.random() < 0.5 ? this.cC : this.cB, 1);
    }
  }
  /** Staubwolke in alle Richtungen */
  private wolke(x: number, y: number, l: number, r: number, v: number, farbe: string, n: number, weit = 0): void {
    for (let i = 0, m = Math.round(l * Math.max(0.6, n)); i < m; i++) { const a = Math.random() * 6.283, s = v * (0.2 + Math.random()), q = weit * Math.random(); this.items.staub.puff(x + Math.cos(a) * q, y + Math.sin(a) * q, Math.cos(a) * s, Math.sin(a) * s, r * (0.6 + 0.8 * Math.random()), 0.7 + 0.7 * Math.random(), farbe, 0.32); }
  }
  /** Einschlag von echtem Gestein: kurzer heißer Punkt, Splitter, Staubfächer und ein paar Glutfunken. Keine Ringe, kein Gummi. */
  private einschlag(it: Item, a: number, big: number, f: Field, n: number, staub: string): void {
    const x = f.x + Math.cos(a) * f.r * 0.95, y = f.y + Math.sin(a) * f.r * 0.95, h = this.hitN++ % 5, S = this.items.staub, glut = col('#ff9a48');
    U.uHit.value[h]!.set(Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0.52, this.t); U.uHitC.value[h]!.set(1, 0.5, 0.2, Math.min(1, 0.1 + 0.2 * big) * (this.flashOn ? 1 : 0.5));
    if (this.flashOn) this.core.hit = Math.min(1, this.core.hit + 0.08 + 0.14 * big); this.core.stoss(a, 0.12 + 0.28 * big); this.kick(0.3 + 0.5 * big); this.bvx -= Math.cos(a) * big * 3; this.bvy -= Math.sin(a) * big * 3;
    if (big >= 1) this.items.splitter(it, f, Math.round((3 + 4 * big) * Math.max(0.6, n)));
    for (let i = 0, l = Math.round((2 + big * 3.4) * Math.max(0.6, n)); i < l; i++) { const b = a + (Math.random() - 0.5) * 1.5, s = (0.9 + 1.7 * big) * (0.25 + Math.random()); S.puff(x, y, Math.cos(b) * s + f.vx * 0.4, Math.sin(b) * s + f.vy * 0.4, (0.16 + 0.17 * big) * (0.5 + Math.random()), 0.8 + 0.6 * big * Math.random(), staub, 0.5); }
    for (let i = 0, l = Math.round((2 + big * 5) * n); i < l; i++) { const b = a + (Math.random() - 0.5) * 2.6, s = (2.5 + 2 * big) * (0.3 + Math.random()); this.parts.emit(x, y, 0.3, Math.cos(b) * s + f.vx * 0.6, Math.sin(b) * s + f.vy * 0.6, Math.random(), 0.25 + 0.5 * Math.random(), 0.05 + 0.05 * Math.random(), glut); }
    if (big >= 3) this.addShake(0.2);
  }
  goldFx(f: Field): void { const c = col('#ffd54a'); if (this.echt) { this.parts.burst(f.x, f.y, 40, 6, 0.09, 0.7, c, col('#fff6c0')); this.kick(2); return; } this.parts.burst(f.x, f.y, 26, 5, 0.26, 0.8, c, col('#fff6c0')); this.rings.ping(f.x, f.y, f.r, f.r * 2.8, 0.5, c, 0.14, true); this.kick(3); }
  /** Lichtwelle beim Rang oder Aufstieg */
  celebrate(f: Field, big: number): void {
    const n = Q[this.quality].parts;
    if (this.echt) { this.wolke(f.x, f.y, 14 + 22 * big, 0.45 + 0.3 * big, 4 + 5 * big, '#6e5c4e', n, f.r); this.parts.burst(f.x, f.y, Math.round((24 + 60 * big) * n), 5 + 5 * big, 0.08, 1 + 0.5 * big, col('#ff9a48'), col('#ffd9a8')); this.kick(2 + 2 * big); if (big >= 1) this.addShake(0.4); return; }
    for (let i = 0; i < 1 + big * 2; i++) this.rings.ping(f.x, f.y, f.r * 0.6, 3 + big * 3 + i * 1.6, 0.8 + i * 0.22, i % 2 ? this.cC : this.accent, 0.1 + 0.04 * big, true);
    this.parts.burst(f.x, f.y, Math.round((30 + 80 * big) * n), 5 + 5 * big, 0.3 + 0.12 * big, 1 + 0.5 * big, this.cC, this.cA);
    this.kick(4 + 4 * big); if (big >= 1) this.addShake(0.4);
  }

  /** Zeitlupe für Besonderes */
  tempo = 1;
  render(f: Field, p: FieldParams, dt: number, energy: number): void {
    dt *= this.tempo; this.t += dt; const t = this.t, q = Q[this.quality]; U.uT.value = t;
    f.halfW = this.halfW; f.halfH = this.halfH;
    if (this.urknall.an) { const k = this.urknall; this.renderer.info.reset(); if (q.bloom && this.post) { this.post.comp.uniforms.pull!.value = this.post.comp.uniforms.ra!.value = 0; this.post.render(this.renderer, k.scene, k.cam); } else this.renderer.render(k.scene, k.cam); return; }
    if (this.buehne.an) {
      const b = this.buehne; b.update(dt, PX.value, this.shakeOn, this.flashOn); this.renderer.info.reset(); this.vorschau.schritt();
      if (q.bloom && this.post) { this.post.comp.uniforms.pull!.value = this.post.comp.uniforms.ra!.value = 0; this.post.render(this.renderer, b.scene, b.cam); } else this.renderer.render(b.scene, b.cam); return;
    }
    this.vorschau.schritt();
    if (this.zoomT < 1) {
      this.zoomT = Math.min(1, this.zoomT + dt / this.zoomDur);
      const k = this.zoomT, e = k * k * (3 - 2 * k), ee = e * 0.6 + (1 - Math.pow(1 - e, 3)) * 0.4;
      this.zoom = Math.exp(Math.log(this.zoomFrom) * (1 - ee));
      if (this.zoomT >= 1) this.zoom = 1;
    }
    // Kern: Federn, Dehnung, Leuchten
    this.pv += (-this.pulse * 260 - this.pv * 13) * dt; this.pulse += this.pv * dt; this.pulse = Math.max(-0.3, Math.min(0.45, this.pulse));
    const sp = Math.hypot(f.vx, f.vy), wx = Math.cos(2 * Math.atan2(f.vy, f.vx)) * Math.min(0.09, sp * 0.007), wy = Math.sin(2 * Math.atan2(f.vy, f.vx)) * Math.min(0.09, sp * 0.007);
    const bl = Math.hypot(this.bx, this.by) * 0.22, ba = 2 * Math.atan2(this.by, this.bx), sx = wx + Math.cos(ba) * bl, sy = wy + Math.sin(ba) * bl, a = Math.atan2(sy, sx) / 2, st = this.echt ? 1 : 1 + Math.min(0.052, Math.hypot(sx, sy));
    this.bvx += (-this.bx * 240 - this.bvx * 14) * dt; this.bvy += (-this.by * 240 - this.bvy * 14) * dt; this.bx = Math.max(-1, Math.min(1, this.bx + this.bvx * dt)); this.by = Math.max(-1, Math.min(1, this.by + this.bvy * dt));
    this.fx0 = f.x; this.fy0 = f.y; const heiss = Math.max(this.rk, 0.55 * Math.max(0, f.lad - 0.55) / 0.45); // kurz vorher glüht der Kern schon vor
    const breathe = this.echt ? 1 : 1 + 0.02 * Math.sin(t * 1.8);
    const k = this.zoomT;
    const grow = k < 1 ? 0.27 + (1 - 0.27) * Math.min(1, k * 1.25) ** 1.5 : 1; // startet so groß, wie er eben noch war
    const cr = f.r * (1 + this.pulse * (this.echt ? 0.05 : 0.28)) * breathe; // federt sichtbar, bleibt aber immer groß
    const place = (c: CoreView, s: number): void => { c.position.set(f.x + this.bx * f.r * 0.16, f.y + this.by * f.r * 0.16, 0); c.rotation.z = a; c.scale.set(s * st, s / Math.sqrt(st), s / Math.sqrt(st)); c.shape.rotation.z = -a + (c.shape.userData.z ?? 0); };
    place(this.core, cr * grow * (k < 1 ? Math.min(1, k * 2.2) : 1)); this.tobe(f, dt, grow); this.core.glut = heiss; this.core.rolle(f.vx, f.vy, dt); this.core.update(t, dt, energy + 0.6 * this.rk);
    if (this.oldCore) { const q = Math.max(0, 1 - k * 1.8); if (q <= 0) { this.scene.remove(this.oldCore); this.oldCore.free(); this.oldCore = null; } else { place(this.oldCore, cr * grow * q); this.oldCore.hit = 1; this.oldCore.update(t, dt, 1); } }
    U.uCore.value.set(f.x, f.y, 0.4); U.uCorePow.value = 0.7 + energy * 0.7 + this.core.hit * 0.4 + 1.5 * this.rk + (this.flashOn ? 1.4 : 0.2) * this.boom;
    const gl = this.core.dimGlow * (this.echt ? 0.4 : 1); this.items.shrinkPast(k, f.x, f.y);
    this.coreGlow.begin();
    this.coreGlow.put(f.x, f.y, -0.6, cr * grow * (2.6 + energy * 0.7), this.cB, (0.3 + 0.25 * energy + this.pulse) * gl * (q.bloom ? 0.6 : 1));
    this.coreGlow.put(f.x, f.y, -0.5, cr * grow * 1.6, this.cC, (0.25 + 0.25 * this.core.hit) * gl * (q.bloom ? 0.5 : 1));
    if (heiss > 0.02 || this.boom > 0) this.coreGlow.put(f.x, f.y, -0.55, cr * grow * (1.9 + 0.5 * this.rk + 1.6 * this.boom), this.echt ? this.heissF : this.cC, 0.3 * heiss + (this.flashOn ? 0.4 : 0.2) * this.boom);
    this.coreGlow.end();
    const R = f.reachR(p); this.vortex.position.set(f.x, f.y, -0.3); this.vortex.scale.setScalar(R * grow);
    this.phase += dt * (0.9 + energy * 3.2 + f.swing); this.vortex.u.p!.value += (Math.min(1, 0.25 + f.swing * 0.35 + energy * 0.5) - this.vortex.u.p!.value) * Math.min(1, dt * 5); this.vortex.u.ph!.value = this.phase; this.vortex.u.core!.value = f.r / R;
    this.arc.visible = p.ring && k >= 1; if (this.arc.visible) { this.arc.position.set(f.x, f.y, 0.1); this.arc.scale.setScalar(f.ringR(p)); this.arc.rotation.z = f.ringA; this.arc.u.c.value.copy(this.cC); this.arc.u.h.value = energy * 0.5; }
    this.umlauf.visible = this.stageN >= 0; this.umlauf.update(f, dt, grow * (k < 1 ? Math.min(1, k * 1.4) : 1), Math.min(1, 0.5 + 0.075 * this.stageN), energy);
    // Spur
    this.trail += dt * (6 + sp * 5) * Q[this.quality].parts;
    while (this.trail > 1) { this.trail -= this.echt ? 2.5 : 1; const b = Math.random() * 6.28; this.parts.emit(f.x + Math.cos(b) * f.r * 0.6 * grow, f.y + Math.sin(b) * f.r * 0.6 * grow, -0.2, -f.vx * 0.12 + (Math.random() - 0.5) * 0.7, -f.vy * 0.12 + (Math.random() - 0.5) * 0.7, 0, 0.6 + Math.random() * 0.7, (0.12 + 0.12 * Math.random()) * (0.6 + sp * 0.12) * grow, Math.random() < 0.5 ? this.cB : this.cC); }
    // Kamera: weich, mit leichtem Vorausblick; Kern etwas über der Mitte, damit der Daumen Platz hat
    this.lead.x += (f.vx * 0.16 - this.lead.x) * Math.min(1, dt * 2.2); this.lead.y += (f.vy * 0.16 - this.lead.y) * Math.min(1, dt * 2.2);
    this.shake = Math.max(0, this.shake - dt * 1.9);
    const sh = this.shake * this.shake * 0.55 * this.zoom, z = this.zoom;
    this.look.set(f.x + this.lead.x * z, f.y + (this.lead.y - this.halfH * 0.07) * z);
    this.cam.position.set(this.look.x + sh * Math.sin(t * 61), this.look.y + sh * Math.cos(t * 53), this.dist * z * (1 + energy * 0.025 + 0.07 * this.rk));
    this.cam.rotation.set(0, 0, sh * 0.03 * Math.sin(t * 47)); this.cam.near = Math.max(0.05, this.dist * z * 0.3); this.cam.far = this.dist * z + 60; this.cam.updateProjectionMatrix();
    const su = this.stars.u; su.T!.value = t; (su.w!.value as THREE.Vector2).set(f.x, f.y); su.z!.value = 1 / Math.max(0.35, z);
    this.far.update(this.cam.position.x, this.cam.position.y, this.dist * z, this.halfW, this.halfH, t); this.nah.update(this.cam.position.x, this.cam.position.y, this.dist, this.halfW, this.halfH, z, dt);
    // Der Kern selbst zieht bei Tempo eine breite Spur
    this.items.update(f, t, z, dt); if (sp > 2.5 && !this.echt) this.items.spuren.mark(-1, f.x, f.y, f.r * 0.85, this.cB, Math.min(0.6, (sp - 2.5) * 0.14), true);
    this.items.spuren.end(f.x, f.y, dt); this.parts.px = PX.value * 0.9 * z; this.parts.flush();
    if (this.verdeckt && k >= 1 && this.bildN++ % 6) return;
    this.renderer.info.reset();
    this.back.render(this.renderer, t, dt, f.x, f.y, this.covered ? 12 : q.every);
    if (q.bloom && this.post) {
      const c = this.post.comp.uniforms, v = new THREE.Vector3(f.x, f.y, 0).project(this.cam); (c.c!.value as THREE.Vector2).set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5); c.asp!.value = this.cam.aspect; c.R!.value = (cr * grow) / (2 * this.halfH * z); c.pull!.value = this.covered || k < 1 ? 0 : 0.35 + 0.65 * Math.min(1, f.swing * 0.5 + energy * 0.6) + 1.3 * this.rk; c.ra!.value = this.rk;
      this.post.render(this.renderer, this.scene, this.cam);
    } else this.renderer.render(this.scene, this.cam);
  }
  /** Weltpunkt → Bildschirm */
  screen(x: number, y: number): [number, number] { const v = new THREE.Vector3(x, y, 0).project(this.cam); return [(v.x * 0.5 + 0.5) * this.canvas.clientWidth, (-v.y * 0.5 + 0.5) * this.canvas.clientHeight]; }
}
