import { Sound } from './audio/sound';
import { Field, FieldEvent, RAUSCH } from './core/field';
import { Game, GameEvent, type OfflineReport } from './core/game';
import { D, D0, fmt, fmtTime } from './core/num';
import { Rng } from './core/rng';
import { deserialize, elapsed, serialize } from './core/save';
import { newState, State } from './core/state';
import { stage } from './core/data/stages';
import { persist, readSlot, takeLock, waitLock, writeCopy, writeImportCopy, writeMain } from './platform/storage';
import { Quality, View } from './render/view';
import { css, h, txt } from './ui/dom';
import { Hud } from './ui/hud';
import { copies, openSettings } from './ui/settings';
import { openSkills } from './ui/skills';
import { kachel, openFund } from './ui/fund';
import { openWelten } from './ui/welten';
import { openSterne } from './ui/sterne';
import { knallFilm, openUrknall } from './ui/urknall';
import { MUT, NEBEL, SELTEN } from './core/data/welt';
import { WELT } from './core/data/welten';
import { bildWuchs, ablegen, type Fund, staerke, wunschname } from './core/welten';
import { advice } from './core/goal';
import { current, sheet } from './ui/sheet';

const STICK = 58;

export class App {
  game!: Game; field!: Field; view: View; hud: Hud; sound = new Sound();
  readonly ui = document.getElementById('ui')!;
  private input = { on: false, dx: 0, dy: 0 };
  private ptr: { id: number; ax: number; ay: number; x: number; y: number; t: number; moved: number } | null = null;
  private lastTap = 0; private last = 0; private saveT = 0; private slow = 0; private running = false; private canSave = false;
  /** Erst nach dem ersten Antippen darf der Browser Ton und Vibration */
  started = false; private smallV = 0; private sumT = 0; private sum: D = D0;
  private energy = 0; private idleT = 0; private vibeT = 0;
  private autoQ: Quality = 'mittel'; private ft = 0; private fn = 0; private slowRuns = 0;
  /** für Tests: Zeitversatz der Wanduhr */
  offset = 0;

  constructor() {
    const canvas = document.getElementById('welt') as HTMLCanvasElement;
    this.view = new View(canvas);
    this.hud = new Hud(this.ui, () => { this.sound.tap(); openSettings(this); });
    this.hud.onGlut(() => this.erupt());
    this.hud.nav([
      { id: 'skills', icon: 'skill', label: 'Skilltree', open: () => openSkills(this), show: () => this.game.s.stage >= 1, glow: () => { const c = this.game.cheapest(); return !!c && this.game.skillState(c) === 'kaufbar'; } },
      { id: 'welten', icon: 'welt', label: 'Welten', open: () => openWelten(this, this.game.nebelZahl > 0 ? 'nebel' : 'umlauf'), show: () => this.game.s.bestStage >= 3, glow: () => this.game.nebelZahl > 0 || this.besserDa(), count: () => this.game.nebelZahl },
      { id: 'sterne', icon: 'stern2', label: 'Sterne', open: () => openSterne(this), show: () => this.game.s.urknalle > 0, glow: () => { const k = this.game.naechsterStern(); return !!k && this.game.sternState(k) === 'kaufbar'; } },
      { id: 'urknall', icon: 'knall', label: 'Urknall', open: () => openUrknall(this), show: () => this.game.s.bestStage >= 7, glow: () => this.game.urRat() },
    ], () => { this.sound.tap(); });
    try { const [q, t] = (localStorage.getItem('urkern-grafik') ?? '').split(' '); if (q === 'niedrig' && Date.now() - Number(t) < 6048e5) this.autoQ = q; } catch { /* egal */ }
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
        this.begin(newState(this.now(), this.now() & 0x7fffffff)); this.canSave = false; this.rescue = true; void copies(this, true); return;
      }
    }
    this.begin(st ?? newState(this.now(), (Math.random() * 2 ** 31) | 0)); this.canSave = ok;
    if (!ok) this.hud.tip('Speichern gesperrt', 'Dieser Browser erlaubt gerade kein Speichern. Sichere über die Einstellungen.');
    void persist();
  }
  /** läuft in jedem Bild: Fund-Animationen und Krachen */
  film: ((dt: number) => void) | null = null;
  famCol(w: string): string { return WELT[w]?.fam.col ?? '#8a9aff'; }
  private besserS = -1; private besserB = false;
  private besserDa(): boolean { const g = this.game; if (this.besserS !== g.stand) { this.besserS = g.stand; this.besserB = g.besser(); } return this.besserB; }
  private umlaufS = -1;
  /** Umlauf im Bild an den Stand angleichen, die stärksten zuerst */
  umlaufNeu(): void {
    const s = this.game.s; this.umlaufS = this.game.stand; const l = s.umlauf.map((i) => s.welten.find((x) => x.i === i)!).filter(Boolean).sort((a, b) => staerke(b) - staerke(a));
    this.view.umlauf.set(l.map((x) => ({ w: x.w, g: x.g, m: x.m, k: bildWuchs(x), col: x.m.length ? MUT[x.m[0]!]!.col : SELTEN[WELT[x.w]?.selten ?? 0]!.col })));
  }
  /** Gefangener Weltkeim: kurzer Hinweis mit Bild, sehr Seltenes bekommt die große Bühne */
  /** Hinter einem Menü gefangene Keime warten, bis man wieder hinsieht; bis dahin zählen sie als treibend und gehen nie verloren */
  private keime = 0;
  private birg(): void { this.keime = 0; this.game.bergen(); }
  private keimGefangen(): void { if (current()) { this.keime++; return; } this.game.gefangen(3); const f = this.game.keim(); this.zeigFund(f, f.neuW ? 'Neue Welt gefangen' : 'Welt gefangen'); }
  /** Fund nebenbei: kleine Karte, sehr Seltenes bekommt die große Bühne */
  private zeigFund(f: Fund, titel: string): void { if (f.stufe >= 3) { let da: Fund | null = f; openFund(this, () => { const x = da; da = null; return x; }, 1, () => 0, false, () => void this.save()); return; } this.sound.fundWelt(WELT[f.w]!.selten); if (f.m.length) this.sound.mutation(f.m[0]!); this.vibe([20, 30, 30]); this.hud.fund(kachel(this, f.w, { g: f.g, m: f.m }), wunschname(f), titel, SELTEN[WELT[f.w]!.selten]!.col); }
  /** nur für Bilder und Tests: einen bestimmten Fund zeigen */
  probe(w: string, g: number, m: number[]): void { let da: Fund | null = ablegen(this.game.s, { w, g, m }); openFund(this, () => { const x = da; da = null; return x; }, 0, () => 0); }
  /** offenes Menü auffrischen */
  panelUpdate: (() => void) | null = null; private panelT = 0;
  vibePub(ms: number): void { this.vibe(ms); }
  /** Nach Käufen antwortet der Kern, sobald man ihn wieder sieht */
  coreAnswer(): void { this.view.goldFx(this.field); this.sound.rank(); this.vibe(20); }
  private rescue = false;
  /** Kurzes Anhalten, wenn etwas Großes einschlägt */
  private stop = 0; private stopT = 0;
  /** Nur für seltene große Momente und nie zweimal kurz hintereinander: Bei Dauerserie fühlt sich jedes Anhalten wie Hakeln an */
  private bremse(): void { const n = performance.now(); if (n < this.stopT) return; this.stopT = n + 8000; this.stop = 0.05; }
  /** Rettung bleibt offen, bis ein Stand geladen oder bewusst neu begonnen wurde */
  rescueAgain(): void { if (this.rescue) setTimeout(() => { if (this.rescue && !current()) void copies(this, true); }, 60); }
  freshStart(): void { this.rescue = false; this.begin(newState(this.now(), (Math.random() * 2 ** 31) | 0)); this.canSave = true; void this.save(); }

  /** Spiel mit einem Zustand starten */
  private begin(s: State): void {
    this.ruhBis = performance.now() + 5000; this.game = new Game(s); this.birg(); this.besserS = this.umlaufS = -1; this.field = new Field(new Rng(this.game.rng.next() * 2 ** 32));
    this.field.lad = Math.max(0, Math.min(1, s.rausch.lad || 0)); this.applySettings();
    const away = elapsed(s.seen, this.now()); s.seen = this.now();
    const rep = this.game.offline(away); this.game.drain();
    this.view.resize(); this.field.halfW = this.view.halfW; this.field.halfH = this.view.halfH;
    this.showStage(s.stage); this.field.r = 0.9; this.field.populate(this.game.fieldParams()); this.field.bringe(s.rausch.brocken); this.auftakt();
    if (away > 60) this.welcome(rep);
    this.idleT = s.stats.eaten < 5 ? 9 : 0;
    if (!this.running) { this.view.aufwaermen(); this.running = true; this.hud.title(!current()); this.started = current() !== null; this.last = performance.now(); requestAnimationFrame(this.frame); }
  }
  /** Stern „Auftakt“: Die Serie ist schon halb geladen */
  private auftakt(): void { if (this.game.hat('d2')) this.field.heat = Math.max(this.field.heat, 24); }
  /** Urknall zünden. Der neue Stand gilt sofort und wird gespeichert, der Film zeigt nur, was geschehen ist. */
  knall(mit?: number[], allein = false): void {
    const g = this.game, alt = g.s.stage, r = g.urknall(mit); if (!r) return; g.drain(); this.keime = 0; this.field.items = this.field.items.filter((i) => i.sp !== 'nebel' && i.sp !== 'welt'); /* schon geborgen */ this.warte = -1; { const f = this.field; f.lad = f.restLad(); f.rauschT = 0; this.sound.rausch(0); } void this.save();
    knallFilm(this, alt, { gewinn: fmt(r.gewinn), faktor: r.faktor }, g.s.set.short || allein, () => {
      const s = this.game.s, f = this.field, gold = f.gejagt(); f.items.length = 0; f.serieN = 0; f.rauschT = 0; f.tief = 0; f.heat = 0; f.heatMax = 0; f.charge = 0; f.r = 0.9; /* der Goldbrocken kommt mit */ this.view.neuAnfang(s.stage, 1.7); this.hud.theme(s.stage); this.sound.setStage(s.stage); f.populate(g.fieldParams()); f.bringe(gold); this.auftakt(); this.umlaufNeu(); this.view.celebrate(f, 0.6);
      if (s.urknalle === 1) { this.hud.tip('Ein neuer Himmel', 'Unter „Sterne“ gibst du Urkraft für Fähigkeiten aus, die für immer bleiben.'); }
      void this.save();
    });
  }
  /** nächste bekannte Stufe, die auf das Ende des laufenden Zooms wartet */
  private warte = -1; private warteNeu = false; private warteT = 0;
  private showStage(n: number): void { this.warte = -1; this.warteNeu = false; this.view.setStage(n, false); this.hud.theme(n); this.sound.setStage(n); }

  // ---- Speichern
  saveText(): string { const s = this.game.s, f = this.field; s.rausch.lad = f.restLad(); s.rausch.brocken = f.gejagt(); /* mitten im Rausch gespeichert: der Rest kommt als Ladung wieder */ s.seen = this.now(); s.rng = this.game.rng.s; return serialize(s); }
  async save(): Promise<void> { if (!this.canSave) return; try { await writeMain(this.saveText(), this.now()); this.fails = 0; } catch { if (++this.fails === 3) this.hud.tip('Speichern klappt gerade nicht', 'Sichere deinen Stand in den Einstellungen als Datei.'); } }
  private fails = 0;
  describe(text: string): string { const s = deserialize(text); return `${stage(s.stage).name} · ${fmt(s.matter)} Materie · ${fmtTime(s.tActive)} gespielt`; }
  async importText(text: string): Promise<void> {
    const s = deserialize(text);
    if (this.canSave) await writeImportCopy(this.saveText(), this.now()).catch(() => undefined);
    s.seen = Math.min(s.seen, this.now()); this.rescue = false; this.begin(s); this.canSave = true; await this.save();
  }
  applySettings(): void {
    const s = this.game.s.set; this.sound.volume(s.sound, s.music); this.view.shakeOn = s.shake; this.view.flashOn = s.flash;
    const q = s.gfx === 'auto' ? this.autoQ : s.gfx; if (q !== this.view.quality) this.view.setQuality(q);
  }

  // ---- Eingabe: schwebender Stick
  private bind(c: HTMLCanvasElement): void {
    c.addEventListener('pointerdown', (e) => {
      this.sound.start(); if (this.ptr || !this.started) return; e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch { /* künstliche Zeiger */ }
      this.ptr = { id: e.pointerId, ax: e.clientX, ay: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 }; this.stick();
    });
    c.addEventListener('pointermove', (e) => { const p = this.ptr; if (!p || p.id !== e.pointerId) return; p.moved += Math.hypot(e.clientX - p.x, e.clientY - p.y); p.x = e.clientX; p.y = e.clientY; this.stick(); });
    const end = (e: PointerEvent): void => {
      this.sound.start(); if (!this.started && this.game) { this.started = true; this.hud.title(false); this.sound.rank(); return; }
      const p = this.ptr; if (!p || p.id !== e.pointerId) return; const n = performance.now();
      if (n - p.t < 230 && p.moved < 16) { if (n - this.lastTap < 340) { this.dash(); this.lastTap = 0; } else this.lastTap = n; }
      this.ptr = null; this.stick();
    };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    const keys = new Set<string>(); const K: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], a: [-1, 0], d: [1, 0], w: [0, 1], s: [0, -1] };
    const upd = (): void => { let x = 0, y = 0; for (const k of keys) { x += K[k]![0]; y += K[k]![1]; } this.input = { on: keys.size > 0, dx: x, dy: y }; };
    addEventListener('keydown', (e) => { if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return; if (K[e.key] && this.game) { this.sound.start(); if (!this.started) { this.started = true; this.hud.title(false); } keys.add(e.key); upd(); } if (e.key === ' ' && !e.repeat && e.target === document.body) this.dash(); if (e.key === 'e' && !e.repeat && this.game) this.erupt(); });
    addEventListener('keyup', (e) => { if (keys.delete(e.key)) upd(); });
    addEventListener('blur', () => { keys.clear(); this.ptr = null; this.stick(); });
    document.addEventListener('visibilitychange', () => {
      if (!this.game) return;
      if (document.hidden) { this.game.s.seen = this.now(); void this.save(); this.sound.pause(); this.ptr = null; this.stick(); }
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
  private dash(): void { if (this.started && this.field.dash(this.game.fieldParams())) this.handle(this.field.events.splice(0)); }

  private erupt(): void { this.sound.start(); if (!this.started || current()) return; if (this.field.erupt(this.game.fieldParams())) this.handle(this.field.events.splice(0)); else this.sound.tap(); }

  /** Rückkehr aus dem Hintergrund */
  private comeBack(): void {
    if (this.rescue) { this.last = performance.now(); return; } // Platzhalter, noch kein echter Stand
    const s = this.game.s, away = elapsed(s.seen, this.now()); s.seen = this.now(); this.last = performance.now();
    if (away < 5) return;
    const from = s.stage, rep = this.game.offline(away); this.game.drain();
    if (rep.urknalle) this.showStage(s.stage); else if (s.stage > from) this.showStage(from); if (away > 60) this.auftakt();
    if (away > 60) this.welcome(rep); else if (s.stage > from && !rep.urknalle) this.ascend(s.stage, true);
  }
  private welcome(rep: OfflineReport): void {
    const { sec, matter, toStage: to } = rep, from = rep.urknalle ? to : rep.fromStage;
    if (to > from) this.showStage(from);
    const stau = this.game.s.stau.gt(this.game.s.mass.mul(0.02)), wait = stau && this.game.progress() > 0.95;
    if (matter.lte(D0)) { if (to > from) this.showStage(to); return; }
    const sh = sheet(this.ui, 'rueckkehr', 'Schön, dass du da bist', { onClose: () => { if (to > from) this.ascend(this.game.s.stage, true); } });
    const zahl = h('div.gross', null, '+0'), t0 = performance.now();
    const zaehl = (): void => { const k = Math.min(1, (performance.now() - t0) / 1100), e = 1 - (1 - k) ** 3; txt(zahl, '+' + fmt(matter.mul(e))); if (k < 1 && zahl.isConnected) requestAnimationFrame(zaehl); };
    const balken = h('div.balken.fuenf', null, h('i')); css(balken, '--p', to > from ? '0' : rep.fromP.toFixed(3)); setTimeout(() => css(balken, '--p', rep.toP.toFixed(3)), 450);
    this.sound.buy(true);
    sh.body.append(h('div.mitte.heim', null, h('span.leise', null, `Du warst ${fmtTime(sec)} weg. Dein Kern ist weitergetrieben.`), h('div.heimkern', null, zahl, h('span', null, 'Materie eingesammelt')),
      !rep.urknalle && rep.toP > rep.fromP + 0.01 || to > from ? h('div.wuchs', null, h('div.zeile', null, h('b', null, stage(to).name), h('span', null, 'Dein Kern ist gewachsen')), balken) : null,
      rep.urknalle ? h('span', { style: 'color:var(--a)' }, rep.urknalle === 1 ? 'Deine Zündschnur hat einen Urknall gezündet.' : `Deine Zündschnur hat ${rep.urknalle} Urknalle gezündet.`) : null,
      rep.nebel ? h('span', { style: 'color:var(--a)' }, rep.nebel === 1 ? 'Ein Nebel hat sich bei dir gesammelt.' : `${fmt(D0.add(rep.nebel))} Nebel haben sich bei dir gesammelt.`) : null,
      wait ? h('span', { style: 'color:var(--a)' }, `${stage(this.game.s.stage + 1).name} ist zum Greifen nah. Der Aufstieg hat auf dich gewartet.`) : stau ? h('span', { style: 'color:var(--a)' }, 'Dein Kern hat viel Masse angestaut. Sie fließt ein, sobald du weiterspielst.') : null,
      to > from ? h('span', { style: 'color:var(--a)' }, `Und du bist gewachsen: ${stage(to).name}`) : null), h('button.knopf.stark', { style: 'width:100%', onclick: () => sh.close() }, 'Weiter wachsen')); zaehl();
  }

  // ---- Reaktionen
  private vibe(ms: number | number[]): void { const n = performance.now(); if (!this.game.s.set.vibe || n < this.vibeT || navigator.userActivation?.hasBeenActive === false) return; this.vibeT = n + 90; try { navigator.vibrate?.(ms); } catch { /* egal */ } }
  private handle(ev: FieldEvent[]): void {
    const g = this.game, f = this.field;
    for (const e of ev) {
      this.view.fx(e, f, this.energy); const rausch = f.tobt;
      if (e.t === 'absorb' && (e.it.sp === 'nebel' || e.it.sp === 'welt')) { if (e.it.sp === 'welt') this.keimGefangen(); else { g.gefangen(e.it.hits); this.sound.nebel(); this.vibe([15, 25, 20]); this.hud.note(NEBEL[e.it.hits]!.name + ' gefangen'); } if (!rausch) this.bremse(); continue; }
      if (e.t === 'absorb') {
        const st = g.s.stats; st.eaten++; st.bestSerie = Math.max(st.bestSerie, f.serieN); if (e.it.sp === 'funkel') st.funkel++; if (g.hat('d7') && st.eaten % 250 === 0) { g.s.nebel[0]!++; this.sound.nebel(); this.hud.note('Zugabe: ein Nebel'); }
        const got = g.eat(e.units, e.it.sp || (e.it.data === 9 ? 'bruch' : ''), e.schatz, f.swing < 0.3), big = e.it.k + (e.it.sp ? 2 : 0);
        if (e.it.k >= 4 && e.by === 0 && !rausch) this.bremse(); if (rausch) { this.beute = this.beute.add(got.matter); this.hud.beute(fmt(this.beute)); }
        const [sx, sy] = this.view.screen(e.it.x, e.it.y);
        this.sound.absorb(f.serieN, f.heat, e.it.k, sx / innerWidth * 1.4 - 0.7, e.it.sp === 'funkel');
        if (got.gold) { this.view.goldFx(f); this.sound.absorb(f.serieN, f.heat, 1, 0, true); this.hud.gain(sx, sy - 60, '+' + fmt(got.matter), 1.2); }
        else if (big >= 2 && (!rausch || e.it.k >= 4)) { if (!this.hud.gain(sx, sy - 46, '+' + fmt(got.matter), Math.min(2, big - 2))) this.sum = this.sum.add(got.matter); this.vibe(big >= 3 ? 26 : 16); }
        else if (rausch) { if (++this.smallV % 6 === 0) this.vibe(9); }
        else { this.sum = this.sum.add(got.matter); if (++this.smallV % 4 === 0) this.vibe(11); if (performance.now() - this.sumT > 650) { this.sumT = performance.now(); if (this.hud.gain(sx, sy - 40, '+' + fmt(this.sum), 0)) this.sum = D0; } }
      } else if (e.t === 'perle') { if (e.n <= 0) { this.sound.buy(true); this.vibe([15, 25, 15, 25, 30]); this.hud.note('Ganze Schnur!'); } }
      else if (e.t === 'bounce') { this.sound.bounce(e.force); this.vibe(12); if (e.units) { const [x, y] = this.view.screen(e.it.x, e.it.y); const m = g.eat(e.units, '').matter; if (!this.hud.gain(x, y - 30, '+' + fmt(m), 0.6)) this.sum = this.sum.add(m); } }
      else if (e.t === 'crack') { this.sound.bounce(3, true); this.vibe(18); if (e.units) { const [x, y] = this.view.screen(e.it.x, e.it.y); const m = g.eat(e.units, '').matter; if (!this.hud.gain(x, y - 30, '+' + fmt(m), 0.6)) this.sum = this.sum.add(m); } }
      else if (e.t === 'break') { this.sound.shatter(); this.vibe([20, 30, 30]); }
      else if (e.t === 'rausch') { this.beute = D0; g.s.rausch.n++; this.hud.beute('0'); this.sound.rauschAn(); this.vibe([30, 40, 60]); this.lehre('rausch', 'Rausch!', 'Eine lange Serie lädt dich auf. Dann passt alles in dich hinein, sogar Riesen.'); }
      else if (e.t === 'rauschEnde') { this.beute = this.beute.add(g.eat(e.units, 'rausch').matter); this.hud.beute(fmt(this.beute), true); this.sound.rauschKnall(); this.vibe([25, 40, 160]); }
      else if (e.t === 'gold') {
        this.sound.gold(e.n <= 0); this.vibe(e.n <= 0 ? [20, 40, 80] : 30); if (e.n > 0) continue; g.s.rausch.gold++; const m = g.eat(g.goldUnits(), 'rausch').matter, [x, y] = this.view.screen(e.it.x, e.it.y); if (rausch) this.beute = this.beute.add(m); this.hud.gain(x, y - 40, '+' + fmt(m), 2.4);
      } else if (e.t === 'schauer') { this.sound.schauer(); this.hud.note(`${fmt(D0.add(e.n), 0)} am Stück!`); }
      else if (e.t === 'dash') this.sound.dash();
      else if (e.t === 'flut') { this.sound.flut(); this.vibe(14); }
      else if (e.t === 'schnuppe') this.sound.schnuppe(this.view.screen(e.it.x, e.it.y)[0] / innerWidth * 1.4 - 0.7);
      else if (e.t === 'eruption') { this.sound.eruption(); this.vibe([30, 40, 60]); }
    }
    this.react(g.drain());
  }
  private beute: D = D0; private rauschK = 0;
  /** Hinweis genau einmal */
  private lehre(key: string, a: string, b: string): void { const t = this.game.s.tips; if (!t.includes(key)) { t.push(key); this.hud.tip(a, b); } }
  private react(ev: GameEvent[]): void {
    let to = -1, neu = false, zuend = false;
    for (const e of ev) {
      if (e.t === 'stage') { to = e.to; neu ||= e.first; }
      else if (e.t === 'fund') this.zeigFund(e.f, e.f.neuW ? 'Neue Welt' : 'Aus einem Nebel');
      else if (e.t === 'zuendung') zuend = true;
      else if (e.t === 'rank') { this.view.celebrate(this.field, 0.25); this.sound.rank(); this.vibe(25); }
      else if (e.t === 'nebel') { if (this.field.items.filter((i) => i.sp === 'nebel').length < 4) { this.game.treibt(e.art); this.field.spawnSpecial('nebel').hits = e.art; } else this.game.s.nebel[e.art]!++; }
      else if (e.t === 'keim') { if (this.field.items.some((i) => i.sp === 'welt')) this.game.s.nebel[1]!++; else { this.game.treibt(3); this.field.spawnSpecial('welt'); } }
    }
    if (zuend) { if (!current()) this.knall(undefined, true); return; }
    // Bekannte Stufen rasen vorbei, aber jede erst, wenn der letzte Zoom fertig ist
    // und erst, wenn die neue Stufe fertig gebaut ist, sonst stockt der schönste Moment
    if (to >= 0) { if ((!neu && this.view.zooming) || !this.view.bereit(to)) { this.warte = to; this.warteNeu ||= neu; this.warteT = 0; } else this.ascend(to, false, !neu); }
  }
  /** Der große Moment: herauszoomen */
  private ascend(n: number, quiet: boolean, rasch = false): void {
    const s = this.game.s, dur = rasch ? 0.95 : s.set.short ? 1.2 : 2.4; this.warte = -1; this.warteNeu = false;
    this.view.celebrate(this.field, 1); this.sound.stageUp(); this.sound.setStage(n); if (s.set.flash) this.hud.blitz(rasch ? 0.18 : 0.35);
    this.birg(); this.field.zoomOut(this.game.fieldParams()); this.view.setStage(n, true, dur); this.hud.theme(n); this.hud.stageUp(n, dur + 1.4); this.slow = rasch ? 0 : dur * 0.55; this.vibe([40, 60, 90]);
    const d = stage(n), key = 'stufe' + n;
    if (!s.tips.includes(key)) { s.tips.push(key); setTimeout(() => this.hud.tip(d.neu, d.neuText), (dur + (quiet ? 1 : 0.6)) * 1000); }
    void this.save();
  }

  private frame = (ts: number): void => {
    requestAnimationFrame(this.frame);
    if (document.hidden) return;
    if (this.view.quality === 'akku' && ts - this.last < 31) return; // höchstens etwa 30 Bilder, auch auf 120-Hz-Geräten
    let dt = (ts - this.last) / 1000; this.last = ts;
    if (dt <= 0) return;
    if (dt > 2) { this.comeBack(); dt = 0.016; }
    if (!this.rescue) this.game.s.seen = this.now(); // auch ohne Speichern: gespielte Zeit ist keine Abwesenheit
    this.measure(dt); dt = Math.min(dt, 0.1);
    this.step(dt);
  };
  /** Ein Bild: Logik in festen Teilschritten, dann zeichnen */
  step(dt: number): void {
    const g = this.game, f = this.field, open = current() !== null || !this.started; if (!open && this.keime > 0) { this.keime--; this.keimGefangen(); }
    if (this.warte >= 0) {
      if (!this.view.zooming) { this.view.prepare(this.warte); this.warteT += dt; if (this.view.bereit(this.warte) || this.warteT > 3) this.ascend(this.warte, !this.warteNeu, !this.warteNeu); }
    } else if (g.progress() > 0.6) this.view.prepare(g.s.stage + 1);
    this.view.covered = open; this.view.verdeckt = !!current()?.root.classList.contains('voll'); this.film?.(dt); this.hud.versteck(this.view.buehne.an || this.view.urknall.an); if (this.umlaufS !== g.stand && !this.view.buehne.an && !this.view.urknall.an) this.umlaufNeu();
    const p = g.fieldParams(); this.slow = Math.max(0, this.slow - dt);
    const ts = this.stop > 0 ? 0.12 : this.slow > 0 ? 0.3 : 1; this.stop = Math.max(0, this.stop - dt);
    const inp = open ? { on: false, dx: 0, dy: 0 } : this.input;
    g.hold = open; f.pause = open || this.view.zooming; g.rausch = f.rauschT > 0;
    let left = dt * ts; while (left > 1e-5) { const s = Math.min(left, 1 / 40); this.handle(f.step(s, inp, p).slice()); left -= s; }
    g.serie = 1 - Math.exp(-f.heat / 26); g.tick(dt, f.swing); this.react(g.drain());
    this.energy += (Math.min(1, f.heat / 60) - this.energy) * Math.min(1, dt * 3); this.sound.energy = this.energy;
    this.view.render(f, p, dt, this.energy); this.hud.update(g, dt, f.heat, f.serieBonus(p), p.rausch ? f.lad : 0, f.serieN, f.rauschT > 0);
    { const l = f.rauschT > 0 && !open ? 1 : 0; if (l !== this.rauschK || l) this.sound.rausch(l, 1 - f.rauschT / RAUSCH.dauer); this.rauschK = l; if (!open && f.count('brocken') && !g.s.tips.includes('gold')) this.lehre('gold', 'Ein Goldbrocken!', 'Er weicht aus, wird aber müde. Triff ihn dreimal, dann zerplatzt er.'); } this.hud.charge(p.eruption, f.charge);
    this.panelT += dt; if (this.panelT > 0.25) { this.panelT = 0; this.panelUpdate?.(); this.hud.slow(advice(g)); }
    if (inp.on) { this.idleT = Math.min(this.idleT, 0); } else this.idleT += dt;
    this.hud.finger(!open && ((g.s.stats.eaten < 12 && this.idleT > 1.2) || (g.s.tActive < 60 && this.idleT > 12)));
    if (!open && !g.s.tips.includes('stau') && g.s.stau.gt(g.s.mass.mul(0.1))) { g.s.tips.push('stau'); this.hud.tip('Dein Kern holt auf', 'Angestaute Masse fließt ein. Einsaugen macht es schneller.'); }
    this.saveT += dt; if (this.saveT > 10) { this.saveT = 0; void this.save(); }
  }
  private measure(dt: number): void {
    if (this.game.s.set.gfx !== 'auto' || dt > 0.5 || performance.now() < this.ruhBis) return; // der Start selbst zählt nicht
    if (this.view.zooming || current() || this.film) { this.ft = this.fn = this.lang = 0; return; } // Aufstieg und Menüs zählen nicht
    // einzelne lange Bilder: drei in zehn Sekunden reichen, ein Ausrutscher nicht
    if (dt > 0.065) { const n = performance.now(); if (n - this.langT > 10000) { this.langT = n; this.lang = 0; } if (++this.lang >= 3) { this.lang = 0; this.senke(); } return; }
    this.ft += dt; if (++this.fn < 50) return;
    const avg = this.ft / this.fn; this.ft = this.fn = 0;
    if (avg > 1 / 32) this.senke(); else if (avg > 1 / 48) { if (++this.slowRuns >= 2) this.senke(); } else this.slowRuns = 0;
  }
  private lang = 0; private langT = 0; private ruhBis = 0;
  /** Eine Grafikstufe tiefer; gilt eine Woche, damit nicht jeder Start wieder mit Ruckeln beginnt */
  private senke(): void {
    this.slowRuns = 0; if (this.autoQ === 'niedrig') return; this.autoQ = this.autoQ === 'hoch' ? 'mittel' : 'niedrig'; this.applySettings();
    try { localStorage.setItem('urkern-grafik', this.autoQ + ' ' + Date.now()); } catch { /* egal */ }
  }
}
