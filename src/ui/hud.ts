import type { Game } from '../core/game';
import { fmt, fmtMult } from '../core/num';
import { stage } from '../core/data/stages';
import { cls, css, h, icon, txt } from './dom';

export class Hud {
  readonly root: HTMLElement;
  readonly foot = h('div.fuss');
  private mat = h('div.materie', { 'aria-label': 'Materie' }, '0'); private rate = h('div.rate');
  private goalA = h('b'); private goalB = h('span'); private bar = h('div.balken.fuenf', null, h('i'));
  private sN = h('b'); private sBox = h('div.serie', null, this.sN, h('span', null, 'Serie'));
  private tipBox = h('div.tipp', { role: 'status' }); private up = h('div.aufstieg'); private upA = h('span'); private upB = h('b');
  private fing = h('div.finger'); private knob = h('i'); private stickBox = h('div.stick', null, this.knob);
  private flash = h('div.blitz');
  private titel = h('div.titel', null, h('b', null, 'Urkern'), h('span', null, 'Tippen zum Start'));
  private plus: HTMLElement[] = []; private pi = 0; private shown = 0; private tipT = 0; private queue: { a: string; b: string }[] = [];
  constructor(host: HTMLElement, onSettings: () => void) {
    this.up.append(this.upA, this.upB);
    for (let i = 0; i < 10; i++) this.plus.push(h('div.plus'));
    this.root = h('div', null, this.flash, this.stickBox, ...this.plus,
      h('div.kopf', null, this.mat, this.rate, h('div.ziel', null, h('div.zeile', null, this.goalA, this.goalB), this.bar)),
      h('button.zahn', { 'aria-label': 'Einstellungen', onclick: onSettings }, icon('zahnrad')), this.sBox, this.fing, this.tipBox, this.up, this.foot, this.titel);
    host.append(this.root);
  }
  theme(n: number): void { const s = stage(n), r = document.documentElement.style; r.setProperty('--a', s.sky[3]); r.setProperty('--b', s.sky[2]); r.setProperty('--tief', s.sky[0]); }
  update(g: Game, dt: number, heat: number, bonus: number): void {
    const s = g.s;
    txt(this.mat, fmt(s.matter)); txt(this.rate, '+' + fmt(g.matterPerSec(), 1) + ' / s');
    const nx = stage(s.stage + 1);
    txt(this.goalA, stage(s.stage).name); txt(this.goalB, 'Ziel: ' + nx.name);
    const p = g.progress(); this.shown += (p - this.shown) * Math.min(1, dt * 7); if (Math.abs(p - this.shown) > 0.5) this.shown = p;
    css(this.bar, '--p', this.shown.toFixed(3));
    css(this.sBox, '--o', heat > 5 && s.stage >= 1 ? '1' : '0'); css(this.sBox, '--h', Math.min(1, heat / 60).toFixed(2)); txt(this.sN, fmtMult(bonus));
    if (this.tipT > 0) { this.tipT -= dt; if (this.tipT <= 0) this.tipBox.classList.remove('an'); }
    else if (this.queue.length) { const q = this.queue.shift()!; this.tipBox.replaceChildren(h('b', null, q.a), q.b); this.tipBox.classList.add('an'); this.tipT = 5.5; }
  }
  title(on: boolean): void { cls(this.titel, 'an', on); cls(this.root, 'ruhe', on); }
  tip(a: string, b: string): void { this.queue.push({ a, b }); }
  finger(on: boolean): void { cls(this.fing, 'an', on); }
  stick(on: boolean, x = 0, y = 0, dx = 0, dy = 0): void { cls(this.stickBox, 'an', on); if (on) { this.stickBox.style.transform = `translate(${x}px,${y}px)`; this.knob.style.transform = `translate(${dx}px,${dy}px)`; } }
  gain(x: number, y: number, t: string, big: number): void {
    const e = this.plus[this.pi]!; this.pi = (this.pi + 1) % this.plus.length; txt(e, t); e.style.fontSize = 15 + big * 5 + 'px';
    const j = (Math.random() - 0.5) * 50;
    e.animate([{ transform: `translate(${x}px,${y}px) translate(-50%,-50%) scale(.5)`, opacity: 0 }, { transform: `translate(${x + j}px,${y - 34}px) translate(-50%,-50%) scale(1.12)`, opacity: 1, offset: 0.25 }, { transform: `translate(${x + j * 1.4}px,${y - 84}px) translate(-50%,-50%) scale(1)`, opacity: 0 }], { duration: 900 + big * 200, easing: 'ease-out' });
  }
  /** kurzes Lob über dem Kern */
  note(t: string): void { this.gain(innerWidth / 2, innerHeight * 0.34, t, 1.6); }
  stageUp(n: number, dur: number): void { const s = stage(n); txt(this.upA, `Du bist jetzt ${s.art}`); txt(this.upB, s.name); css(this.up, '--d', dur + 's'); this.up.classList.remove('an'); void this.up.offsetWidth; this.up.classList.add('an'); this.shown = 0; }
  blitz(a: number): void { this.flash.animate([{ opacity: a }, { opacity: 0 }], { duration: 500, easing: 'ease-out' }); }
}
