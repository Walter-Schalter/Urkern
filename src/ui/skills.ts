import type { App } from '../app';
import { Decimal, fmt } from '../core/num';
import { BRANCHES, FX_NAME, FxKey, JUMP, JUMP_LG, MUL, Skill, SKILL, SKILLS } from '../core/data/skills';
import { stage } from '../core/data/stages';
import { cls, css, h, icon, txt } from './dom';
import { sheet } from './sheet';
import { TreeMap, TreeNode } from './tree';

const num = (x: number): string => fmt(x, 2);
const pct = (x: number): string => (x < 0 ? '' : '+') + (Math.round(x * 1000) / 10).toString().replace('.', ',') + '\u00a0%';
export function fxText(k: FxKey, v: number, lvl: number, endless: boolean): string {
  if (MUL.has(k)) { const l = lvl * Math.log10(v) + (endless && (k === 'kraft' || k === 'materie') ? Math.floor(lvl / JUMP) * JUMP_LG : 0); return `${FX_NAME[k]} ×${l > 6 ? fmt(Decimal.pow(10, l)) : num(10 ** l)}`; }
  if (k === 'plaetze') return `${FX_NAME[k]} +${v * lvl}`;
  if (k === 'puls') return lvl ? `Sogpuls alle ${26 - 3 * lvl} s` : 'kein Sogpuls';
  return k === 'spar' ? `${pct(v * lvl)} ${FX_NAME[k]}` : `${FX_NAME[k]} ${pct(v * lvl)}`;
}
const visible = (k: Skill, app: App): boolean => k.br < 4 || app.game.s.bestStage >= 3 || app.game.level(k.id) > 0;

/** Symbol nach der wichtigsten Wirkung */
const ICON: Partial<Record<FxKey, string>> = { funkelWert: 'funkel', perlenWert: 'perle', groesse: 'glueck', mutation: 'glueck', welt: 'welt', plaetze: 'welt' };
const OWN: Record<string, string> = { ur: 'sonne', s4: 'dicht', e4: 'finger', m2: 'presse', m6: 'atom', m3: 'filter', m5: 'flamme', m8: 'tausch', r3: 'ruhe', r2: 'wolke', r4: 'wind', r5: 'schlaf', w1: 'aktiv', w1b: 'flamme', w2: 'afk', w2a: 'wolke', w2b: 'schlaf' };
export const fxIcon = (fx: Partial<Record<FxKey, number>>): string => { const k = Object.keys(fx)[0] as FxKey; return ICON[k] ?? k; };

export function openSkills(app: App): void {
  const g = app.game; let sel: Skill | null = null, n0 = g.s.stats.skills;
  const sh = sheet(app.ui, 'skills', 'Skilltree', { full: true, onClose: () => { app.panelUpdate = null; if (g.s.stats.skills > n0) app.coreAnswer(); } });
  sh.body.classList.add('baum');
  const cash = h('b.geld'); sh.root.querySelector('header')!.insertBefore(cash, sh.root.querySelector('.x'));
  const map = new TreeMap((id) => { sel = SKILL[id]!; map.sel = id; sure = ''; app.sound.tap(); upd(); });
  const name = h('b'), info = h('span'), eff = h('div.wirkung'), buy = h('button.knopf.stark'), all = h('button.knopf', { onclick: () => { const before = { ...g.s.skills }, n = g.buyAll(); if (n) { for (const k of SKILLS) if (g.level(k.id) > (before[k.id] ?? 0)) map.bought(k.id); app.sound.buy(n > 4); app.vibePub(20); upd(); } } }, 'Alles kaufen');
  const card = h('div.auswahl', null, h('div.kopfz', null, name, info), eff, h('div.reihe', null, all, buy));
  buy.onclick = () => { if (!sel) return; if (sel.weg && g.skillState(sel) === 'kaufbar' && sure !== sel.id) { sure = sel.id; upd(); return; } if (g.buySkill(sel.id)) { map.bought(sel.id); app.sound.buy((g.level(sel.id) % JUMP === 0 && sel.max === 0) || !!sel.weg); app.vibePub(18); if (g.skillState(sel) === 'voll') sel = g.cheapest() ?? sel; buy.animate([{ transform: 'scale(1.06)' }, { transform: 'none' }], 160); upd(); } };
  const zweige = h('div.zweige', null, ...BRANCHES.slice(0, g.s.bestStage >= 3 ? 6 : 4).map((b, i) => { const e = h('button', { onclick: () => { app.sound.tap(); const l = SKILLS.filter((k) => k.br === i && k.id !== 'ur'); map.fit(l.map((k) => k.id), 0.5);
      // gleich den nächsten sinnvollen Knoten des Zweigs auswählen
      const c = l.filter((k) => ['kaufbar', 'teuer'].includes(g.skillState(k))).sort((x, y) => x.lg + x.g * g.level(x.id) - y.lg - y.g * g.level(y.id))[0]; if (c) { sel = c; sure = ''; upd(); } } }, b.name); css(e, '--c', b.col); return e; }),
    h('button.mittig', { 'aria-label': 'Ganzen Baum zeigen', onclick: () => map.fit() }, icon('mitte')));
  let sure = '';
  sh.body.append(zweige, map.root, card);
  const nodes = (): TreeNode[] => SKILLS.filter((k) => visible(k, app)).map((k) => {
    const st = g.skillState(k), l = g.level(k.id);
    return { id: k.id, x: k.x, y: k.y, col: k.id === 'ur' ? '#ffffff' : BRANCHES[k.br]!.col, r: k.id === 'ur' ? 34 : k.weg ? 32 : k.max === 0 ? 28 : 24, req: k.req, icon: st === 'zu' ? 'frage' : st === 'stufe' || st === 'weg' ? 'schloss' : OWN[k.id] ?? fxIcon(k.fx), label: st === 'zu' ? '' : k.name, sub: st === 'zu' ? '' : st === 'voll' ? '✓' : l ? String(l) : st === 'stufe' ? '…' : '',
      state: st === 'stufe' || st === 'weg' ? 'gesperrt' : st, frac: k.max ? l / k.max : Math.min(1, (l % JUMP) / JUMP + (l ? 0.001 : 0)) };
  });
  const upd = (): void => {
    txt(cash, fmt(g.s.matter) + ' Materie'); map.update(nodes());
    if (!sel) sel = g.cheapest() ?? SKILL.ur!; const k = sel, l = g.level(k.id), st = g.skillState(k); map.sel = k.id;
    txt(name, k.name); txt(info, k.max ? `Rang ${l} von ${k.max}` : `Rang ${l}`);
    const e = Object.entries(k.fx) as [FxKey, number][]; const next = k.max && l >= k.max ? null : l + 1;
    eff.replaceChildren(h('p', null, k.text + (k.weg ? (g.wege() === 1 ? ' Pro Run geht nur ein Weg.' : ` Du gehst ${g.wege() === 2 ? 'zwei' : 'drei'} Wege zugleich.`) : '')), ...e.map(([a, v]) => h('div', null, h('span', null, l ? fxText(a, v, l, k.max === 0) : 'neu'), next ? ' → ' : '', next ? h('b', null, fxText(a, v, next, k.max === 0)) : null)), sure === k.id ? h('b', null, g.wege() === 1 ? 'Die anderen Wege ruhen dann, bis ein neuer Run beginnt.' : 'Noch einmal tippen, um diesen Weg zu gehen.') : k.max === 0 && (l + 1) % JUMP === 0 ? h('div', { style: 'color:var(--a)' }, 'Nächster Rang: großer Sprung') : '');
    buy.disabled = st !== 'kaufbar'; txt(buy, st === 'voll' ? 'Fertig' : st === 'stufe' ? `Ab ${stage(k.stage).name}` : st === 'weg' ? 'Anderer Weg gewählt' : k.weg && sure === k.id ? 'Diesen Weg gehen' : fmt(g.skillCost(k)));
    cls(all, 'weg', g.s.run.n < 2); all.disabled = !SKILLS.some((x) => !(x.weg && !g.level(x.id)) && g.skillState(x) === 'kaufbar');
  };
  app.panelUpdate = upd; upd();
  requestAnimationFrame(() => map.fit());
}
