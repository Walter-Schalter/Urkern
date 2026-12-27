import { Sound } from './audio/sound';
import { Field, FieldEvent } from './core/field';
import { Game, GameEvent } from './core/game';
import { D, D0, fmt, fmtTime } from './core/num';
import { Rng } from './core/rng';
import { deserialize, elapsed, serialize } from './core/save';
import { newState, State } from './core/state';
import { stage } from './core/data/stages';
import { persist, readSlot, takeLock, waitLock, writeCopy, writeMain } from './platform/storage';
import { Quality, View } from './render/view';
import { h } from './ui/dom';
import { Hud } from './ui/hud';
import { copies, openSettings } from './ui/settings';
import { current, sheet } from './ui/sheet';

const STICK = 58;

export class App {
  game!: Game; field!: Field; view: View; hud: Hud; sound = new Sound();
  readonly ui = document.getElementById('ui')!;
  private input = { on: false, dx: 0, dy: 0 };
  private ptr: { id: number; ax: number; ay: number; x: number; y: number; t: number; moved: number } | null = null;
  private lastTap = 0; private last = 0; private saveT = 0; private slow = 0; private running = false; private canSave = false;
  private energy = 0; private idleT = 0; private vibeT = 0;
  private autoQ: Quality = 'mittel'; private ft = 0; private fn = 0; private slowRuns = 0; private skip = false;
  /** für Tests: Zeitversatz der Wanduhr */
  offset = 0;

  constructor() {
    const canvas = document.getElementById('welt') as HTMLCanvasElement;
    this.view = new View(canvas);
    this.hud = new Hud(this.ui, () => { this.sound.tap(); openSettings(this); });
    this.bind(canvas);
    addEventListener('resize', () => this.view.resize());
  }
  stageLg(n: number): number { return stage(n).lg; }
  now(): number { return Date.now() + this.offset; }

  async boot(): Promise<void> {
    const free = await takeLock(() => { /* nur Hinweis, Speichern läuft weiter */ });
    if (!free) {
      const s = sheet(this.ui, 'fenster', 'Urkern läuft schon', { noX: true });
      s.body.append(h('p', null, 'Das Spiel ist in einem anderen Fenster offen. Schließ es dort, dann geht es hier von selbst weiter.'));
      await waitLock(); s.close();
    }
    let text: string | undefined; let ok = true;
    try { text = (await readSlot('aktuell'))?.text; } catch { ok = false; }
    let st: State | null = null;
    if (text) {
      try { st = deserialize(text); } catch {
        await writeCopy('kaputt-' + this.now(), text, this.now(), 'Nicht lesbar').catch(() => undefined);
        this.begin(newState(this.now(), this.now() & 0x7fffffff)); this.canSave = false; void copies(this, true); return;
      }
    }
    this.begin(st ?? newState(this.now(), (Math.random() * 2 ** 31) | 0)); this.canSave = ok;
    if (!ok) this.hud.tip('Speichern gesperrt', 'Dieser Browser erlaubt gerade kein Speichern. Sichere über die Einstellungen.');
    void persist();
  }
  freshStart(): void { this.begin(newState(this.now(), (Math.random() * 2 ** 31) | 0)); this.canSave = true; void this.save(); }

  /** Spiel mit einem Zustand starten */
  private begin(s: State): void {
    this.game = new Game(s); this.field = new Field(new Rng(this.game.rng.next() * 2 ** 32));
    this.applySettings();
    const away = elapsed(s.seen, this.now()); s.seen = this.now();
    const from = s.stage; const rep = this.game.offline(away); this.game.drain();
    this.view.resize(); this.field.halfW = this.view.halfW; this.field.halfH = this.view.halfH;
    this.showStage(s.stage); this.field.r = 0.5; this.field.populate(this.game.fieldParams());
    if (away > 60) this.welcome(rep.sec, rep.matter, from, s.stage);
    this.idleT = s.stats.eaten < 5 ? 9 : 0;
    if (!this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame(this.frame); }
  }
  private showStage(n: number): void { this.view.setStage(n, false); this.hud.theme(n); this.sound.setStage(n); }

  // ---- Speichern
  saveText(): string { const s = this.game.s; s.seen = this.now(); s.rng = this.game.rng.s; return serialize(s); }
  async save(): Promise<void> { if (!this.canSave) return; try { await writeMain(this.saveText(), this.now()); } catch { /* nächster Versuch in 10 s */ } }
  describe(text: string): string { const s = deserialize(text); return `${stage(s.stage).name} · ${fmt(s.matter)} Materie · ${fmtTime(s.tActive)} gespielt`; }
  async importText(text: string): Promise<void> {
    const s = deserialize(text);
    if (this.canSave) await writeCopy('vor-import', this.saveText(), this.now(), 'Vor dem Laden').catch(() => undefined);
    s.seen = Math.min(s.seen, this.now()); this.begin(s); this.canSave = true; await this.save();
  }
  applySettings(): void {
    const s = this.game.s.set; this.sound.volume(s.sound, s.music); this.view.shakeOn = s.shake; this.view.flashOn = s.flash;
    const q = s.gfx === 'auto' ? this.autoQ : s.gfx; if (q !== this.view.quality) this.view.setQuality(q);
  }

  // ---- Eingabe: schwebender Stick
  private bind(c: HTMLCanvasElement): void {
    c.addEventListener('pointerdown', (e) => {
      this.sound.start(); if (this.ptr) return; e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch { /* künstliche Zeiger */ }
      this.ptr = { id: e.pointerId, ax: e.clientX, ay: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 }; this.stick();
    });
    c.addEventListener('pointermove', (e) => { const p = this.ptr; if (!p || p.id !== e.pointerId) return; p.moved += Math.hypot(e.clientX - p.x, e.clientY - p.y); p.x = e.clientX; p.y = e.clientY; this.stick(); });
    const end = (e: PointerEvent): void => {
      const p = this.ptr; if (!p || p.id !== e.pointerId) return; const n = performance.now();
      if (n - p.t < 230 && p.moved < 16) { if (n - this.lastTap < 340) { this.dash(); this.lastTap = 0; } else this.lastTap = n; }
      this.ptr = null; this.stick();
    };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    const keys = new Set<string>(); const K: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], a: [-1, 0], d: [1, 0], w: [0, 1], s: [0, -1] };
    const upd = (): void => { let x = 0, y = 0; for (const k of keys) { x += K[k]![0]; y += K[k]![1]; } this.input = { on: keys.size > 0, dx: x, dy: y }; };
    addEventListener('keydown', (e) => { if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return; if (K[e.key]) { this.sound.start(); keys.add(e.key); upd(); } if (e.key === ' ' && !e.repeat && e.target === document.body) this.dash(); });
    addEventListener('keyup', (e) => { if (keys.delete(e.key)) upd(); });
    addEventListener('blur', () => { keys.clear(); this.ptr = null; this.stick(); });
    document.addEventListener('visibilitychange', () => {
      if (!this.game) return;
      if (document.hidden) { void this.save(); this.sound.pause(); this.ptr = null; this.stick(); }
      else { this.sound.resume(); this.comeBack(); }
    });
    addEventListener('pagehide', () => { if (this.game) void this.save(); });
  }
  private stick(): void {
    const p = this.ptr; if (!p) { this.input = { on: false, dx: 0, dy: 0 }; this.hud?.stick(false); return; }
    let dx = p.x - p.ax, dy = p.y - p.ay; const m = Math.hypot(dx, dy);
    if (m > STICK) { p.ax = p.x - (dx / m) * STICK; p.ay = p.y - (dy / m) * STICK; dx = p.x - p.ax; dy = p.y - p.ay; } // Anker wandert mit
    // kleine Wege reagieren schon deutlich
    const k = Math.min(1, m / STICK), f = m > 3 ? Math.pow(k, 0.7) / Math.max(m, 1) * (m > STICK ? m / STICK : 1) : 0;
    this.input = { on: true, dx: dx * f, dy: -dy * f }; this.hud.stick(true, p.ax, p.ay, dx, dy);
  }
  private dash(): void { if (this.field.dash(this.game.fieldParams())) this.handle(this.field.events.splice(0)); }

  /** Rückkehr aus dem Hintergrund */
  private comeBack(): void {
    const s = this.game.s, away = elapsed(s.seen, this.now()); s.seen = this.now(); this.last = performance.now();
    if (away < 5) return;
    const from = s.stage, rep = this.game.offline(away); this.game.drain();
    if (s.stage > from) { this.showStage(from); }
    if (away > 60) this.welcome(rep.sec, rep.matter, from, s.stage); else if (s.stage > from) this.ascend(s.stage, true);
  }
  private welcome(sec: number, matter: D, from: number, to: number): void {
    if (to > from) this.showStage(from);
    if (matter.lte(D0)) { if (to > from) this.showStage(to); return; }
    const sh = sheet(this.ui, 'rueckkehr', 'Schön, dass du da bist', { onClose: () => { if (to > from) this.ascend(this.game.s.stage, true); } });
    sh.body.append(h('div.mitte', { style: 'display:grid;gap:8px;padding:6px 0 18px' }, h('span.leise', null, `Du warst ${fmtTime(sec)} weg. Dein Kern ist weitergetrieben.`), h('div.gross', null, '+' + fmt(matter)), h('span', null, 'Materie eingesammelt'),
      to > from ? h('span', { style: 'color:var(--a)' }, `Und du bist gewachsen: ${stage(to).name}`) : null), h('button.knopf.stark', { style: 'width:100%', onclick: () => sh.close() }, 'Weiter wachsen'));
  }

  // ---- Reaktionen
  private vibe(ms: number | number[]): void { const n = performance.now(); if (!this.game.s.set.vibe || n < this.vibeT) return; this.vibeT = n + 90; try { navigator.vibrate?.(ms); } catch { /* egal */ } }
  private handle(ev: FieldEvent[]): void {
    const g = this.game, f = this.field;
    for (const e of ev) {
      this.view.fx(e, f, this.energy);
      if (e.t === 'absorb') {
        const st = g.s.stats; st.eaten++; st.bestSerie = Math.max(st.bestSerie, f.serieN); if (e.it.sp === 'funkel') st.funkel++;
        const got = g.gain(e.units), big = e.it.k + (e.it.sp ? 2 : 0);
        const [sx, sy] = this.view.screen(e.it.x, e.it.y);
        this.sound.absorb(f.serieN, e.it.k, sx / innerWidth * 1.4 - 0.7, e.it.sp === 'funkel');
        if (big >= 2) { this.hud.gain(sx, sy - 46, '+' + fmt(got.matter), Math.min(2, big - 2)); this.vibe(big >= 3 ? 16 : 8); }
      } else if (e.t === 'bounce') { this.sound.bounce(e.force); this.vibe(12); }
      else if (e.t === 'crack') { this.sound.bounce(3, true); this.vibe(18); }
      else if (e.t === 'break') { this.sound.shatter(); this.vibe([20, 30, 30]); }
      else if (e.t === 'dash') this.sound.dash();
      else if (e.t === 'eruption') { this.sound.eruption(); this.vibe([30, 40, 60]); }
    }
    this.react(g.drain());
  }
  private react(ev: GameEvent[]): void {
    let to = -1;
    for (const e of ev) {
      if (e.t === 'stage') to = e.to;
      else if (e.t === 'rank') { this.view.celebrate(this.field, 0.25); this.sound.rank(); this.vibe(25); }
    }
    if (to >= 0) this.ascend(to, false);
  }
  /** Der große Moment: herauszoomen */
  private ascend(n: number, quiet: boolean): void {
    const s = this.game.s, dur = s.set.short ? 1.2 : 2.4;
    this.view.celebrate(this.field, 1); this.sound.stageUp(); this.sound.setStage(n); if (s.set.flash) this.hud.blitz(0.35);
    this.field.zoomOut(this.game.fieldParams()); this.view.setStage(n, true, dur); this.hud.theme(n); this.hud.stageUp(n, dur + 1.4); this.slow = dur * 0.55; this.vibe([40, 60, 90]);
    const d = stage(n), key = 'stufe' + n;
    if (!s.tips.includes(key)) { s.tips.push(key); setTimeout(() => this.hud.tip(d.neu, d.neuText), (dur + (quiet ? 1 : 0.6)) * 1000); }
    void this.save();
  }

  private frame = (ts: number): void => {
    requestAnimationFrame(this.frame);
    if (document.hidden) return;
    if (this.view.quality === 'akku') { this.skip = !this.skip; if (this.skip) return; }
    let dt = (ts - this.last) / 1000; this.last = ts;
    if (dt <= 0) return;
    if (dt > 2) { this.comeBack(); dt = 0.016; }
    this.measure(dt); dt = Math.min(dt, 0.1);
    this.step(dt);
  };
  /** Ein Bild: Logik in festen Teilschritten, dann zeichnen */
  step(dt: number): void {
    const g = this.game, f = this.field, open = current() !== null;
    this.view.covered = open;
    const p = g.fieldParams(); this.slow = Math.max(0, this.slow - dt);
    const ts = this.slow > 0 ? 0.3 : 1;
    const inp = open ? { on: false, dx: 0, dy: 0 } : this.input;
    let left = dt * ts; while (left > 1e-5) { const s = Math.min(left, 1 / 40); this.handle(f.step(s, inp, p).slice()); left -= s; }
    g.tick(dt, f.swing); this.react(g.drain());
    this.energy += (Math.min(1, f.heat / 60) - this.energy) * Math.min(1, dt * 3); this.sound.energy = this.energy;
    this.view.render(f, p, dt, this.energy); this.hud.update(g, dt, f.heat, f.serieBonus(p));
    if (inp.on) { this.idleT = Math.min(this.idleT, 0); } else this.idleT += dt;
    this.hud.finger(!open && ((g.s.stats.eaten < 12 && this.idleT > 1.2) || (g.s.tActive < 60 && this.idleT > 12)));
    this.saveT += dt; if (this.saveT > 10) { this.saveT = 0; void this.save(); }
  }
  private measure(dt: number): void {
    if (this.game.s.set.gfx !== 'auto' || dt > 0.5) return;
    this.ft += dt; if (++this.fn < 90) return;
    const avg = this.ft / this.fn; this.ft = this.fn = 0;
    if (avg > 1 / 44) { if (++this.slowRuns >= 2) { this.slowRuns = 0; if (this.autoQ !== 'niedrig') { this.autoQ = this.autoQ === 'hoch' ? 'mittel' : 'niedrig'; this.applySettings(); } } } else this.slowRuns = 0;
  }
}
