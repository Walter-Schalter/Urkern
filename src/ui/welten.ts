import * as THREE from 'three';
import type { App } from '../app';
import { fmt, fmtMult } from '../core/num';
import { GEHEIM, GROESSEN, MUT, MUTATIONEN, NEBEL, SELTEN } from '../core/data/welt';
import { FAMILIEN, OFFENE, WELT, WELTEN } from '../core/data/welten';
import { albumBonus, albumZahl, anteilMutation, chanceGroesse, chanceMutation, chanceSelten, bildWuchs, staerke, type Welt, wertvoll } from '../core/welten';
import { stage } from '../core/data/stages';
import { cls, css, h, icon, txt } from './dom';
import { kachel, openFund } from './fund';
import { sheet } from './sheet';

type Reiter = 'umlauf' | 'nebel' | 'album';
let letzter: Reiter = 'umlauf', filter = 1, auchMut = false, ordnung = 0, albumY = 0;
const SEITE = 120;
const proz = (x: number): string => { const p = x * 100; return (p >= 10 ? p.toFixed(0) : p >= 1 ? p.toFixed(1) : p >= 0.01 ? p.toFixed(2) : p.toFixed(4)).replace('.', ',') + ' %'; };
const st = (x: number): string => fmt(x, x < 100 ? 1 : 0);
const nebelStart = (app: App, art: number | undefined, schnell: boolean): void => { const g = app.game; app.sound.start(); openFund(app, () => g.oeffne(art !== undefined && g.s.nebel[art]! > 0 ? art : undefined), art ?? Math.max(0, g.s.nebel.findIndex((n) => n > 0)), () => g.nebelZahl, schnell, () => { app.umlaufNeu(); void app.save(); openWelten(app, 'nebel'); }); };

export function openWelten(app: App, r: Reiter = letzter): void {
  const g = app.game, sh = sheet(app.ui, 'welten', 'Welten', { full: true, onClose: () => { app.panelUpdate = null; } }), inhalt = h('div.inhalt');
  const tabs = ([['umlauf', 'Umlauf'], ['nebel', 'Nebel'], ['album', 'Album']] as [Reiter, string][]).map(([id, name]) => { const z = h('span'), b = h('button', { role: 'tab', onclick: () => { app.sound.tap(); zeig(id); } }, name, z); return { id, b, z }; });
  sh.body.classList.add('welten'); sh.body.append(h('div.reiter', { role: 'tablist' }, ...tabs.map((t) => t.b)), inhalt);
  inhalt.onscroll = () => { if (letzter === 'album') albumY = inhalt.scrollTop; };
  const zeig = (id: Reiter): void => { letzter = id; for (const t of tabs) t.b.setAttribute('aria-selected', String(t.id === id)); mach(); inhalt.scrollTop = id === 'album' ? albumY : 0; };
  const mach = (): void => { const n = g.nebelZahl; txt(tabs[1]!.z, n ? String(n) : ''); inhalt.replaceChildren(...(letzter === 'umlauf' ? umlauf() : letzter === 'nebel' ? nebel() : album())); };

  const umlauf = (): (Node | string)[] => {
    const s = g.s, pl = g.plaetze(), ein = s.umlauf.map((i) => s.welten.find((x) => x.i === i)).filter((x): x is Welt => !!x).sort((a, b) => staerke(b) - staerke(a)), st0 = new Map(s.welten.map((x) => [x.i, staerke(x)])), rang = (x: Welt): number => WELTEN.indexOf(WELT[x.w]!), alle = [...s.welten].sort((a, b) => Number(b.f) - Number(a.f) || (ordnung === 1 ? b.i - a.i : ordnung === 2 ? rang(a) - rang(b) : 0) || st0.get(b.i)! - st0.get(a.i)!);
    if (!s.welten.length) return [h('div.leer', null, icon('welt', 54), h('b', null, 'Noch keine Welten'), h('span.leise', null, 'Öffne deine Nebel oder fang einen Weltkeim, der vorbeischwebt.'), g.nebelZahl ? h('button.knopf.stark', { onclick: () => zeig('nebel') }, 'Zu den Nebeln') : null)];
    const best = h('button.knopf.stark', { onclick: () => { g.beste(); app.sound.buy(true); app.vibePub(20); app.umlaufNeu(); mach(); } }, 'Beste einsetzen'); best.disabled = !g.besser();
    const plaetze = h('div.plaetze', null, ...Array.from({ length: pl }, (_, i) => (ein[i] ? kachel(app, ein[i]!.w, { g: ein[i]!.g, m: ein[i]!.m, f: ein[i]!.f, onclick: () => { app.sound.tap(); openWelt(app, ein[i]!.i); } }) : h('div.kachel.frei', null, h('small', null, 'frei')))));
    return [h('div.kopfz', null, h('b', null, `Materie ${fmtMult(1 + g.welt)}`), h('span', null, `${ein.length} von ${pl} Plätzen`)), plaetze, best, aufraeumen(),
      h('div.kopfz', null, h('b', null, 'Sammlung'), h('span', null, `${fmt(s.welten.reduce((a, x) => a + x.n, 0))} Welten`)),
      alle.length > 8 ? h('div.wahl', null, ...['Stärkste', 'Neueste', 'Familie'].map((t, i) => h('button', { 'aria-pressed': String(i === ordnung), onclick: () => { app.sound.tap(); ordnung = i; const y = inhalt.scrollTop; mach(); inhalt.scrollTop = y; } }, t))) : '', ...sammlung(alle)];
  };
  /** seitenweise, damit auch Tausende flüssig bleiben */
  const sammlung = (alle: Welt[]): Node[] => {
    const s = g.s, gitter = h('div.gitter'), mehr = h('button.knopf'); let n = 0;
    const weiter = (): void => {
      gitter.append(...alle.slice(n, n + SEITE).map((x) => { const e = kachel(app, x.w, { g: x.g, m: x.m, n: x.n, f: x.f, an: s.umlauf.includes(x.i), onclick: () => { app.sound.tap(); openWelt(app, x.i); } }); e.append(h('small', null, st(staerke(x)))); return e; }));
      n = Math.min(alle.length, n + SEITE); mehr.style.display = n < alle.length ? '' : 'none'; txt(mehr, `Mehr zeigen (${fmt(alle.length - n)})`);
    };
    mehr.onclick = () => { app.sound.tap(); weiter(); }; weiter(); return [gitter, mehr];
  };
  const aufraeumen = (): Node => {
    const s = g.s, box = h('div.karteb'), ziel = [...s.welten].filter((x) => x.f).sort((a, b) => staerke(b) - staerke(a))[0] ?? [...s.welten].sort((a, b) => staerke(b) - staerke(a))[0]!;
    const neu = (): void => {
      const u = g.uebrig(filter, ziel.i, auchMut), n = u.reduce((a, x) => a + x.n, 0), wert = u.reduce((a, x) => a.add(g.preis(x.x).mul(x.n)), g.s.matter.sub(g.s.matter));
      const v = h('button.knopf', { onclick: () => { g.verkaufe(u); app.sound.buy(true); app.vibePub(20); app.umlaufNeu(); mach(); } }, 'Verkaufen', h('small', null, `+${fmt(wert)} Materie`)), k = h('button.knopf', { onclick: () => krachen(app, ziel.i, u) }, 'Krachen lassen', h('small', null, `in ${WELT[ziel.w]!.name}`)); v.disabled = k.disabled = !n;
      box.replaceChildren(h('div.kopfz', null, h('b', null, 'Aufräumen'), h('span', null, n ? `${n} überzählige` : 'nichts überzählig')), h('div.wahl', null, ...SELTEN.slice(0, 4).map((x, i) => h('button', { 'aria-pressed': String(i <= filter), onclick: () => { app.sound.tap(); filter = i; neu(); } }, x.name))), h('div.wahl', null, h('button', { 'aria-pressed': String(auchMut), onclick: () => { app.sound.tap(); auchMut = !auchMut; neu(); } }, 'Auch einfache Mutationen')), h('div.reihe', null, v, k), h('span.leise', null, `Sicher sind Lieblinge, Eingesetzte, Gewachsene, ${auchMut ? 'Mutationen ab Diamond' : 'Mutationen'}, Giant, Colossal und alles ab Legendär.`));
    };
    neu(); return box;
  };

  const nebel = (): (Node | string)[] => {
    const s = g.s, n = g.nebelZahl;
    return [h('div.nebelreihe', null, ...NEBEL.map((a, i) => { const c = s.nebel[i]!, bild = h('canvas.wolke') as HTMLCanvasElement, b = h('button.nebelk', { 'aria-label': a.name, onclick: () => nebelStart(app, i, false) }, bild, h('b', null, a.name), h('span', null, c ? String(c) : '–')); css(b, '--c', a.col); b.disabled = !c; requestAnimationFrame(() => app.view.vorschau.male(bild, 'nebel' + i)); return b; })),
      h('p.leise.mitte', null, n ? 'Tippe auf einen Nebel, um ihn zu öffnen.' : `Beim Einsaugen treibt etwa jede Minute ein Nebel vorbei. Auch in Ruhe sammeln sich welche.`),
      n > 1 ? h('button.knopf.stark', { onclick: () => nebelStart(app, undefined, true) }, `Alle ${n} öffnen`, h('small', null, 'hält nur bei Seltenem an')) : '',
      chancen()];
  };
  const chancen = (): Node => {
    const da = (r: number): boolean => OFFENE.some((w) => w.selten === r && w.fam.ab <= g.s.bestStage), gl = NEBEL.map((_, i) => g.glueck(i)), reihe = (name: string, col: string, z: number[]): Node => h('div.zeilec', null, h('span', { style: `color:${col}` }, name), ...z.map((x) => h('span', null, x ? proz(x) : '–')));
    const kopf = (t: string): Node => h('div.zeilec.k', null, h('b', null, t), ...NEBEL.map((x) => h('span', null, x.name)));
    return h('details.karteb', null, h('summary', null, 'Chancen nachlesen'), kopf('Seltenheit'), ...SELTEN.slice(0, 6).map((x, r) => reihe(x.name, x.col, gl.map((q) => chanceSelten(q.glueck, da)[r]!))), kopf('Größe'), ...GROESSEN.map((x, i) => reihe(x.name, '#e8ecff', gl.map((q) => chanceGroesse(q.groesse, q.keinTiny, q.zweiWurf)[i]!))),
      kopf('Mutation'), ...MUTATIONEN.filter((m) => !m.geheim).map((m) => reihe(m.name, m.col, gl.map((q) => chanceMutation(q.mutation) * anteilMutation(m.id)))), h('p.leise', null, (g.hat('e2') ? `Mutierte Welten tragen in ${proz(g.hat('e2') * 0.12)} der Fälle zwei Mutationen. ` : '') + 'Lange Pechsträhnen gibt es nicht: Bleibt Gutes zu lange aus, kommt es von selbst. Manches steht hier nicht.'));
  };

  const album = (): Node[] => {
    const s = g.s, z = albumZahl(s), out: Node[] = [h('div.kopfz', null, h('b', null, `Kern ${fmtMult(1 + albumBonus(s))} für immer`), h('span', null, `${z.arten} Welten, ${z.eintraege} Einträge`)), h('span.leise', null, 'Jede neue Welt, Größe und Mutation macht deinen Kern dauerhaft stärker.')];
    for (const f of FAMILIEN) {
      const l = WELTEN.filter((w) => w.fam === f), offen = l.filter((w) => w.selten !== GEHEIM), n = offen.filter((w) => s.album[w.id]?.n).length; if (f.ab > s.bestStage && !n) { out.push(h('div.kopfz.fam', null, h('b.leise', null, '???'), h('span', null, `ab ${stage(f.ab).name}`))); continue; }
      const k = h('div.kopfz.fam', null, h('b', null, f.name), h('span', null, `${n} von ${offen.length}`)); css(k, '--c', f.col);
      out.push(k, h('div.gitter', null, ...l.map((w) => { const a = s.album[w.id]; if (!a?.n && w.selten === GEHEIM) return h('button.kachel.sil.geheim', { 'aria-label': 'Geheim', 'aria-expanded': 'false', onclick: (e: MouseEvent) => { app.sound.tap(); const b = e.currentTarget as HTMLElement, gi = b.parentElement!, da = gi.nextElementSibling, auf = !da?.classList.contains('raunen'); if (auf) { const p = h('p.raunen', null, w.hinweis ?? 'Das zeigt sich, wenn es so weit ist.'); gi.after(p); p.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } else da!.remove(); b.setAttribute('aria-expanded', String(auf)); } }, h('b', null, '?')); return kachel(app, w.id, { sil: !a?.n, onclick: () => { app.sound.tap(); openArt(app, w.id); } }); })));
    }
    return out;
  };
  app.panelUpdate = () => { if (letzter === 'nebel') txt(tabs[1]!.z, g.nebelZahl ? String(g.nebelZahl) : ''); };
  zeig(r);
}

/** Nahansicht: die Welt schwebt oben im echten Bild, unten stehen die Knöpfe */
function nah(app: App, name: string, w: string, g: number, m: number[], sil: boolean, zurueck: Reiter, k = 1): { sh: ReturnType<typeof sheet>; box: HTMLElement } {
  const b = app.view.buehne, sh = sheet(app.ui, 'welt', name, { full: true, onClose: () => { if (zu) return; zu = true; app.film = null; b.an = false; b.weg(); if (weiter) openWelten(app, zurueck); } }); let zu = false, weiter = true;
  sh.root.classList.add('klar'); const box = h('div.nahk'), griff = h('div.griff'); sh.body.classList.add('nah'); sh.body.append(griff, box);
  const s = SELTEN[WELT[w]!.selten]!; b.an = true; b.wolke = 0; b.dunkel = m.includes(5) ? 0.5 : 0; b.energie = 0.25; b.hoch = 1.7; b.farben(app.famCol(w), m.length ? MUT[m[0]!]!.col : s.col, true); b.ziel = 1; b.stelle(); void b.lade(w, m).then(() => { if (zu || !b.welt) return; if (sil) b.welt.schatten = true; b.auftritt(sil ? 1 : g, 0.6, k); });
  let px = 0, py = 0; griff.onpointerdown = (e) => { px = e.clientX; py = e.clientY; griff.setPointerCapture(e.pointerId); }; griff.onpointermove = (e) => { if (!e.buttons) return; b.dreh(e.clientX - px, e.clientY - py); px = e.clientX; py = e.clientY; };
  app.film = () => undefined; void weiter; return { sh, box };
}
export function openWelt(app: App, id: number, wuchs?: number): void {
  const g = app.game, x0 = g.s.welten.find((x) => x.i === id); if (!x0) { openWelten(app); return; }
  const d = WELT[x0.w]!, { sh, box } = nah(app, d.name, x0.w, x0.g, x0.m, false, 'umlauf', wuchs ?? bildWuchs(x0)); let sure = false, seit = 0;
  const upd = (): void => {
    const x = g.s.welten.find((y) => y.i === id); if (!x) { sh.close(); return; } const drin = g.s.umlauf.includes(id), s = SELTEN[d.selten]!;
    const ein = h('button.knopf.stark', { onclick: () => { if (g.setze(id, !drin)) { app.sound.buy(false); app.umlaufNeu(); } upd(); } }, drin ? 'Herausnehmen' : 'Einsetzen'), lb = h('button.knopf', { onclick: () => { id = g.liebling(id); app.sound.tap(); app.vibePub(15); upd(); } }, x.f ? '♥ Liebling' : '♡ Liebling');
    const u = g.uebrig(filter, id, auchMut), n = u.reduce((a, y) => a + y.n, 0), kr = h('button.knopf', { onclick: () => krachen(app, id, u, box, upd, (n2) => { id = n2; }) }, 'Krachen lassen', h('small', null, n ? `${n} überzählige hinein` : 'nichts überzählig')); kr.disabled = !n;
    const vk = h('button.knopf', { onclick: () => { if (wertvoll(x) && !sure) { sure = true; seit = performance.now(); upd(); return; } if (sure && performance.now() - seit < 700) return; /* Doppeltipp ist keine Bestätigung */ const p = g.preis(x); g.verkaufe([{ x, n: 1 }]); app.sound.buy(true); app.hud.note('+' + fmt(p)); app.umlaufNeu(); sure = false; if (g.s.welten.some((y) => y.i === id)) upd(); else sh.close(); } }, sure ? 'Wirklich verkaufen' : 'Verkaufen', h('small', null, x.f ? 'Liebling ist sicher' : `+${fmt(g.preis(x))}`)); vk.disabled = x.f;
    box.replaceChildren(h('div.kopfz', null, h('b', null, h('span', { style: `color:${s.col}` }, s.name), ` · ${GROESSEN[x.g]!.name}`, ...x.m.map((m) => h('span', { style: `color:${MUT[m]!.col}` }, ' ' + MUT[m]!.name))), h('span', null, x.n > 1 ? `${x.n} Stück` : d.fam.name)), h('p', null, d.text), h('div.werte', null, h('span', null, 'Stärke'), h('b', null, st(staerke(x))), x.k > 0 ? h('span', null, 'davon gewachsen') : null, x.k > 0 ? h('b', null, fmtMult(staerke(x) / staerke({ ...x, k: 0 }))) : null), h('div.reihe', null, ein, lb), h('div.reihe', null, kr, vk));
  };
  upd();
}
/** Krachen: Stücke fliegen nacheinander in die Zielwelt, sie wächst mit jedem Treffer */
function krachen(app: App, ziel: number, u: { x: Welt; n: number }[], box?: HTMLElement, fertig?: () => void, neuId?: (n: number) => void): void {
  const g = app.game, n = u.reduce((a, x) => a + x.n, 0); if (!n) return; const col = u.slice(0, 10).map(({ x }) => new THREE.Color(app.famCol(x.w))), alt = g.s.welten.find((x) => x.i === ziel)!, vor = staerke(alt), k0 = bildWuchs(alt), z = g.krache(ziel, u); if (!z) return; const k1 = bildWuchs(z); neuId?.(z.i); app.umlaufNeu();
  const los = (): void => { const b = app.view.buehne, k = Math.min(10, n); let t = 0, i = 0; app.film = (dt) => { t += dt; while (i < k && t > 0.25 + i * 0.13) { b.wachse(z.g, k0 + ((k1 - k0) * (i + 1)) / k); b.treffer(col[i % col.length]!); app.sound.krach(i++); app.vibePub(18); } if (i >= k && t > 0.6 + k * 0.13) { app.film = () => undefined; app.sound.buy(true); fertig?.(); app.hud.note(`Stärke ${st(vor)} → ${st(staerke(z))}`); } }; };
  if (box) { for (const b of box.querySelectorAll('button')) b.disabled = true; los(); } else { openWelt(app, z.i, k0); setTimeout(los, 350); }
}
/** Albumseite einer Art */
function openArt(app: App, id: string): void {
  const a = app.game.s.album[id], d = WELT[id]!, s = SELTEN[d.selten]!, da = !!a?.n, { box } = nah(app, da ? d.name : 'Unentdeckt', id, 1, [], !da, 'album');
  box.append(h('div.kopfz', null, h('b', { style: `color:${s.col}` }, s.name), h('span', null, d.fam.name)), h('p', null, da ? d.text : 'Ihr Umriss ist schon zu ahnen. Irgendwo in einem Nebel wartet sie.'),
    h('div.marken', null, ...GROESSEN.map((x, i) => { const e = h('span', null, x.name); cls(e, 'da', !!a && !!(a.g & (1 << i))); return e; })), h('div.marken', null, ...MUTATIONEN.filter((m) => !m.geheim || (a && a.m & (1 << m.id))).map((m) => { const on = !!a && !!(a.m & (1 << m.id)), e = h('span', null, m.name); cls(e, 'da', on); css(e, '--c', m.col); return e; })), da ? h('span.leise', null, `${a!.n}-mal gefunden`) : '');
}
