import * as THREE from 'three';
import type { App } from '../app';
import { GROESSEN, MUT, NEBEL, SELTEN } from '../core/data/welt';
import { WELT } from '../core/data/welten';
import { Fund, haelt, staerke } from '../core/welten';
import { cls, css, h, txt } from './dom';
import { sheet } from './sheet';

/** Zeiten je Wucht 0..4: Anlauf, Größe → Welt, Welt → Mutation, Ausklang */
const ZEIT = [[0.24, 0.22, 0.2, 0.15], [0.6, 0.38, 0.45, 0.3], [1.15, 0.6, 0.7, 0.5], [2, 0.85, 1, 0.8], [3.6, 1.1, 1.3, 1.2]] as const;
export const bildName = (f: { w: string; g: number }): string => WELT[f.w]?.name ?? '?';
/** Kachel mit Vorschaubild; wird in Sammlung, Fundliste und Album benutzt */
export function kachel(app: App, w: string, o: { g?: number; m?: number[]; n?: number; f?: boolean; an?: boolean; sil?: boolean; neu?: boolean; onclick?: () => void } = {}): HTMLElement {
  const d = WELT[w]!, c = h('canvas'), g = o.g ?? 1, m = o.m ?? [];
  const e = h('button.kachel', { 'aria-label': o.sil ? 'Noch unentdeckt' : [...m.map((x) => MUT[x]!.name), GROESSEN[g]!.name, d.name].join(' '), onclick: o.onclick }, c,
    !o.sil && g !== 1 ? h('span.gr', null, GROESSEN[g]!.name) : null, (o.n ?? 1) > 1 ? h('span.an', null, '×' + o.n) : null, o.f ? h('span.herz', null, '♥') : null, o.neu ? h('span.neu', null, 'Neu') : null, ...m.map((x, i) => { const p = h('i.mut'); css(p, '--c', MUT[x]!.col); css(p, '--i', String(i)); return p; }));
  css(e, '--c', o.sil ? '#8a94c0' : SELTEN[d.selten]!.col); cls(e, 'sil', !!o.sil); cls(e, 'drin', !!o.an); requestAnimationFrame(() => app.view.vorschau.male(c, w, m, o.sil)); return e;
}

/**
 * Funde zeigen. hol liefert den nächsten Fund oder null, wenn keiner mehr da ist.
 * schnell = Häufiges fällt nur in die Liste, angehalten wird bei Seltenem.
 */
export function openFund(app: App, hol: () => Fund | null, art: number, rest: () => number, schnell = false, ende?: () => void): void {
  const b = app.view.buehne, set = app.game.s.set, liste: Fund[] = [], total = Math.max(1, rest());
  let phase: 'laden' | 'auf' | 'groesse' | 'welt' | 'mut' | 'steht' | 'schnell' | 'liste' = 'schnell', t = 0, f: Fund | null = null, z = ZEIT[0] as readonly number[], fertig = false, fuhr = 0, autom = false, ohne = false, seit = 0;
  const mut = h('div.fmut'), groesse = h('div.fgr'), name = h('div.fname'), art1 = h('div.fart'), knopf = h('button.knopf.stark'), alle = h('button.knopf', null, 'Alle öffnen'), reihe = h('div.reihe', null, alle, knopf), strom = h('div.strom'), text = h('div.ftext', null, groesse, mut, name, art1);
  const sh = sheet(app.ui, 'fund', 'Fund', { full: true, noX: false, onClose: () => { if (fertig) return; fertig = true; app.film = null; app.sound.still(false); b.an = false; b.weg(); app.view.tempo = 1; ende?.(); } });
  sh.root.classList.add('klar'); sh.root.querySelector('header')!.remove(); sh.body.classList.add('fund'); sh.body.append(text, strom, reihe);
  b.an = true; b.weg(); b.hoch = 0.75; b.farben(NEBEL[art]!.col, '#e8dcff', true); b.wolke = 0; b.energie = 0.1; b.dunkel = 0; b.stelle();
  const zeigeText = (): void => { for (const [e, on] of [[groesse, phase !== 'laden' && phase !== 'auf'], [name, ['welt', 'mut', 'steht'].includes(phase)], [art1, ['welt', 'mut', 'steht'].includes(phase)], [mut, phase === 'mut' || phase === 'steht']] as const) cls(e, 'an', on && !!f); cls(reihe, 'an', phase === 'steht'); cls(text, 'weg', phase === 'schnell' || phase === 'liste'); cls(strom, 'an', phase === 'schnell' || phase === 'liste'); };
  const start = (x: Fund): void => {
    f = x; seit = performance.now(); const d = WELT[x.w]!, s = SELTEN[d.selten]!; z = ZEIT[x.stufe]!.map((q) => q * (set.short ? 0.45 : 1)); phase = 'laden'; t = 0;
    txt(groesse, GROESSEN[x.g]!.name); css(groesse, '--k', String(0.75 + 0.17 * x.g)); txt(name, d.name); name.style.color = s.col; txt(mut, x.m.map((m) => MUT[m]!.name).join(' ')); css(mut, '--c', x.m.length ? MUT[x.m[0]!]!.col : '#fff');
    art1.replaceChildren(h('span', { style: `color:${s.col}` }, s.name), ' · ', d.fam.name, x.neuW ? h('b', null, 'Neu im Album') : x.neuG || x.neuM ? h('b', null, 'Neuer Eintrag') : '');
    zeigeText(); b.farben(NEBEL[art]!.col, '#e8dcff'); b.zug = 0; b.energie = 0.12; b.dunkel = 0; b.wolke = 1; b.ziel = 1;
    app.sound.fundAuf(x.stufe, z[0]!); if (x.stufe >= 3) app.sound.still(true); void b.lade(x.w, []).then(() => { if (f === x && phase === 'laden') { phase = 'auf'; } });
  };
  const zuGroesse = (): void => { phase = 'groesse'; t = 0; const x = f!; b.wolke = 0; b.auftritt(x.g, 0.25); if (b.welt) b.welt.schatten = true; b.energie = 0.75 + 0.15 * x.stufe; b.schlag(0, 0.4 + 0.16 * x.g); app.sound.fundGroesse(x.g); app.vibePub(12 + 10 * x.g); zeigeText(); };
  const zuWelt = (): void => { phase = 'welt'; t = 0; const x = f!, s = SELTEN[WELT[x.w]!.selten]!; if (b.welt) b.welt.schatten = false; b.farben(app.famCol(x.w), s.col); b.energie = 0.3 + 0.16 * x.stufe; b.dunkel = x.stufe === 4 ? 0.6 : 0; b.schlag(1, 0.6 + 0.35 * x.stufe, new THREE.Color(s.col), 34); app.sound.fundWelt(Math.min(6, WELT[x.w]!.selten)); app.vibePub(20 + 12 * x.stufe); if (x.stufe > 1 && set.flash) app.hud.blitz(0.12 * x.stufe); zeigeText(); };
  const zuMut = (): void => { phase = 'mut'; t = 0; const x = f!, m = MUT[x.m[0]!]!; b.welt?.mutation(x.m); b.farben(x.m[0] === 5 ? '#1a0036' : app.famCol(x.w), m.col); b.energie = 0.5 + 0.15 * x.stufe; b.schlag(1, 0.9 + 0.35 * x.stufe, new THREE.Color(m.col), 60); app.sound.mutation(x.m[0]!); if (x.m[1]) setTimeout(() => app.sound.mutation(x.m[1]!), 350); app.vibePub(40); if (x.stufe === 4) { b.dunkel = 0.55; app.view.tempo = 1; if (set.flash) app.hud.blitz(0.5); } zeigeText(); };
  const steht = (): void => { phase = 'steht'; t = 0; app.view.tempo = 1; app.sound.still(false); if (f!.stufe < 4) b.dunkel = 0; b.energie = 0.28 + 0.08 * f!.stufe; const n = rest(); alle.style.display = n > 1 ? '' : 'none'; txt(alle, autom ? 'Ohne Halt' : 'Alle öffnen'); txt(knopf, autom ? 'Weiter' : n ? 'Nächster Nebel' : 'Fertig'); zeigeText(); };
  const eilig = (): void => { phase = 'schnell'; f = null; t = 0; fuhr = 0; b.weg(); b.wolke = 0; b.energie = 0.15; b.dunkel = 0; zeigeText(); };
  const zeigListe = (): void => {
    phase = 'liste'; b.weg(); const m = new Map<string, { f: Fund; n: number }>(); for (const x of liste) { const k = x.w + x.g + x.m.join(); const q = m.get(k); if (q) q.n++; else m.set(k, { f: x, n: 1 }); }
    const wert = (x: Fund): number => staerke({ i: 0, w: x.w, g: x.g, m: x.m, n: 1, k: 0, f: false }), l = [...m.values()].sort((a, c) => wert(c.f) - wert(a.f));
    strom.replaceChildren(h('h2', null, `${liste.length} Nebel geöffnet`), h('span.leise', null, `${((n) => n === 1 ? '1 neue Welt' : `${n} neue Welten`)(liste.filter((x) => x.neuW).length)}, ${liste.filter((x) => x.m.length).length} mit Mutation`), h('div.gitter', null, ...l.slice(0, 40).map((x) => kachel(app, x.f.w, { g: x.f.g, m: x.f.m, n: x.n, neu: x.f.neuW }))), l.length > 40 ? h('span.leise', null, `und ${l.length - 40} weitere Sorten`) : '', h('button.knopf.stark', { onclick: () => { app.sound.tap(); sh.close(); } }, 'Fertig'));
    zeigeText();
  };
  const naechst = (): void => { const x = hol(); if (!x) { if (autom) zeigListe(); else sh.close(); return; } start(x); };
  const weiter = (): void => {
    // Der zweite Tipp eines Doppeltipps soll nichts überspringen
    if (phase === 'liste' || phase === 'schnell' || performance.now() - seit < 320) return;
    if (phase === 'steht') { app.sound.tap(); if (autom) eilig(); else naechst(); return; }
    // Antippen überspringt bis zum fertigen Bild
    if (phase === 'laden' && !b.welt?.visible) phase = 'auf'; if (phase === 'auf') zuGroesse(); if (phase === 'groesse') zuWelt(); if (phase === 'welt' && f!.m.length) zuMut(); steht();
  };
  knopf.onclick = (e) => { e.stopPropagation(); weiter(); }; alle.onclick = (e) => { e.stopPropagation(); app.sound.tap(); if (autom) ohne = true; else if (f) liste.push(f); autom = true; eilig(); };
  sh.body.onclick = () => { if (phase !== 'steht') weiter(); };
  app.film = (dt) => {
    t += dt; const x = f;
    if (phase === 'laden' && t > 2.5) phase = 'auf';
    if (phase === 'laden' || phase === 'auf') {
      const k = Math.min(1, t / z[0]!), v = x!.stufe; b.zug = k * k * 0.92; b.energie = 0.12 + k * k * (0.35 + 0.25 * v); if (v >= 2 && k > 0.5) b.farben(SELTEN[WELT[x!.w]!.selten]!.col, '#ffffff'); if (Math.random() < dt * (14 + 26 * v)) b.sog(2);
      // Void: Licht geht aus, alles wird langsam
      if (v === 4) { b.dunkel = Math.min(1, k * 1.6); b.wolke = Math.max(0, 1 - k * 1.5); b.energie = k > 0.8 ? 0.6 : 0.05; app.view.tempo = 1 - 0.75 * k; }
      if (phase === 'auf' && k >= 1) zuGroesse();
    } else if (phase === 'groesse' && t > z[1]!) zuWelt();
    else if (phase === 'welt' && t > (x!.m.length ? z[2]! : z[3]!)) { if (x!.m.length) zuMut(); else steht(); }
    else if (phase === 'mut' && t > z[3]!) steht();
    else if (phase === 'steht' && autom && x!.stufe < 4 && t > 2.5) eilig(); // geht von selbst weiter, nur Void wartet
    else if (phase === 'schnell') {
      fuhr += dt; const takt = Math.min(0.12, 2.6 / total); let mal = 0;
      while (fuhr > takt && mal++ < 40) { fuhr -= takt; const y = hol(); if (!y) { zeigListe(); return; } liste.push(y); if (!ohne && haelt(y)) { start(y); return; } if (mal < 4) { const e = kachel(app, y.w, { g: y.g, m: y.m, neu: y.neuW }); if (strom.querySelector('h2')) strom.replaceChildren(); strom.append(e); while (strom.children.length > 20) strom.firstElementChild!.remove(); } if (mal === 1) { app.sound.absorb(liste.length, 20, 1, 0); b.schlag(0, 0.12, undefined, 20); } }
    }
  };
  autom = schnell; if (schnell) eilig(); else naechst();
}
