import { stage } from '../core/data/stages';

const SCALES = [[0, 2, 4, 7, 9], [0, 3, 5, 7, 10], [0, 2, 5, 7, 9]];
/** Akkordfolgen in Halbtönen zum Grundton */
const CHORDS = [[[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 7]], [[0, 3, 7, 10], [-4, 0, 3, 7], [-7, -4, 0, 3], [-2, 2, 5, 10]], [[0, 5, 7, 12], [-2, 2, 5, 9], [-7, -3, 0, 5], [-5, 0, 2, 7]]];

/** Klang und Musik, vollständig erzeugt */
export class Sound {
  private c: AudioContext | null = null;
  private sfx!: GainNode; private mus!: GainNode; private wet!: GainNode; private duck!: GainNode;
  private noise!: AudioBuffer;
  private vs = 0.8; private vm = 0.6;
  private key = 0; private scale = 0; private layer = 0; private st = 0;
  private lastNote = 0; private besT = -9; private voices = 0; private rieseln!: GainNode; private rieselF!: BiquadFilterNode; private dicht = 0; private dichtT = 0;
  private next = 0; private step = 0; private timer = 0; energy = 0;

  /** Erst nach einer Berührung erlaubt */
  start(): void {
    if (this.c) { if (this.c.state === 'suspended' && !document.hidden) void this.c.resume(); return; }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const c = new AC({ latencyHint: 'interactive' }); this.c = c;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.release.value = 0.2; comp.connect(c.destination);
    this.sfx = c.createGain(); this.mus = c.createGain(); this.duck = c.createGain(); this.wet = c.createGain(); this.wet.gain.value = 0.3;
    const rev = c.createConvolver(); const len = c.sampleRate * 2.4, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { const e = Math.pow(1 - i / len, 3); lp += ((Math.random() * 2 - 1) - lp) * (0.25 + 0.5 * e); d[i] = lp * e; } }
    rev.buffer = ir; this.wet.connect(rev); rev.connect(comp);
    this.sfx.connect(comp); this.sfx.connect(this.wet); this.mus.connect(this.duck); this.duck.connect(comp); this.duck.connect(this.wet);
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const n = this.noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    // Dauerrauschen für viele Kleine zugleich: Statt dreißig einzelner Töne schwillt ein weiches Rieseln an
    const rs = c.createBufferSource(); rs.buffer = this.noise; rs.loop = true; this.rieselF = c.createBiquadFilter(); this.rieselF.type = 'lowpass'; this.rieselF.frequency.value = 320; this.rieselF.Q.value = 0.4; this.rieseln = c.createGain(); this.rieseln.gain.value = 0; rs.connect(this.rieselF).connect(this.rieseln).connect(this.sfx); rs.start();
    // Grollen des Rauschs: Rauschen und zwei tiefe Töne laufen stumm mit und werden nur aufgedreht
    const gs = c.createBufferSource(); gs.buffer = this.noise; gs.loop = true; gs.playbackRate.value = 0.6; this.grollF = c.createBiquadFilter(); this.grollF.type = 'lowpass'; this.grollF.frequency.value = 90; this.groll = c.createGain(); this.groll.gain.value = 0; gs.connect(this.grollF).connect(this.groll).connect(this.sfx); gs.start();
    const gt = c.createGain(); gt.gain.value = 0.3; const gl = c.createBiquadFilter(); gl.type = 'lowpass'; gl.frequency.value = 210; for (const f of [43.5, 65.6, 87.4]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(gl); o.start(); } gl.connect(gt).connect(this.groll);
    this.volume(this.vs, this.vm); this.next = c.currentTime + 0.2;
    this.timer = window.setInterval(() => this.schedule(), 90);
  }
  pause(): void { if (this.c?.state === 'running') void this.c.suspend(); }
  resume(): void { if (this.c?.state === 'suspended') void this.c.resume(); }
  stop(): void { clearInterval(this.timer); void this.c?.close(); this.c = null; }
  volume(s: number, m: number): void { this.vs = s; this.vm = m; if (!this.c) return; const t = this.c.currentTime; this.sfx.gain.setTargetAtTime(s * 0.75, t, 0.05); this.mus.gain.setTargetAtTime(m * 0.5, t, 0.2); }
  setStage(n: number): void { const s = stage(n); this.key = s.key; this.scale = s.scale; this.st = n; this.layer = Math.min(6, 1 + n * 0.45); }

  private hz(semi: number): number { return 110 * Math.pow(2, (this.key + semi) / 12); }
  private deg(d: number): number { const S = SCALES[this.scale]!; return S[((d % 5) + 5) % 5]! + 12 * Math.floor(d / 5); }

  private tone(out: AudioNode, f: number, t: number, dur: number, vol: number, type: OscillatorType = 'sine', o: { to?: number; fm?: number; ratio?: number; pan?: number; att?: number; lp?: number } = {}): void {
    const c = this.c!; const m = out === this.mus; if (!m && this.voices > 36) return; // Musik zählt nicht mit, sonst fehlen großen Momenten Töne
    const os = c.createOscillator(), g = c.createGain(); os.type = type; os.frequency.setValueAtTime(f, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + dur * 0.8);
    const att = o.att ?? 0.004;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + att + dur);
    if (o.fm) { const m = c.createOscillator(), mg = c.createGain(); m.frequency.value = f * (o.ratio ?? 2); mg.gain.setValueAtTime(f * o.fm, t); mg.gain.exponentialRampToValueAtTime(0.01, t + dur * 0.5); m.connect(mg).connect(os.frequency); m.start(t); m.stop(t + dur + 0.1); }
    let last: AudioNode = os;
    if (o.lp) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = o.lp; last.connect(l); last = l; }
    last.connect(g); last = g;
    if (o.pan) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); last.connect(p); last = p; }
    last.connect(out); if (!m) this.voices++; os.onended = () => { if (!m) this.voices--; last.disconnect(); };
    os.start(t); os.stop(t + att + dur + 0.05);
  }
  private hiss(t: number, dur: number, vol: number, f0: number, f1: number, q = 1, type: BiquadFilterType = 'bandpass', out: AudioNode = this.sfx): void {
    const c = this.c!; const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.onended = () => { g.disconnect(); }; s.stop(t + dur + 0.05);
  }

  // ---- Welten
  /** Anlauf eines Fundes: Rauschen und Akkord schwellen über dur Sekunden an */
  fundAuf(stufe: number, dur: number): void {
    const c = this.on; if (!c) return; const t = c.currentTime; this.hiss(t, dur, 0.05 + 0.025 * stufe, 260, 1400 + 900 * stufe, 0.8);
    if (stufe >= 4) { this.tone(this.sfx, 41, t, dur * 1.1, 0.4, 'sine', { att: dur * 0.6, to: 33 }); this.tone(this.sfx, 43.4, t, dur * 1.1, 0.28, 'triangle', { att: dur * 0.7, lp: 160 }); for (let i = 0; i < 5; i++) this.tone(this.sfx, this.hz([0, 1, 6, 11, 13][i]! + 12), t + dur * (0.3 + i * 0.12), 1.4, 0.03, 'sine', { att: 0.5, fm: 1.6, ratio: 1.41 }); return; }
    for (let i = 0; i < 2 + stufe * 2; i++) this.tone(this.sfx, this.hz(this.deg(5 + i * 2)), t + (dur * i) / (3 + stufe * 2), dur * 0.5, 0.035 + 0.008 * stufe, 'triangle', { att: dur * 0.25, lp: 1800, pan: (i % 2 ? 1 : -1) * 0.4 });
  }
  /** Größe: je mächtiger, desto tiefer und schwerer */
  fundGroesse(g: number): void { const c = this.on; if (!c) return; const t = c.currentTime, f = [520, 300, 210, 140, 92, 58][g]!; this.tone(this.sfx, f * 1.6, t, 0.25 + 0.16 * g, 0.18 + 0.05 * g, 'sine', { to: f }); if (g > 2) { this.hiss(t, 0.3 + 0.12 * g, 0.12, 900, 90, 0.7, 'lowpass'); this.tone(this.sfx, f / 2, t + 0.03, 0.6 + 0.2 * g, 0.3, 'sine', { to: f / 2.6 }); } if (g === 0) this.tone(this.sfx, 1320, t + 0.07, 0.2, 0.09, 'sine', { to: 1760 }); }
  /** Welt: Akkordbrechung, je seltener desto länger und höher */
  fundWelt(r: number): void { const c = this.on; if (!c) return; const t = c.currentTime, n = 3 + r * 2; for (let i = 0; i < n; i++) { const f = this.hz(this.deg([5, 7, 9, 10, 12, 14, 15, 17, 19, 20, 22, 24, 25, 27, 29][i]!)); this.tone(this.sfx, f > 2200 ? f / 2 : f, t + i * (0.09 - r * 0.004), 0.7 + 0.18 * r, 0.08, 'sine', { att: 0.05, pan: Math.sin(i * 1.9) * 0.5 }); } if (r >= 3) for (const k of [0, 2, 4, 7]) this.tone(this.sfx, this.hz(this.deg(k)), t + 0.1, 1.6 + 0.4 * r, 0.07, 'sawtooth', { att: 0.12, lp: 1100 + 300 * r }); }
  /** jede Mutation hat ihren eigenen Klang */
  mutation(id: number): void {
    const c = this.on; if (!c) return; const t = c.currentTime, S = this.sfx, T = (f: number, d: number, dur: number, v: number, ty: OscillatorType = 'sine', o: Parameters<Sound['tone']>[6] = {}): void => this.tone(S, f, t + d, dur, v, ty, o), h = (d: number): number => this.hz(this.deg(d));
    if (id === 1) [10, 14, 19].forEach((d, i) => T(h(d), i * 0.06, 0.7, 0.11, 'sine', { fm: 2.2, ratio: 3.5 }));
    else if (id === 2) [5, 9, 12, 15].forEach((d, i) => T(h(d), i * 0.09, 1.1, 0.12, 'triangle', { fm: 1.4, ratio: 1.5 }));
    else if (id === 3) for (let i = 0; i < 9; i++) T(1200 + 170 * ((i * 5) % 9), i * 0.045, 0.6, 0.05, 'sine', { fm: 1.2, ratio: 5.1, pan: Math.sin(i * 2) * 0.7 });
    else if (id === 4) for (let i = 0; i < 14; i++) T(h(5 + i), i * 0.05, 0.5, 0.075, 'triangle', { pan: i / 7 - 1 });
    else if (id === 5) { T(110, 0, 3, 0.5, 'sine', { to: 27 }); T(h(0) / 2, 0.05, 3.4, 0.12, 'sawtooth', { att: 0.02, lp: 320, to: h(0) / 4 }); [0, 6, 13, 18].forEach((s, i) => T(this.hz(s + 12), 0.25 + i * 0.16, 2.4, 0.06, 'sine', { fm: 2.6, ratio: 1.41, pan: i % 2 ? 0.6 : -0.6 })); this.hiss(t, 1.8, 0.2, 2600, 50, 0.5, 'lowpass'); }
    else if (id === 6) { this.hiss(t, 0.9, 0.09, 5200, 2400, 3); [12, 17, 21].forEach((d, i) => T(h(d), 0.05 + i * 0.13, 0.9, 0.07, 'sine', { fm: 0.7, ratio: 4 })); }
    else if (id === 7) { T(h(5), 0, 0.12, 0.09, 'square', { lp: 1800 }); T(h(5), 0.17, 0.09, 0.09, 'square', { lp: 1800 }); [5, 9, 12].forEach((d) => T(h(d), 0.3, 1.1, 0.06, 'sawtooth', { lp: 2200 })); }
    else if (id === 8) { this.hiss(t, 1.3, 0.24, 180, 700, 0.6, 'lowpass'); T(70, 0, 1.2, 0.34, 'sine', { to: 44 }); for (let i = 0; i < 6; i++) this.hiss(t + 0.1 + i * 0.13 + (i % 2) * 0.05, 0.05, 0.12, 2400, 900, 2); }
    else if (id === 9) [7, 9, 12, 14, 17, 19].forEach((d, i) => T(h(d), i * 0.11 + (i % 2) * 0.03, 0.9, 0.07, 'sine', { att: 0.03, pan: Math.sin(i * 1.7) * 0.6 }));
    else if (id === 10) [5, 8, 12].forEach((d, i) => { T(h(d) * 1.03, i * 0.12, 1.8, 0.07, 'sine', { att: 0.5, to: h(d) * 0.97, pan: i - 1 }); });
    else if (id === 11) for (let i = 0; i < 11; i++) T([220, 880, 330, 1320, 110, 660][(i * 7) % 6]!, i * 0.045 + (i % 3) * 0.02, 0.045, 0.08, 'square', { lp: 3000, pan: i % 2 ? 0.8 : -0.8 });
    else { [0, 4, 7, 11, 14, 19].forEach((d, i) => T(h(5 + d / 1.5 | 0) * (i % 2 ? 2 : 1), i * 0.14, 2, 0.06, 'sine', { att: 0.08, fm: 0.5, ratio: 1.5, pan: Math.sin(i * 2.4) * 0.8 })); T(h(0), 0, 2.4, 0.12, 'triangle', { att: 0.3 }); }
  }
  /** Musik tritt zurück: Stille vor dem Besonderen */
  still(on: boolean): void { if (this.c) this.duck.gain.setTargetAtTime(on ? 0.04 : 1, this.c.currentTime, on ? 0.25 : 0.9); }
  /** Etwas kracht in eine Welt */
  krach(k: number): void { const c = this.on; if (!c) return; const t = c.currentTime; this.tone(this.sfx, 180 + 20 * k, t, 0.35, 0.26, 'sine', { to: 60 }); this.hiss(t, 0.28, 0.16, 1500, 200, 0.8, 'lowpass'); this.tone(this.sfx, this.hz(this.deg(5 + k)), t + 0.02, 0.5, 0.1, 'triangle', { fm: 1, ratio: 2 }); }
  nebel(): void { const c = this.on; if (!c) return; const t = c.currentTime; this.hiss(t, 0.7, 0.07, 700, 2600, 1.4); [3, 7].forEach((d, i) => this.tone(this.sfx, this.hz(this.deg(d)), t + i * 0.14, 1.2, 0.07, 'sine', { att: 0.08 })); }

  private get on(): AudioContext | null { return this.c && this.c.state === 'running' && this.vs > 0 ? this.c : null; }
  /**
   * Einsaugen: Kleines ist ein weiches, tiefes Plopp. Kommt viel auf einmal, verschmilzt es zu einem Rieseln.
   * Großes schlägt dumpf ein und bröckelt nach. Töne mit Glockenklang gibt es nur bei Besonderem.
   */
  absorb(_n: number, heat: number, k: number, pan: number, special = false): void {
    const c = this.on; if (!c) return; const t = c.currentTime, S = this.sfx;
    this.dicht = Math.min(1, this.dicht * Math.exp(-(t - this.dichtT) * 2.6) + 0.1 + 0.05 * k); this.dichtT = t;
    const g = this.rieseln.gain, laut = 0.16 * Math.max(0, this.dicht - 0.25); g.cancelScheduledValues(t); g.setTargetAtTime(laut, t, 0.05); g.setTargetAtTime(0, t + 0.16, 0.28); this.rieselF.frequency.setTargetAtTime(420 + 800 * this.dicht, t, 0.12);
    if (special && t - this.besT > 1.5) { this.besT = t; [0, 4].forEach((d, i) => this.tone(S, this.hz(this.deg(5 + d)), t + i * 0.12, 1.3, 0.07, 'sine', { att: 0.02, pan: i * 0.4 - 0.2 })); }
    // je dichter, desto seltener ein einzelnes Plopp und desto leiser
    if (k < 2 && t - this.lastNote < 0.075 + 0.13 * this.dicht) return; this.lastNote = t;
    const f = (k ? 205 : 262) * (0.9 + 0.2 * Math.random()) * (1 + Math.min(0.22, heat * 0.004)), v = (k ? 0.24 : 0.17) * (1 - 0.45 * this.dicht);
    if (k < 2) { this.tone(S, f * 1.5, t, 0.1 + 0.03 * k, v, 'triangle', { to: f, att: 0.007, pan, lp: 900 }); this.hiss(t, 0.035, 0.05 * (1 - 0.5 * this.dicht), 900, 500, 0.6); return; }
    const w = Math.min(4, k); this.tone(S, 128 - 14 * w, t, 0.2 + 0.09 * w, 0.24 + 0.05 * w, 'sine', { to: 46 - 3 * w, att: 0.005, pan: pan * 0.5 });
    this.tone(S, 300 - 25 * w, t, 0.12 + 0.03 * w, 0.13, 'triangle', { to: 118, att: 0.004, lp: 1000 }); // auch auf Handylautsprechern hörbar
    this.hiss(t, 0.14 + 0.07 * w, 0.12 + 0.05 * w, 1300, 220, 0.5, 'lowpass');
    for (let i = 0; i < w; i++) this.hiss(t + 0.07 + 0.07 * i + 0.05 * Math.random(), 0.05, 0.05 * (1 - i / 6), 700 + 500 * Math.random(), 260, 0.9);
  }
  bounce(force: number, crack = false): void {
    const c = this.on; if (!c) return; const t = c.currentTime, v = Math.min(0.3, 0.1 + force * 0.03);
    this.tone(this.sfx, 120, t, 0.2, v, 'sine', { to: 58, att: 0.006 }); this.hiss(t, 0.1, v * 0.4, 500, 160, 0.5, 'lowpass');
    if (crack) { this.hiss(t, 0.18, 0.2, 1500, 320, 0.6, 'lowpass'); this.hiss(t + 0.09, 0.08, 0.08, 1100, 400, 0.9); }
  }
  /** Kollaps: Alles wird tiefer, dichter, schneller, und bricht dann ab */
  kollaps(d: number): void {
    const c = this.on; if (!c) return; const t = c.currentTime, S = this.sfx; this.hiss(t, d, 0.5, 160, 5200, 0.6); this.hiss(t + d * 0.4, d * 0.6, 0.35, 5200, 220, 0.8);
    this.tone(S, 46, t, d * 0.8, 0.5, 'sine', { att: d * 0.7, to: 92 }); this.tone(S, 69.5, t, d * 0.8, 0.2, 'sawtooth', { att: d * 0.75, lp: 420, to: 139 });
    for (let i = 0, x = 0, g = d * 0.16; x < d * 0.96 && i < 20; i++, x += g, g *= 0.86) { this.tone(S, this.hz(this.deg(3 + i)), t + x, 0.3, 0.06 + 0.003 * i, 'triangle', { fm: 1, ratio: 2, pan: i % 2 ? 0.6 : -0.6 }); this.tone(S, 62, t + x, 0.2, 0.3, 'sine', { to: 38 }); }
    this.tone(S, 1900, t + d + 0.25, 0.8, 0.018, 'sine', { att: 0.3 });
  }
  /** Der Knall: tiefer Schlag, weiter Donner, dann öffnet sich ein großer Akkord */
  knall(): void {
    const c = this.on; if (!c) return; const t = c.currentTime, S = this.sfx, C = CHORDS[this.scale]![0]!;
    this.tone(S, 130, t, 2.8, 0.9, 'sine', { to: 24 }); this.tone(S, 62, t, 3.6, 0.6, 'triangle', { to: 29, lp: 300 }); this.hiss(t, 0.5, 0.9, 7000, 900, 0.4, 'lowpass'); this.hiss(t + 0.08, 3.6, 0.6, 1300, 60, 0.4, 'lowpass');
    C.forEach((n, i) => { for (const o of [0, 12, 24]) this.tone(S, this.hz(n + o), t + 0.55 + i * 0.07, 3.8, 0.07, o === 24 ? 'sine' : 'sawtooth', { att: 0.5, lp: 900 + o * 40, pan: (i - 1.5) * 0.5 }); });
    for (let i = 0; i < 14; i++) this.tone(S, this.hz(this.deg(12 + ((i * 5) % 13))), t + 1 + i * 0.13, 1.4, 0.05, 'sine', { fm: 1.4, ratio: 3, pan: Math.sin(i * 2.1) * 0.9 });
  }
  /** Ein Stern geht auf */
  stern(gross: boolean): void { const c = this.on; if (!c) return; const t = c.currentTime; [0, 4, 7, 9, 14].slice(0, gross ? 5 : 3).forEach((d, i) => this.tone(this.sfx, this.hz(this.deg(9 + d)), t + i * 0.09, 1.6, 0.1, 'sine', { fm: 1.1, ratio: 3, att: 0.01, pan: (i - 2) * 0.3 })); if (gross) { this.tone(this.sfx, 74, t, 0.9, 0.35, 'sine', { to: 40 }); this.hiss(t, 1.1, 0.12, 1200, 6500, 1.2); } }
  /** Stein bricht: dumpfer Schlag, Knirschen, fallende Brocken */
  shatter(): void { const c = this.on; if (!c) return; const t = c.currentTime; this.tone(this.sfx, 96, t, 0.6, 0.42, 'sine', { to: 31 }); this.hiss(t, 0.55, 0.36, 1900, 150, 0.5, 'lowpass'); for (let i = 0; i < 7; i++) this.hiss(t + 0.09 + i * 0.06 + 0.04 * Math.random(), 0.07, 0.11 * (1 - i / 9), 500 + 900 * Math.random(), 220, 1); }
  // ---- Rausch: tief, weich, wuchtig
  private groll!: GainNode; private grollF!: BiquadFilterNode; private rauschL = 0;
  /** Lautstärke des Grollens 0..1, in jedem Bild; voran = wie weit der Rausch ist, dann öffnet sich der Klang */
  rausch(l: number, voran = 0): void {
    const c = this.c; if (!c || (l === 0 && this.rauschL === 0)) return; const t = c.currentTime; if ((l > 0) !== (this.rauschL > 0)) this.duck.gain.setTargetAtTime(l > 0 ? 0.4 : 1, t, l > 0 ? 0.3 : 1.2);
    this.rauschL = l; this.groll.gain.setTargetAtTime(0.5 * l, t, l > 0 ? 0.25 : 0.05); this.grollF.frequency.setTargetAtTime(110 + 330 * voran * l, t, 0.2);
  }
  /** Beginn: Es zieht alles nach unten und schwillt an */
  rauschAn(): void { const c = this.on; if (!c) return; const t = c.currentTime, S = this.sfx; this.tone(S, 150, t, 1.1, 0.5, 'sine', { to: 38, att: 0.02 }); this.tone(S, 260, t, 0.7, 0.16, 'triangle', { to: 84, att: 0.02, lp: 700 }); this.hiss(t, 1.2, 0.34, 140, 900, 0.5, 'lowpass'); }
  /** Explosion: harter tiefer Schlag, rollender Donner, nachfallende Trümmer, darunter ein warmer Akkord */
  rauschKnall(): void {
    const c = this.on; if (!c) return; const t = c.currentTime, S = this.sfx;
    this.tone(S, 120, t, 1.9, 0.85, 'sine', { to: 27 }); this.tone(S, 210, t, 0.45, 0.35, 'triangle', { to: 62, lp: 800 }); this.hiss(t, 0.35, 0.6, 2400, 300, 0.4, 'lowpass'); this.hiss(t + 0.05, 2.6, 0.5, 700, 55, 0.4, 'lowpass');
    for (let i = 0; i < 8; i++) this.hiss(t + 0.35 + i * 0.13 + 0.08 * Math.random(), 0.1, 0.1 * (1 - i / 10), 420 + 500 * Math.random(), 160, 0.8);
    CHORDS[this.scale]![0]!.forEach((n, i) => this.tone(S, this.hz(n), t + 0.3 + i * 0.05, 2.6, 0.08, 'triangle', { att: 0.45, lp: 620, pan: (i - 1.5) * 0.4 }));
  }
  /** Goldbrocken: schweres, weiches Metall, dumpf angeschlagen; der letzte Treffer bricht ihn */
  gold(aus: boolean): void { const c = this.on; if (!c) return; const t = c.currentTime, S = this.sfx; for (const [k, v] of [[1, 0.24], [1.51, 0.12], [2.32, 0.07]] as const) this.tone(S, 148 * k, t, aus ? 1.5 : 0.7, v, 'sine', { to: 144 * k, att: 0.006 }); this.tone(S, 120, t, 0.3, 0.3, 'sine', { to: 48 }); if (aus) { this.shatter(); this.arp(2, 4, 0.13, 0.08); } }
  /** Trümmerschauer: ein Rauschen zieht vorbei */
  schauer(): void { const c = this.on; if (!c) return; const t = c.currentTime; this.hiss(t, 2.8, 0.2, 170, 620, 0.5, 'lowpass'); this.tone(this.sfx, 74, t, 1.8, 0.2, 'sine', { to: 52, att: 0.5 }); }
  dash(): void { const c = this.on; if (!c) return; this.hiss(c.currentTime, 0.45, 0.24, 260, 1500, 0.8); }
  /** Flut: eine Welle, die anschwillt und ausrollt */
  flut(): void { const c = this.on; if (!c) return; const t = c.currentTime; this.hiss(t, 1.5, 0.3, 240, 1100, 0.7); this.hiss(t + 1, 1.4, 0.16, 1500, 320, 0.7); this.tone(this.sfx, this.hz(this.deg(0)) / 2, t, 1.8, 0.2, 'sine', { att: 0.5 }); }
  /** Sternschnuppe: ein leises Zischen, das fällt */
  private schnT = 0;
  schnuppe(_pan: number): void { const c = this.on; if (!c) return; const t = c.currentTime; if (t - this.schnT < 0.16) return; this.schnT = t; this.hiss(t, 0.42, 0.07, 1900, 420, 0.9); }
  eruption(): void { const c = this.on; if (!c) return; const t = c.currentTime; this.hiss(t, 1.4, 0.5, 200, 5200, 0.6); this.tone(this.sfx, 70, t, 1.2, 0.5, 'sine', { to: 32 }); this.arp(3, 4, 0.12, 0.07); }
  /** Warme, weiche Töne mit langsamem Einschwingen, kein Klimpern */
  private arp(from: number, n: number, gap: number, vol = 0.1): void { const t = this.c!.currentTime; for (let i = 0; i < n; i++) this.tone(this.sfx, this.hz(this.deg(from + i * 2)), t + i * gap, 0.9, vol, 'sine', { att: 0.035, pan: Math.sin(i) * 0.4 }); }
  tap(): void { const c = this.on; if (c) this.tone(this.sfx, 210, c.currentTime, 0.06, 0.1, 'sine', { to: 150, att: 0.005 }); }
  buy(big = false): void { const c = this.on; if (!c) return; const t = c.currentTime; this.tone(this.sfx, 108, t, 0.22, 0.24, 'sine', { to: 70, att: 0.006 }); this.arp(4, big ? 3 : 2, 0.09, big ? 0.09 : 0.07); if (big) this.tone(this.sfx, 90, t, 0.6, 0.3, 'sine', { to: 45 }); }
  rank(): void { const c = this.on; if (!c) return; this.arp(2, 3, 0.11, 0.08); }
  /** Aufstieg: Sog nach unten, dann großer Akkord */
  stageUp(): void {
    const c = this.on; if (!c) return; const t = c.currentTime;
    this.duck.gain.cancelScheduledValues(t); this.duck.gain.setTargetAtTime(0.15, t, 0.05); this.duck.gain.setTargetAtTime(1, t + 1.6, 0.8);
    this.hiss(t, 1.3, 0.4, 300, 6000, 0.8); this.tone(this.sfx, 420, t, 1.0, 0.3, 'sine', { to: 38 });
    const C = CHORDS[this.scale]![0]!;
    C.forEach((s, i) => { for (const o of [0, 12, 24]) this.tone(this.sfx, this.hz(s + o), t + 0.75 + i * 0.05, 2.6, 0.075, o === 24 ? 'sine' : 'triangle', { fm: o === 24 ? 1 : 0, att: 0.03, pan: (i - 1.5) * 0.4 }); });
    this.tone(this.sfx, 55, t + 0.75, 1.8, 0.5, 'sine', { to: 34 });
    for (let i = 0; i < 4; i++) this.tone(this.sfx, this.hz(this.deg(10 + i * 2)), t + 1 + i * 0.16, 1.8, 0.045, 'sine', { fm: 0.5, ratio: 2, att: 0.03, pan: Math.sin(i * 1.3) * 0.6 });
  }

  /** Musik: nur ruhige Flächen, die ineinander übergehen, dazu ein tiefer Grundton und ferner Wind. Nichts Gezupftes, kein Schlagzeug. */
  private schedule(): void {
    const c = this.c; if (!c || c.state !== 'running') return;
    if (this.next < c.currentTime) this.next = c.currentTime + 0.05;
    if (this.vm <= 0) { this.next = c.currentTime + 0.3; return; }
    const dur = 11 - Math.min(2, this.st * 0.15); // Sekunden je Akkord
    while (this.next < c.currentTime + 0.5) {
      const t = this.next, L = this.layer, ch = CHORDS[this.scale]![this.step % 4]!, M = this.mus;
      ch.forEach((n, i) => {
        this.tone(M, this.hz(n + (i ? 12 : 0)), t + i * 0.7, dur * 0.95, 0.07, 'triangle', { att: dur * 0.45, lp: 620 + 80 * L + 300 * this.energy, pan: (i - 1.5) * 0.45 });
        this.tone(M, this.hz(n + 12) * (i % 2 ? 1.004 : 0.996), t + i * 0.5, dur * 0.95, 0.034, 'sawtooth', { att: dur * 0.5, lp: 420 + 70 * L + 350 * this.energy, pan: (1.5 - i) * 0.5 });
      });
      if (L > 3) this.tone(M, this.hz(ch[2]! + 24), t + dur * 0.3, dur * 0.7, 0.014, 'sine', { att: dur * 0.4, pan: 0.3 });
      this.tone(M, this.hz(ch[0]! - 12 + (ch[0]! < -5 ? 12 : 0)), t, dur, 0.17, 'sine', { att: dur * 0.3 });
      this.hiss(t, dur, 0.018 + 0.004 * L, 240, 420, 0.7, 'bandpass', M);
      this.step++; this.next += dur * 0.85;
    }
  }
}
