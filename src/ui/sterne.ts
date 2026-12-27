import type { App } from '../app';
import { fmt } from '../core/num';
import { BILDER, STERN, Stern, STERNE } from '../core/data/sterne';
import type { FxKey } from '../core/data/skills';
import { css, h, icon, txt } from './dom';
import { fxIcon, fxText } from './skills';
import { sheet } from './sheet';
import { TreeMap, TreeNode } from './tree';
import { autoFelder } from './urknall';

/** ein Zeichen je Sternbild für Sterne, die eine Regel ändern */
const ZEICHEN = ['stern', 'zahnrad', 'kette', 'serie', 'welt', 'nebel', 'afk', 'urkraft', 'stern2'];
/** feiner Sternenstaub hinter den Sternbildern */
const staub = (g: SVGElement): void => { for (let i = 0; i < 170; i++) { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'), z = (k: number): number => (Math.sin(i * 127.1 * k + k * 31.7) * 43758.5453) % 1; c.setAttribute('cx', (z(1) * 1150).toFixed(0)); c.setAttribute('cy', (z(2) * 1150).toFixed(0)); c.setAttribute('r', (1 + Math.abs(z(3)) * 2.4).toFixed(1)); c.setAttribute('fill', i % 5 ? '#ffffff' : BILDER[i % 9]!.col); c.setAttribute('opacity', (0.12 + Math.abs(z(4)) * 0.4).toFixed(2)); g.append(c); } };
/** Der Sternenhimmel: bleibt für immer, gekauft mit Urkraft */
export function openSterne(app: App): void {
  const g = app.game; let sel: Stern | null = null, gekauft = 0, sperre = 0;
  const sh = sheet(app.ui, 'sterne', 'Sternenhimmel', { full: true, onClose: () => { app.panelUpdate = null; if (gekauft) { app.coreAnswer(); void app.save(); } } }); sh.body.classList.add('baum', 'himmel');
  const cash = h('b.geld'); sh.root.querySelector('header')!.insertBefore(cash, sh.root.querySelector('.x'));
  const map = new TreeMap((id) => { sel = STERN[id]!; map.sel = id; app.sound.tap(); upd(true); }, 0.2, staub, 1150);
  const name = h('b'), info = h('span'), eff = h('div.wirkung'), buy = h('button.knopf.stark'), extra = h('div'), card = h('div.auswahl', null, h('div.kopfz', null, name, info), eff, extra, h('div.reihe', null, buy));
  const nah = (k: Stern): void => map.zeige(k.x, k.y);
  buy.onclick = () => { if (!sel || performance.now() < sperre || !g.kaufStern(sel.id)) return; gekauft++; map.bought(sel.id); app.sound.stern(sel.regel); app.vibePub(sel.regel ? 45 : 20); app.umlaufNeu(); if (g.sternState(sel) === 'voll') { const n = g.naechsterStern(); if (n && !autoFelder(app, sel.id).length) { sel = n; nah(n); sperre = performance.now() + 450; /* ein Doppeltipp kauft nicht gleich den nächsten */ } } upd(true); };
  const zweige = h('div.zweige.viele', null, h('button.mittig', { 'aria-label': 'Ganzen Himmel zeigen', onclick: () => { app.sound.tap(); map.fit(STERNE.map((k) => k.id), 0.2); } }, icon('mitte')), ...BILDER.map((b, i) => { const e = h('button', { onclick: () => { app.sound.tap(); const l = STERNE.filter((k) => k.bild === i); map.fit(l.map((k) => k.id), 0.5); const n = l.filter((k) => ['kaufbar', 'teuer'].includes(g.sternState(k))).sort((x, y) => g.sternPreis(x).cmp(g.sternPreis(y)))[0]; if (n) { sel = n; upd(true); } } }, b.name); css(e, '--c', b.col); return e; }));
  sh.body.append(zweige, map.root, card);
  const nodes = (): TreeNode[] => STERNE.map((k) => {
    const st = g.sternState(k), l = g.hat(k.id), bald = st === 'zu' && k.req.some((r) => g.sternState(STERN[r]!) !== 'zu');
    return { id: k.id, x: k.x, y: k.y, col: BILDER[k.bild]!.col, r: k.id === 'a0' ? 32 : k.regel ? 27 : k.max === 0 ? 27 : 21, req: k.req, icon: st === 'zu' && !bald ? 'frage' : k.regel ? ZEICHEN[k.bild]! : fxIcon(k.fx), label: st === 'zu' && !bald ? '' : k.name, sub: st === 'zu' ? '' : st === 'voll' ? '✓' : l ? String(l) : '', state: bald ? 'gesperrt' : st, frac: k.max ? l / k.max : l ? 1 : 0 };
  });
  const upd = (neu = false): void => {
    txt(cash, fmt(g.s.urkraft) + ' Urkraft'); if (!sel) sel = g.naechsterStern() ?? STERNE[0]!; const k = sel, l = g.hat(k.id), st = g.sternState(k), next = k.max && l >= k.max ? 0 : l + 1; map.sel = k.id; map.update(nodes());
    txt(name, k.name); txt(info, k.max === 1 ? BILDER[k.bild]!.name : k.max ? `Rang ${l} von ${k.max}` : `Rang ${l}`);
    if (neu) { eff.replaceChildren(h('p', null, k.text), ...(Object.entries(k.fx) as [FxKey, number][]).map(([a, v]) => h('div', null, h('span', null, l ? fxText(a, v, l, false) : 'neu'), next ? ' → ' : '', next ? h('b', null, fxText(a, v, next, false)) : null)), st === 'zu' ? h('div', null, 'Braucht: ', h('b', null, k.req.map((r) => STERN[r]!.name).join(' oder '))) : ''); extra.replaceChildren(...autoFelder(app, k.id)); }
    buy.disabled = st !== 'kaufbar'; txt(buy, st === 'voll' ? 'Leuchtet' : fmt(g.sternPreis(k)) + ' Urkraft');
  };
  app.panelUpdate = () => upd(); upd(true); requestAnimationFrame(() => { map.fit(STERNE.filter((k) => g.sternState(k) !== 'zu').map((k) => k.id), 0.55); if (sel) nah(sel); });
}
