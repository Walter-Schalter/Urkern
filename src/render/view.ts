import * as THREE from 'three';
import { stage } from '../core/data/stages';
import { Field, FieldEvent, FieldParams, Item } from '../core/field';
import { Backdrop, Stars } from './backdrop';
import { CoreView, PX } from './core';
import { Blitze, Particles, Rings, RingArc, Vortex } from './fx';
import { Far, Near } from './depth';
import { ItemsView } from './items';
import { col, Glows, U } from './mat';
import { Post } from './post';
import { Buehne } from './buehne';
import { FelsMesh, kernSchritte, ladeGestein } from './fels';
import { MolekuelMesh } from './molekuel';
import { SchildMesh } from './schild';
import type { Bruch } from './zeichner';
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
/** Stufenfarbe mit weniger Sättigung: So sieht Licht in echten Aufnahmen aus */
const matt = (c: string, k = 0.45): THREE.Color => { const x = col(c), g = x.r * 0.3 + x.g * 0.59 + x.b * 0.11; return x.lerp(new THREE.Color(g, g, g), k); };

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
  /** Staub, Glut und hellster Punkt der Stufe */ private wucht: [string, string, string] = ['#5c5048', '#ff8a38', '#ffd9a8']; private hellF = col('#ffd9a8'); /** weiche Kerne aus Gas federn sichtbar */ private weich = 0;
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
    maleRausch(this.renderer); /* Handys werfen beim App-Wechsel manchmal alle Grafikdaten weg: die gemalte Textur neu malen */ canvas.addEventListener('webglcontextrestored', () => maleRausch(this.renderer)); this.scene.add(this.scheibe, this.welle, this.back.mesh, this.stars, this.vortex, this.coreGlow, this.items, this.rings, this.arc, this.parts, this.far, this.nah, this.blitze, this.umlauf); this.vorschau = new Vorschau(this.renderer);
    this.coreGlow.renderOrder = -12; void ladeGestein(this.renderer);
    // Alle Muster einmal beim Start übersetzen, nie mitten im Spiel
    const warm = new THREE.Scene(), fm = new FelsMesh(0, 1, true), mm = new MolekuelMesh(9), q = new THREE.Quaternion(); fm.put(new THREE.Matrix4(), 'splitt', 0.5, 0, 1); fm.end(); mm.begin(); mm.put('klein', 0, 0, 0, 1, q, 0, 0, 0, 1); mm.end(); warm.add(fm, mm);
    for (const [a, S, kern] of [[0, 'mond', false], [0, 'mond', true], [1, 'galaxie', false]] as const) { const m = new SchildMesh(a, 1, kern); m.put(0, 0, 0, 1, S, 0.5, 0, 0, kern ? 2 : 1); m.end(); warm.add(m); } this.renderer.compile(warm, this.cam); this.warm = warm;
  }
  private warm: THREE.Scene | null = null; /** hält den Shader der Kern-Kugel am Leben */ kernProbe: THREE.Object3D | null = null;
  /** Einmal vor dem Spiel alles wirklich zeichnen, auch was noch unsichtbar ist: Viele Handys übersetzen erst beim ersten Zeichnen, und das stockt sonst mitten im Spiel */
  aufwaermen(): void {
    if (!this.warm) return; const w = this.warm, rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType }), aus: THREE.Object3D[] = []; this.warm = null;
    this.scene.traverse((o) => { if (!o.visible) { aus.push(o); o.visible = true; } });
    this.renderer.setRenderTarget(rt); this.renderer.render(w, this.cam); this.renderer.render(this.scene, this.cam); this.renderer.setRenderTarget(null);
    for (const o of aus) o.visible = false; rt.dispose(); /* die Kern-Kugel bleibt, sonst wirft Three.js ihren Shader wieder weg */ for (const o of w.children) if (!(o instanceof SchildMesh && o.kern)) (o as SchildMesh | MolekuelMesh | FelsMesh).free(); else this.kernProbe = o;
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
    this.cA.set(s.coreA); this.cB.set(s.coreB); this.cC.set(s.coreC); this.accent.set(s.coreC);
    U.uRim.value.copy(matt(s.sky[2])).lerp(col('#ffffff'), 0.25); U.uDeep.value.set(s.sky[0]); U.uCoreCol.value.set(s.coreA).lerp(this.cB, 0.4);
    U.uFog.value.copy(matt(s.sky[1])).lerp(matt(s.sky[2]), 0.3); this.far.setStage([s.krumen ?? s.kinds[0], ...s.kinds.flatMap((k) => (k.auch ? [k, k.auch] : [k])).slice(0, 4)]); this.nah.setStage(s.giant);
    this.stars.u.col!.value.set('#cfd8e8');
    this.wucht = s.wucht; this.heissF.set(s.wucht[1]); this.hellF.set(s.wucht[2]); this.weich = n >= 11 ? 1 : 0;
    this.vortex.u.c!.value.copy(this.heissF).multiplyScalar(0.26); this.vortex.u.c2!.value.set(s.wucht[0]).multiplyScalar(0.5);
    this.stageN = n; for (const u of [this.scheibe.u, this.welle.u]) { u.staub.value.set(s.wucht[0]); u.glut.value.copy(this.heissF); u.hell.value.copy(this.hellF); u.gas.value = n === 0 || n >= 9 ? 1 : 0; }
    if (zoom) { this.zoomFrom = 0.13; this.zoom = 0.13; this.zoomT = 0; this.zoomDur = dur; this.addShake(0.5); }
  }
  /** Nach dem Urknall: Die Kamera kommt aus dem neuen Kern heraus */
  neuAnfang(n: number, dur: number): void { if (this.oldCore) { this.scene.remove(this.oldCore); this.oldCore.free(); this.oldCore = null; } this.setStage(n, false); this.zoomFrom = 0.3; this.zoom = 0.3; this.zoomT = 0; this.zoomDur = dur; }
  private nextCore: CoreView | null = null; private fx0 = 0; private fy0 = 0;
  /** Nächste Stufe im Hintergrund bauen und übersetzen: je Bild nur eine Form, damit nichts stockt */
  private vor = -1; private vorL: (() => void)[] = [];
  prepare(n: number): void {
    if (this.nextCore?.n === n || this.zoomT < 1) return;
    if (this.vor !== n) { this.vor = n; this.vorL = [...kernSchritte(stage(n).core), ...this.items.formen()]; return; }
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
    if (e.t === 'rausch') { this.kick(3); this.addShake(0.35); this.wolke(f.x, f.y, 16, 0.4, 2.4, this.wucht[0], n, f.r); return; }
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
      this.einschlag(e.it, Math.atan2(e.it.y - f.y, e.it.x - f.x), e.it.k + (e.it.sp ? 1.5 : 0), f, n, this.items.bruch(e.it), this.items.color(e.it));
    } else if (e.t === 'bounce' || e.t === 'crack') {
      const x = f.x + e.nx * f.r, y = f.y + e.ny * f.r;
      const st = this.items.bruch(e.it), c = this.items.color(e.it);
      this.wolke(x, y, e.t === 'crack' ? 9 : 5, e.t === 'crack' ? 0.3 : 0.2, 1.3, st.staub, n); if (e.t === 'crack') { this.items.splitter(e.it, f, 4); this.addShake(0.14); } this.parts.burst(x, y, Math.round(5 * n), 2.4, 0.07, 0.4, c, this.hellF); this.pv -= 1.4;
    } else if (e.t === 'break') {
      this.wolke(e.it.x, e.it.y, 22, e.it.r * 0.5, 2.6, this.items.bruch(e.it).staub, n, e.it.r * 0.6); this.parts.burst(e.it.x, e.it.y, Math.round(20 * n), 4, 0.08, 0.8, this.items.color(e.it), this.hellF); this.addShake(0.3);
    } else if (e.t === 'dash') { this.wolke(f.x - f.vx * 0.06, f.y - f.vy * 0.06, 14, 0.4, 2.2, this.wucht[0], n, f.r); this.parts.burst(f.x, f.y, Math.round(18 * n), 4, 0.07, 0.5, this.heissF, this.hellF); }
    else if (e.t === 'eruption') { this.wolke(f.x, f.y, 26, 0.6, 9, this.wucht[0], n, f.r); this.rings.ping(f.x, f.y, f.r, 9, 0.9, this.heissF, 0.1, true); this.parts.burst(f.x, f.y, Math.round(130 * n), 13, 0.13, 1.2, this.heissF, this.hellF); this.addShake(0.5); this.kick(6); }
    else if (e.t === 'birth') { this.wolke(e.x, e.y, 6, 0.3, 1, this.wucht[0], n); this.parts.burst(e.x, e.y, Math.round(24 * n), 2.4, 0.1, 0.9, this.heissF, this.hellF); }
    else if (e.t === 'chain') { this.rings.ping(f.x, f.y, f.r, 5, 0.7, this.items.color({ sp: '', k: 1, hue: e.hue, seed: 0 } as Item), 0.1, true); }
    else if (e.t === 'lens' || e.t === 'portal') { this.rings.ping(e.it.x, e.it.y, 0.4, 4, 0.8, this.heissF, 0.08); this.parts.burst(e.it.x, e.it.y, Math.round(40 * n), 5, 0.12, 0.9, this.heissF, this.hellF); }
  }
  /** Ende des Rauschs. Heller Schlag, Trümmer, eine Front aus Staub oder Gas und lange nachglühende Funken; Wolke und Front bleiben beim Kern. */
  private explosion(f: Field, n: number): void {
    this.boom = 1; this.welle.zuende(f.x, f.y, 8.2, this.flashOn); this.kick(7); this.addShake(0.95); if (this.flashOn) this.core.hit = 0.4; const S = this.items.staub;
    this.items.trumm(f, Math.round(26 * Math.max(0.6, n)));
    const vx = f.vx * 0.75, vy = f.vy * 0.75, D = matt(this.wucht[0]), dunkel = '#' + D.clone().lerp(col('#ffffff'), 0.14).getHexString(), licht = '#' + D.lerp(this.hellF, 0.4).getHexString();
    for (let i = 0, l = Math.round(46 * Math.max(0.6, n)); i < l; i++) { const front = i % 3 < 2, b = (i / l) * 12.566 + Math.random() * 0.5, s = front ? 9 + 3 * Math.random() : 1.5 + 4 * Math.random(); S.puff(f.x + Math.cos(b) * f.r * 0.9, f.y + Math.sin(b) * f.r * 0.9, Math.cos(b) * s + vx, Math.sin(b) * s + vy, (front ? 0.55 : 0.8) * (0.7 + 0.7 * Math.random()), 1.3 + 1.2 * Math.random(), i % 4 ? dunkel : licht, front ? 0.42 : 0.5); }
    for (let i = 0, l = Math.round(190 * n); i < l; i++) { const b = Math.random() * 6.283, s = 4 + 15 * Math.random() ** 1.5; this.parts.emit(f.x + Math.cos(b) * f.r * 0.8, f.y + Math.sin(b) * f.r * 0.8, 0.3, Math.cos(b) * s + vx, Math.sin(b) * s + vy, Math.random(), 0.7 + 1.5 * Math.random(), 0.09 + 0.12 * Math.random(), i % 4 ? this.heissF : this.hellF); }
  }
  /** Goldbrocken: jeder Treffer schlägt Späne ab, der letzte zerlegt ihn */
  private goldTreffer(it: Item, uebrig: number, f: Field, n: number): void {
    const a = Math.atan2(it.y - f.y, it.x - f.x), x = it.x - Math.cos(a) * it.r * 0.8, y = it.y - Math.sin(a) * it.r * 0.8, g = col('#ffc24a'), h = col('#fff0c0'), aus = uebrig <= 0;
    this.parts.burst(aus ? it.x : x, aus ? it.y : y, Math.round((aus ? 60 : 18) * n), aus ? 8 : 5, 0.08, aus ? 1.1 : 0.6, g, h); this.kick(aus ? 4 : 1.6); this.addShake(aus ? 0.45 : 0.16); this.core.stoss(a, 0.5);
    this.wolke(it.x, it.y, aus ? 16 : 5, aus ? 0.4 : 0.22, aus ? 3 : 1.6, '#a8764a', n);
  }
  /** Rausch in jedem Bild: Sog aus Staub, Glut und Licht, der sich zum Schluss zusammenzieht */
  private tobe(f: Field, dt: number, grow: number): void {
    const an = f.rauschT > 0, ende = an ? Math.min(1, f.rauschT / 0.4) : 1; this.rk += ((an ? 1 : 0) - this.rk) * Math.min(1, dt * (an ? 3.2 : 9)); if (!an && this.rk < 0.01) this.rk = 0;
    this.boom = Math.max(0, this.boom - dt * 2.6); this.welle.schritt(dt); this.welle.position.x += (f.x - this.welle.position.x) * Math.min(1, dt * 7); this.welle.position.y += (f.y - this.welle.position.y) * Math.min(1, dt * 7); const k = this.rk, S = this.scheibe; S.visible = k > 0 && grow >= 1; if (!k) return;
    const R = 6.4 * (0.35 + 0.65 * ende) * (0.75 + 0.25 * k); S.position.set(f.x, f.y, -0.45); S.scale.setScalar(R); S.u.k.value = k; S.u.kern.value = f.r / R; S.u.ph.value += dt * (0.9 + 0.5 * k + 1.6 * (1 - ende));
    this.core.hit = Math.max(this.core.hit, 0.1 * k); if (this.shakeOn) this.shake = Math.max(this.shake, 0.24 * k + 0.2 * (1 - ende));
    if (!an) return; const n = this.teile; this.glutT += dt * 60 * n; const glut = this.heissF;
    while (this.glutT > 1) {
      this.glutT -= 1.6; const b = Math.random() * 6.283, d = 2.2 + 3.4 * Math.random(), x = f.x + Math.cos(b) * d, y = f.y + Math.sin(b) * d, v = 3.4;
      if (Math.random() < 0.3) this.items.staub.puff(x, y, -Math.sin(b) * v - Math.cos(b) * d * 1.3, Math.cos(b) * v - Math.sin(b) * d * 1.3, 0.2 + 0.25 * Math.random(), 0.9, this.wucht[0], 0.3);
      else this.parts.emit(x, y, 0.2, -Math.sin(b) * v + f.vx * 0.5, Math.cos(b) * v + f.vy * 0.5, 0, 0.6 + 0.4 * Math.random(), 0.05 + 0.04 * Math.random(), glut, 1);
    }
  }
  /** Staubwolke in alle Richtungen */
  private wolke(x: number, y: number, l: number, r: number, v: number, farbe: string, n: number, weit = 0): void {
    for (let i = 0, m = Math.round(l * Math.max(0.6, n)); i < m; i++) { const a = Math.random() * 6.283, s = v * (0.2 + Math.random()), q = weit * Math.random(); this.items.staub.puff(x + Math.cos(a) * q, y + Math.sin(a) * q, Math.cos(a) * s, Math.sin(a) * s, r * (0.6 + 0.8 * Math.random()), 0.7 + 0.7 * Math.random(), farbe, 0.32); }
  }
  /** Einschlag: kurzer heißer Punkt, Splitter, Staubfächer und ein paar Glutfunken in den Farben des Dings. Keine Ringe, kein Gummi. */
  private einschlag(it: Item, a: number, big: number, f: Field, n: number, br: Bruch, glut: THREE.Color): void {
    const x = f.x + Math.cos(a) * f.r * 0.95, y = f.y + Math.sin(a) * f.r * 0.95, h = this.hitN++ % 5, S = this.items.staub, staub = br.staub, g = this.t;
    U.uHit.value[h]!.set(Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0.52, g); U.uHitC.value[h]!.set(glut.r, glut.g, glut.b, Math.min(1, 0.1 + 0.2 * big) * (this.flashOn ? 1 : 0.5));
    if (this.flashOn) this.core.hit = Math.min(1, this.core.hit + 0.08 + 0.14 * big); this.core.stoss(a, 0.12 + 0.28 * big); this.kick(0.3 + 0.5 * big); this.bvx -= Math.cos(a) * big * 3; this.bvy -= Math.sin(a) * big * 3;
    if (big >= 1) this.items.splitter(it, f, Math.round((3 + 4 * big) * Math.max(0.6, n)));
    for (let i = 0, l = Math.round((2 + big * 3.4) * Math.max(0.6, n)); i < l; i++) { const b = a + (Math.random() - 0.5) * 1.5, s = (0.9 + 1.7 * big) * (0.25 + Math.random()); S.puff(x, y, Math.cos(b) * s + f.vx * 0.4, Math.sin(b) * s + f.vy * 0.4, (0.16 + 0.17 * big) * (0.5 + Math.random()), 0.8 + 0.6 * big * Math.random(), staub, br.fest ? 0.5 : 0.38); }
    for (let i = 0, l = Math.round((2 + big * (br.fest ? 5 : 9)) * n); i < l; i++) { const b = a + (Math.random() - 0.5) * 2.6, s = (2.5 + 2 * big) * (0.3 + Math.random()); this.parts.emit(x, y, 0.3, Math.cos(b) * s + f.vx * 0.6, Math.sin(b) * s + f.vy * 0.6, Math.random(), 0.25 + 0.5 * Math.random(), 0.05 + 0.05 * Math.random(), glut); }
    if (big >= 3) this.addShake(0.2);
  }
  goldFx(f: Field): void { const c = col('#ffd54a'); this.parts.burst(f.x, f.y, 40, 6, 0.09, 0.7, c, col('#fff6c0')); this.kick(2); }
  /** Lichtwelle beim Rang oder Aufstieg */
  celebrate(f: Field, big: number): void {
    const n = Q[this.quality].parts;
    this.wolke(f.x, f.y, 14 + 22 * big, 0.45 + 0.3 * big, 4 + 5 * big, this.wucht[0], n, f.r); this.parts.burst(f.x, f.y, Math.round((24 + 60 * big) * n), 5 + 5 * big, 0.08, 1 + 0.5 * big, this.heissF, this.hellF); this.kick(2 + 2 * big); if (big >= 1) this.addShake(0.4);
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
    const bl = Math.hypot(this.bx, this.by) * 0.22, ba = 2 * Math.atan2(this.by, this.bx), sx = wx + Math.cos(ba) * bl, sy = wy + Math.sin(ba) * bl, a = Math.atan2(sy, sx) / 2, st = 1 + this.weich * Math.min(0.045, Math.hypot(sx, sy));
    this.bvx += (-this.bx * 240 - this.bvx * 14) * dt; this.bvy += (-this.by * 240 - this.bvy * 14) * dt; this.bx = Math.max(-1, Math.min(1, this.bx + this.bvx * dt)); this.by = Math.max(-1, Math.min(1, this.by + this.bvy * dt));
    this.fx0 = f.x; this.fy0 = f.y; const heiss = Math.max(this.rk, 0.55 * Math.max(0, f.lad - 0.55) / 0.45); // kurz vorher glüht der Kern schon vor
    const breathe = 1 + this.weich * 0.012 * Math.sin(t * 1.3);
    const k = this.zoomT;
    const grow = k < 1 ? 0.27 + (1 - 0.27) * Math.min(1, k * 1.25) ** 1.5 : 1; // startet so groß, wie er eben noch war
    const cr = f.r * (1 + this.pulse * (0.05 + 0.1 * this.weich)) * breathe; // federt sichtbar, bleibt aber immer groß
    const place = (c: CoreView, s: number): void => { c.position.set(f.x + this.bx * f.r * 0.16, f.y + this.by * f.r * 0.16, 0); c.rotation.z = a; c.scale.set(s * st, s / Math.sqrt(st), s / Math.sqrt(st)); c.shape.rotation.z = -a + (c.shape.userData.z ?? 0); };
    const alt = !!this.oldCore && k < 0.09; this.core.visible = !alt; place(this.core, cr * grow); // Tausch im Lichtblitz: nie stecken alter und neuer Kern ineinander
     this.tobe(f, dt, grow); this.core.glut = heiss; this.core.rolle(f.vx, f.vy, dt); this.core.update(t, dt, energy + 0.6 * this.rk);
    if (this.oldCore) {
      if (alt) { place(this.oldCore, cr * grow); this.oldCore.glut = k / 0.09; this.oldCore.update(t, dt, 1); }
      else { this.scene.remove(this.oldCore); this.oldCore.free(); this.oldCore = null; this.boom = 1; const R = cr * grow; for (let i = 0; i < 16; i++) { const b = i * 0.785 + Math.random() * 0.5, v = R * (1 + 2.6 * Math.random()); this.items.staub.puff(f.x + Math.cos(b) * R * 0.7, f.y + Math.sin(b) * R * 0.7, Math.cos(b) * v, Math.sin(b) * v, R * 0.55, 0.9 + 0.6 * Math.random(), this.wucht[0], 0.55); } }
    }
    U.uCore.value.set(f.x, f.y, 0.4); U.uCorePow.value = 0.7 + energy * 0.7 + this.core.hit * 0.4 + 1.5 * this.rk + (this.flashOn ? 1.4 : 0.2) * this.boom;
    const gl = 0.4; this.items.shrinkPast(k, f.x, f.y);
    this.coreGlow.begin();
    this.coreGlow.put(f.x, f.y, -0.6, cr * grow * (2.6 + energy * 0.7), this.cB, (0.3 + 0.25 * energy + this.pulse) * gl * (q.bloom ? 0.6 : 1));
    this.coreGlow.put(f.x, f.y, -0.5, cr * grow * 1.6, this.cC, (0.25 + 0.25 * this.core.hit) * gl * (q.bloom ? 0.5 : 1));
    if (heiss > 0.02 || this.boom > 0) this.coreGlow.put(f.x, f.y, -0.55, cr * grow * (1.9 + 0.5 * this.rk + 1.6 * this.boom), this.heissF, 0.3 * heiss + (this.flashOn ? 0.4 : 0.2) * this.boom);
    this.coreGlow.end();
    const R = f.reachR(p); this.vortex.position.set(f.x, f.y, -0.3); this.vortex.scale.setScalar(R * grow);
    this.phase += dt * (0.9 + energy * 3.2 + f.swing); this.vortex.u.p!.value += (Math.min(1, 0.25 + f.swing * 0.35 + energy * 0.5) - this.vortex.u.p!.value) * Math.min(1, dt * 5); this.vortex.u.ph!.value = this.phase; this.vortex.u.core!.value = f.r / R;
    this.arc.visible = p.ring && k >= 1; if (this.arc.visible) { this.arc.position.set(f.x, f.y, 0.1); this.arc.scale.setScalar(f.ringR(p)); this.arc.rotation.z = f.ringA; this.arc.u.c.value.copy(this.cC); this.arc.u.h.value = energy * 0.5; }
    this.umlauf.visible = this.stageN >= 0; this.umlauf.update(f, dt, grow * (k < 1 ? Math.min(1, k * 1.4) : 1), Math.min(1, 0.5 + 0.075 * this.stageN), energy);
    // Spur
    this.trail += dt * (6 + sp * 5) * Q[this.quality].parts;
    while (this.trail > 1) { this.trail -= 2.5; const b = Math.random() * 6.28; this.parts.emit(f.x + Math.cos(b) * f.r * 0.6 * grow, f.y + Math.sin(b) * f.r * 0.6 * grow, -0.2, -f.vx * 0.12 + (Math.random() - 0.5) * 0.7, -f.vy * 0.12 + (Math.random() - 0.5) * 0.7, 0, 0.6 + Math.random() * 0.7, (0.05 + 0.06 * Math.random()) * (0.6 + sp * 0.12) * grow, Math.random() < 0.5 ? this.heissF : this.hellF); }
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
    this.items.update(f, t, z, dt);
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
