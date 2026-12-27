import type { Game } from '../core/game';
import { fmt, fmtMult } from '../core/num';
import { stage } from '../core/data/stages';
import type { Advice } from '../core/goal';
import { goalText } from '../core/goal';
import { cls, css, h, icon, txt } from './dom';

export interface Nav { id: string; icon: string; label: string; open: () => void; show: () => boolean; glow: () => boolean; count?: () => number }
export class Hud {
  readonly root: HTMLElement;
  readonly foot = h('div.fuss');
  private mat = h('div.materie', { 'aria-label': 'Materie' }, '0'); private rate = h('div.rate');
  private goalA = h('b'); private goalB = h('span'); private bar = h('div.balken.fuenf', null, h('i'));
  private sN = h('b'); private sBox = h('div.serie', null, this.sN, null); private sT = h('span', null, 'Serie');
  private tipBox = h('div.tipp', { role: 'status' }); private up = h('div.aufstieg'); private upA = h('span'); private upB = h('b');
  private fing = h('div.finger'); private knob = h('i'); private stickBox = h('div.stick', null, this.knob);
  private flash = h('div.blitz');
  private titel = h('div.titel', null, h('b', null, 'Urkern'), h('span', null, 'Tippen zum Start'));
  private plus: HTMLElement[] = []; private pi = 0; private shown = 0; private tipT = 0; private queue: { a: string; b: string }[] = [];
  constructor(host: HTMLElement, onSettings: () => void) {
    this.up.append(this.upA, this.upB); this.sBox.append(this.sT, h('i'));
    for (let i = 0; i < 10; i++) this.plus.push(h('div.plus'));
    this.root = h('div', null, this.flash, this.stickBox, ...this.plus,
      h('div.kopf', null, this.mat, this.rate, h('div.ziel', null, h('div.zeile', null, this.goalA, this.goalB), this.bar)),
      h('button.zahn', { 'aria-label': 'Einstellungen', onclick: onSettings }, icon('zahnrad')), this.sBox, this.fing, this.tipBox, this.up, this.foot, this.titel);
    host.append(this.root);
  }
  /** Eruption: lädt sich beim Einsaugen auf und wartet dann. Drücken statt Klicken, damit es auch mit dem zweiten Finger geht. */
  private glut = h('button.rund.glut', { 'aria-label': 'Eruption', style: 'display:none' }); private glutOn = false;
  onGlut(f: () => void): void {
    this.glut.append(icon('sonne', 30), h('small', null, 'Eruption')); this.root.append(this.glut);
    this.glut.addEventListener('pointerdown', (e) => { e.preventDefault(); f(); }); this.glut.addEventListener('click', (e) => { if (e.detail === 0) f(); });
  }
  charge(on: boolean, c: number): void {
    if (on !== this.glutOn) { this.glutOn = on; this.glut.style.display = on ? '' : 'none'; }
    if (on) { css(this.glut, '--p', c.toFixed(2)); cls(this.glut, 'neu', c >= 1); }
  }
  private navs: { n: Nav; b: HTMLElement; c: HTMLElement; on: boolean }[] = []; private rat = h('div.rat'); private ratT = 0; private ratKey = '';
  nav(list: Nav[], tap: () => void): void {
    for (const n of list) { const c = h('span.zahl', { style: 'display:none' }); const b = h('button.rund', { 'aria-label': n.label, style: 'display:none', onclick: () => { tap(); n.open(); } }, icon(n.icon, 28), h('small', null, n.label), c); this.navs.push({ n, b, c, on: false }); this.foot.append(b); }
    this.root.append(this.rat);
  }
  /** viermal je Sekunde reicht für Knöpfe und Hinweis */
  slow(a: Advice): void {
    for (const v of this.navs) {
      const on = v.n.show(); if (on !== v.on) { v.on = on; v.b.style.display = on ? '' : 'none'; if (on) v.b.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.18)', offset: 0.7 }, { transform: 'scale(1)' }], { duration: 520, easing: 'ease-out' }); }
      if (!on) continue; cls(v.b, 'neu', v.n.glow()); const c = v.n.count?.() ?? 0; v.c.style.display = c ? '' : 'none'; txt(v.c, c > 999 ? '999+' : String(c));
    }
    const t = this.tipT > 0 ? '' : a.text; txt(this.rat, t); const key = a.panel + String(a.now) + (a.now ? a.text : ''); if (key !== this.ratKey) { this.ratKey = key; this.ratT = 24; } else if (t) this.ratT--;
    cls(this.rat, 'leis', this.ratT <= 0); cls(this.rat, 'an', t !== ''); cls(this.rat, 'gut', a.now === true);
  }
  theme(n: number): void { const s = stage(n), r = document.documentElement.style; r.setProperty('--a', s.sky[3]); r.setProperty('--b', s.sky[2]); r.setProperty('--tief', s.sky[0]); }
  update(g: Game, dt: number, heat: number, bonus: number, lad = 0, n = 0, rausch = false): void {
    const s = g.s;
    txt(this.mat, fmt(s.matter)); txt(this.rate, '+' + fmt(g.matterPerSec(), 1) + ' / s');
    txt(this.goalA, stage(s.stage).name); txt(this.goalB, goalText(g));
    const p = g.progress(); this.shown += (p - this.shown) * Math.min(1, dt * 7); if (Math.abs(p - this.shown) > 0.5) this.shown = p;
    css(this.bar, '--p', this.shown.toFixed(3)); cls(this.bar, 'holt', s.stau.gt(s.mass.mul(0.02)));
    css(this.sBox, '--o', heat > 5 && s.stage >= 1 ? '1' : '0'); css(this.sBox, '--h', Math.min(1, heat / 60).toFixed(2)); css(this.sBox, '--l', lad.toFixed(2));
    if (this.beuteT > 0 && !rausch) { this.beuteT -= dt; if (this.beuteT <= 0) cls(this.sBox, 'rausch', false); }
    if (rausch || this.beuteT > 0) { css(this.sBox, '--o', '1'); css(this.sBox, '--h', '1'); } else { txt(this.sN, fmtMult(bonus)); txt(this.sT, n >= 20 ? 'Serie · ' + fmt(n, 0) : 'Serie'); }
    if (this.tipT > 0) { this.tipT -= dt; if (this.tipT <= 0) this.tipBox.classList.remove('an'); }
    else if (this.queue.length) { const q = this.queue.shift()!; this.tipBox.replaceChildren(h('b', null, q.a), q.b); this.tipBox.classList.add('an'); this.tipT = 5.5; }
  }
  private beuteT = 0;
  /** Beute des Rauschs zählt hoch und bleibt danach kurz stehen. Bewusst keine Restzeit. */
  beute(t: string, ende = false): void {
    cls(this.sBox, 'rausch', true); txt(this.sN, '+' + t); txt(this.sT, 'Rausch'); this.beuteT = ende ? 2.6 : 0.6;
    if (ende) this.sN.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.55)', offset: 0.18 }, { transform: 'scale(1.12)' }], { duration: 700, easing: 'ease-out', fill: 'none' });
  }
  /** auf der Bühne stört die Anzeige */
  versteck(on: boolean): void { cls(this.root, 'buehne', on); }
  title(on: boolean): void { cls(this.titel, 'an', on); cls(this.root, 'ruhe', on); }
  tip(a: string, b: string): void { this.queue.push({ a, b }); }
  finger(on: boolean): void { cls(this.fing, 'an', on); }
  stick(on: boolean, x = 0, y = 0, dx = 0, dy = 0): void { cls(this.stickBox, 'an', on); if (on) { this.stickBox.style.transform = `translate(${x}px,${y}px)`; this.knob.style.transform = `translate(${dx}px,${dy}px)`; } }
  private bis: number[] = [];
  /** Höchstens zwei Zahlen zugleich, Wichtiges geht immer. false = nicht gezeigt, der Aufrufer sammelt weiter. */
  gain(x: number, y: number, t: string, big: number): boolean {
    const jetzt = performance.now(); this.bis = this.bis.filter((q) => q > jetzt); if (big < 1 && this.bis.length >= 2) return false; this.bis.push(jetzt + 650);
    const e = this.plus[this.pi]!; this.pi = (this.pi + 1) % this.plus.length; txt(e, t); e.style.fontSize = 15 + big * 5 + 'px';
    const j = (this.pi % 2 ? 1 : -1) * (16 + Math.random() * 26); // abwechselnd links und rechts, damit Zahlen sich nicht decken
    e.animate([{ transform: `translate(${x}px,${y}px) translate(-50%,-50%) scale(.5)`, opacity: 0 }, { transform: `translate(${x + j}px,${y - 34}px) translate(-50%,-50%) scale(1.12)`, opacity: 1, offset: 0.25 }, { transform: `translate(${x + j * 1.4}px,${y - 84}px) translate(-50%,-50%) scale(1)`, opacity: 0 }], { duration: 900 + big * 200, easing: 'ease-out' }); return true;
  }
  /** kurzes Lob über dem Kern */
  note(t: string): void { this.gain(innerWidth / 2, innerHeight * 0.34, t, 1.6); }
  /** kleine Karte am oberen Rand: gefangene Welt */
  private karte = h('div.fundkarte'); private karteT = 0;
  fund(bild: HTMLElement, a: string, b: string, c: string): void { if (!this.karte.isConnected) this.root.append(this.karte); css(this.karte, '--c', c); this.karte.replaceChildren(bild, h('div', null, h('span', null, b), h('b', null, a))); this.karte.classList.add('an'); clearTimeout(this.karteT); this.karteT = window.setTimeout(() => this.karte.classList.remove('an'), 3200); }
  stageUp(n: number, dur: number): void { const s = stage(n); txt(this.upA, `Du bist jetzt ${s.art}`); txt(this.upB, s.name); css(this.up, '--d', dur + 's'); this.up.classList.remove('an'); void this.up.offsetWidth; this.up.classList.add('an'); this.shown = 0; }
  blitz(a: number): void { this.flash.animate([{ opacity: a }, { opacity: 0 }], { duration: 500, easing: 'ease-out' }); }
}
