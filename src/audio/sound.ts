import { stage } from '../core/data/stages';

const SCALES = [[0, 2, 4, 7, 9], [0, 3, 5, 7, 10], [0, 2, 5, 7, 9]];
/** Akkordfolgen in Halbtönen zum Grundton */
const CHORDS = [[[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 7]], [[0, 3, 7, 10], [-4, 0, 3, 7], [-7, -4, 0, 3], [-2, 2, 5, 10]], [[0, 5, 7, 12], [-2, 2, 5, 9], [-7, -3, 0, 5], [-5, 0, 2, 7]]];

const MOTIFS = [[0, 1, 2, 4, 3, 5, 4, 6, 5, 7, 6, 8], [0, 2, 4, 2, 5, 4, 7, 5, 4, 6, 5, 9], [4, 3, 5, 2, 4, 6, 3, 5, 7, 4, 6, 8], [0, 4, 1, 5, 2, 6, 3, 7, 4, 8, 6, 9], [2, 2, 5, 4, 4, 7, 5, 5, 8, 7, 6, 4]];
const TIMBRE: [number, number, OscillatorType][] = [[2.01, 1.1, 'sine'], [3.01, 0.9, 'sine'], [1, 0.8, 'triangle'], [4.02, 0.6, 'sine'], [1.5, 1.3, 'sine']];
/** Klang und Musik, vollständig erzeugt */
export class Sound {
  private c: AudioContext | null = null;
  private sfx!: GainNode; private mus!: GainNode; private wet!: GainNode; private duck!: GainNode;
  private noise!: AudioBuffer;
  private vs = 0.8; private vm = 0.6;
  private key = 0; private scale = 0; private layer = 0; private st = 0;
  private lastNote = 0; private voices = 0;
  private next = 0; private step = 0; private timer = 0; energy = 0;

  /** Erst nach einer Berührung erlaubt */
  start(): void {
    if (this.c) { if (this.c.state === 'suspended' && !document.hidden) void this.c.resume(); return; }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const c = new AC({ latencyHint: 'interactive' }); this.c = c;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.release.value = 0.2; comp.connect(c.destination);
    this.sfx = c.createGain(); this.mus = c.createGain(); this.duck = c.createGain(); this.wet = c.createGain(); this.wet.gain.value = 0.42;
    const rev = c.createConvolver(); const len = c.sampleRate * 2.4, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { const e = Math.pow(1 - i / len, 3); lp += ((Math.random() * 2 - 1) - lp) * (0.25 + 0.5 * e); d[i] = lp * e; } }
    rev.buffer = ir; this.wet.connect(rev); rev.connect(comp);
    this.sfx.connect(comp); this.sfx.connect(this.wet); this.mus.connect(this.duck); this.duck.connect(comp); this.duck.connect(this.wet);
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const n = this.noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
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
    const c = this.c!; if (this.voices > 36) return;
    const os = c.createOscillator(), g = c.createGain(); os.type = type; os.frequency.setValueAtTime(f, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + dur * 0.8);
    const att = o.att ?? 0.004;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + att + dur);
    if (o.fm) { const m = c.createOscillator(), mg = c.createGain(); m.frequency.value = f * (o.ratio ?? 2); mg.gain.setValueAtTime(f * o.fm, t); mg.gain.exponentialRampToValueAtTime(0.01, t + dur * 0.5); m.connect(mg).connect(os.frequency); m.start(t); m.stop(t + dur + 0.1); }
    let last: AudioNode = os;
    if (o.lp) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = o.lp; last.connect(l); last = l; }
    last.connect(g); last = g;
    if (o.pan) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); last.connect(p); last = p; }
    last.connect(out); this.voices++; os.onended = () => { this.voices--; last.disconnect(); };
    os.start(t); os.stop(t + att + dur + 0.05);
  }
  private hiss(t: number, dur: number, vol: number, f0: number, f1: number, q = 1, type: BiquadFilterType = 'bandpass'): void {
    const c = this.c!; const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(this.sfx); s.start(t, Math.random()); s.stop(t + dur + 0.05);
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
  fundWelt(r: number): void { const c = this.on; if (!c) return; const t = c.currentTime, n = 3 + r * 2; for (let i = 0; i < n; i++) { const f = this.hz(this.deg([5, 7, 9, 10, 12, 14, 15, 17, 19, 20, 22, 24, 25, 27, 29][i]!)); this.tone(this.sfx, f > 2200 ? f / 2 : f, t + i * (0.055 - r * 0.002), 0.5 + 0.18 * r, 0.1, 'sine', { fm: 0.9, ratio: 2, pan: Math.sin(i * 1.9) * 0.5 }); } if (r >= 3) for (const k of [0, 2, 4, 7]) this.tone(this.sfx, this.hz(this.deg(k)), t + 0.1, 1.6 + 0.4 * r, 0.07, 'sawtooth', { att: 0.12, lp: 1100 + 300 * r }); }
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
  nebel(): void { const c = this.on; if (!c) return; const t = c.currentTime; this.hiss(t, 0.7, 0.07, 700, 2600, 1.4); [5, 9, 14].forEach((d, i) => this.tone(this.sfx, this.hz(this.deg(d)), t + i * 0.08, 0.8, 0.07, 'sine', { att: 0.05, fm: 0.5, ratio: 2 })); }

  private get on(): AudioContext | null { return this.c && this.c.state === 'running' && this.vs > 0 ? this.c : null; }
  /**
   * Einsaugen: Motive wandern mit der Wärme der Serie nach oben, passen zum laufenden Akkord
   * und wechseln nach jedem Durchlauf Klangfarbe und Muster. Nie schriller als etwa 2 kHz.
   */
  absorb(n: number, heat: number, k: number, pan: number, special = false): void {
    const c = this.on; if (!c) return; const t = c.currentTime;
    if (t - this.lastNote < 0.045 && k < 2 && !special) return; this.lastNote = t;
    const run = Math.floor(n / 12), M = MOTIFS[run % MOTIFS.length]!, d = 7 + Math.min(6, Math.floor(heat / 22)) + M[n % 12]!;
    let semi = this.deg(d);
    if (n % 4 === 0) { const ch = CHORDS[this.scale]![Math.floor(this.step / 16) % 4]!; let best = 99; for (const q of ch) for (let o = 0; o < 5; o++) if (Math.abs(q + 12 * o - semi) < Math.abs(best - semi)) best = q + 12 * o; if (best < 99) semi = best; }
    let f = this.hz(semi); while (f > 2000) f /= 2;
    const [ratio, fm, type] = TIMBRE[run % TIMBRE.length]!;
    this.tone(this.sfx, f, t, 0.26 + 0.07 * k, 0.15, type, { fm: fm * (0.7 + 0.6 * this.energy), ratio, pan });
    this.tone(this.sfx, f * 0.5, t, 0.08, 0.13, 'sine', { to: f * 0.92, pan });
    if (n % 12 === 11) for (let i = 0; i < 4; i++) this.tone(this.sfx, this.hz(this.deg(10 + (run % 3) * 2 + i * 2)), t + 0.03 + i * 0.045, 0.55, 0.05, 'sine', { fm: 1.2, ratio: 3, pan: i * 0.5 - 0.75 });
    if (k >= 1) this.tone(this.sfx, f * 0.75, t + 0.012, 0.3, 0.06, 'triangle', { pan });
    if (k >= 2) { this.tone(this.sfx, 158 - k * 14, t, 0.22 + 0.06 * k, 0.34, 'sine', { to: 44 }); this.hiss(t, 0.12, 0.12, 900, 300, 0.8); }
    if (special) for (let i = 0; i < 5; i++) this.tone(this.sfx, this.hz(this.deg(12 + i * 2)), t + i * 0.055, 0.5, 0.1, 'sine', { fm: 1.6, ratio: 3.01, pan: (i - 2) * 0.3 });
  }
  bounce(force: number, crack = false): void {
    const c = this.on; if (!c) return; const t = c.currentTime, v = Math.min(0.3, 0.1 + force * 0.03);
    this.tone(this.sfx, 190, t, 0.22, v, 'sine', { to: 84 }); this.tone(this.sfx, this.hz(this.deg(4)), t, 0.3, v * 0.3, 'triangle', { fm: 0.6, ratio: 1.41 });
    if (crack) this.hiss(t, 0.16, 0.3, 2400, 600, 0.8);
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
  shatter(): void { const c = this.on; if (!c) return; const t = c.currentTime; this.hiss(t, 0.5, 0.45, 3200, 240, 0.7); this.tone(this.sfx, 120, t, 0.5, 0.4, 'sine', { to: 36 }); for (let i = 0; i < 6; i++) this.tone(this.sfx, this.hz(this.deg(12 + i * 2)), t + 0.04 + i * 0.04, 0.4, 0.07, 'sine', { fm: 2, ratio: 3.5, pan: Math.random() * 2 - 1 }); }
  dash(): void { const c = this.on; if (!c) return; this.hiss(c.currentTime, 0.4, 0.28, 500, 3600, 1.4); }
  /** Flut: eine Welle, die anschwillt und ausrollt */
  flut(): void { const c = this.on; if (!c) return; const t = c.currentTime; this.hiss(t, 1.5, 0.3, 240, 1100, 0.7); this.hiss(t + 1, 1.4, 0.16, 1500, 320, 0.7); this.tone(this.sfx, this.hz(this.deg(0)) / 2, t, 1.8, 0.2, 'sine', { att: 0.5 }); }
  /** Sternschnuppe: ein heller Ton, der fällt */
  private schnT = 0;
  schnuppe(pan: number): void { const c = this.on; if (!c) return; const t = c.currentTime; if (t - this.schnT < 0.09) return; this.schnT = t; const f = this.hz(this.deg(14 + Math.floor(Math.random() * 4))); this.tone(this.sfx, f, t, 0.5, 0.09, 'sine', { to: f * 0.5, fm: 0.8, ratio: 3, pan }); }
  eruption(): void { const c = this.on; if (!c) return; const t = c.currentTime; this.hiss(t, 1.4, 0.5, 200, 5200, 0.6); this.tone(this.sfx, 70, t, 1.2, 0.5, 'sine', { to: 32 }); this.arp(12, 9, 0.05); }
  private arp(from: number, n: number, gap: number, vol = 0.1): void { const t = this.c!.currentTime; for (let i = 0; i < n; i++) this.tone(this.sfx, this.hz(this.deg(from + i)), t + i * gap, 0.7, vol, 'sine', { fm: 1.4, ratio: 2, pan: Math.sin(i) * 0.6 }); }
  tap(): void { const c = this.on; if (c) this.tone(this.sfx, this.hz(this.deg(12)), c.currentTime, 0.08, 0.08, 'sine', { fm: 0.6 }); }
  buy(big = false): void { const c = this.on; if (!c) return; this.arp(big ? 8 : 11, big ? 7 : 3, 0.055, 0.12); if (big) this.tone(this.sfx, 90, c.currentTime, 0.6, 0.35, 'sine', { to: 45 }); }
  rank(): void { const c = this.on; if (!c) return; this.arp(8, 6, 0.07, 0.12); }
  /** Aufstieg: Sog nach unten, dann großer Akkord */
  stageUp(): void {
    const c = this.on; if (!c) return; const t = c.currentTime;
    this.duck.gain.cancelScheduledValues(t); this.duck.gain.setTargetAtTime(0.15, t, 0.05); this.duck.gain.setTargetAtTime(1, t + 1.6, 0.8);
    this.hiss(t, 1.3, 0.4, 300, 6000, 0.8); this.tone(this.sfx, 420, t, 1.0, 0.3, 'sine', { to: 38 });
    const C = CHORDS[this.scale]![0]!;
    C.forEach((s, i) => { for (const o of [0, 12, 24]) this.tone(this.sfx, this.hz(s + o), t + 0.75 + i * 0.05, 2.6, 0.075, o === 24 ? 'sine' : 'triangle', { fm: o === 24 ? 1 : 0, att: 0.03, pan: (i - 1.5) * 0.4 }); });
    this.tone(this.sfx, 55, t + 0.75, 1.8, 0.5, 'sine', { to: 34 });
    for (let i = 0; i < 12; i++) this.tone(this.sfx, this.hz(this.deg(14 + i)), t + 0.9 + i * 0.07, 0.9, 0.06, 'sine', { fm: 1.5, ratio: 3, pan: Math.sin(i * 1.3) * 0.8 });
  }

  /** Musik: Schichten kommen mit der Größe dazu */
  private schedule(): void {
    const c = this.c; if (!c || c.state !== 'running') return;
    if (this.next < c.currentTime) this.next = c.currentTime + 0.05;
    if (this.vm <= 0) { this.next = c.currentTime + 0.3; return; }
    const beat = 60 / (62 + Math.min(16, this.st)) / 2;
    while (this.next < c.currentTime + 0.35) {
      const t = this.next, s = this.step, L = this.layer, bar = Math.floor(s / 16), ch = CHORDS[this.scale]![bar % 4]!;
      const M = this.mus;
      if (s % 16 === 0) {
        ch.forEach((n, i) => { this.tone(M, this.hz(n + 12), t, beat * 15, 0.075, 'sawtooth', { att: beat * 5, lp: 420 + 90 * L + 500 * this.energy, pan: (i - 1.5) * 0.5 }); if (L > 3) this.tone(M, this.hz(n + 24) * 1.004, t, beat * 14, 0.022, 'sawtooth', { att: beat * 6, lp: 1500, pan: (1.5 - i) * 0.5 }); });
        this.tone(M, this.hz(ch[0]! - 12 + (ch[0]! < -5 ? 12 : 0)), t, beat * 13, 0.2, 'sine', { att: 0.3 });
      }
      const h = Math.sin(s * 12.9898 + bar * 7.1) * 43758.5; const r = h - Math.floor(h);
      if (r < 0.2 + 0.05 * L + this.energy * 0.25) this.tone(M, this.hz(ch[Math.floor(r * 97) % 4]! + 24 + (s % 3 === 0 ? 12 : 0)), t + r * 0.02, 1.5, 0.055, 'sine', { fm: 0.9, ratio: 2, pan: r * 1.8 - 0.9 });
      if (L > 2 && s % 2 === 0) this.tone(M, this.hz(ch[(s / 2) % 4]! + 12), t, 0.35, 0.05, 'triangle', { lp: 1600 });
      if (L > 2.6 && s % 8 === 0) this.tone(M, 82, t, 0.28, 0.24, 'sine', { to: 42 });
      if (L > 4 && s % 8 === 4) this.tone(M, this.hz(this.deg(20)), t, 0.12, 0.02, 'square', { lp: 2600 });
      if (L > 5 && s % 16 === 10) this.tone(M, this.hz(ch[2]! + 36), t, 2.4, 0.03, 'sine', { fm: 2, ratio: 1.5 });
      this.step++; this.next += beat;
    }
  }
}
