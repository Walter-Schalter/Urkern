import type { App } from '../app';
import { fmt, fmtMult } from '../core/num';
import { BAL } from '../core/balance';
import { staerke } from '../core/welten';
import { stage } from '../core/data/stages';
import { FILM } from '../render/urknall';
import { cls, css, h, txt } from './dom';
import { kachel } from './fund';
import { sheet } from './sheet';

const mal = (x: number): string => '×' + (Math.round(x * 10) / 10).toFixed(1).replace('.', ',');
/** Schalter für alles, was von allein laufen kann. Nur, was am Himmel schon leuchtet. */
export const AUTO: { stern: string; key: 'kauf' | 'weg' | 'nebel' | 'beste' | 'verkauf' | 'krach'; name: string }[] = [
  { stern: 'b1', key: 'kauf', name: 'Skilltree kaufen' }, { stern: 'b5', key: 'weg', name: 'Weg wählen' }, { stern: 'b2', key: 'nebel', name: 'Nebel öffnen' }, { stern: 'b3', key: 'beste', name: 'Beste Welten einsetzen' }, { stern: 'b4', key: 'verkauf', name: 'Überzählige verkaufen' }, { stern: 'b7', key: 'krach', name: 'Überzählige in den stärksten Liebling' },
];
export function autoFelder(app: App, nur?: string): HTMLElement[] {
  const g = app.game, a = g.s.auto, out: HTMLElement[] = [];
  for (const x of AUTO) if (g.hat(x.stern) && (!nur || nur === x.stern)) { const b = h('button.schalter', { role: 'switch', 'aria-label': x.name, 'aria-checked': String(a[x.key]), onclick: () => { a[x.key] = !a[x.key]; b.setAttribute('aria-checked', String(a[x.key])); app.sound.tap(); void app.save(); } }); out.push(h('div.feld', null, x.name, b)); }
  if (g.hat('b6') && (!nur || nur === 'b6')) {
    const l = [0, 1.5, 2, 2.5, 3], w = h('div.wahl', null, ...l.map((v) => h('button', { 'aria-pressed': String(a.urknall === v), onclick: (e: MouseEvent) => { a.urknall = v; for (const q of w.children) q.setAttribute('aria-pressed', String(q === e.currentTarget)); app.sound.tap(); void app.save(); } }, v ? mal(v) : 'Aus')));
    out.push(h('div.feld.hoch', null, h('span', null, 'Urknall von allein', h('small', null, 'ab diesem Faktor')), w));
  }
  return out;
}

export function openUrknall(app: App): void {
  const g = app.game, s = g.s, auf = performance.now(); let wahl = new Set(g.mitVorschlag());
  const sh = sheet(app.ui, 'urknall', 'Urknall', { full: true, onClose: () => { app.panelUpdate = null; } }); sh.body.classList.add('knallb');
  const faktor = h('b'), unter = h('span'), kraft = h('b'), bar = h('div.balken', null, h('i')), warum = h('p.leise'), los = h('button.knopf.stark.gross2'), platz = h('span'), git = h('div.gitter');
  const zeig = (): void => {
    const f = g.urFaktor(), ok = g.urBereit(); txt(faktor, mal(f)); txt(unter, 'stärker, für immer'); txt(kraft, '+' + fmt(ok || f > 1.02 ? g.urGewinn() : 0) + ' Urkraft'); css(bar, '--p', Math.min(1, (f - 1) / (BAL.urknall.rat - 1)).toFixed(3));
    txt(warum, !g.urReif() ? 'Dein Kern sammelt noch Kraft für seinen ersten Urknall. Wachse einfach weiter.' : !ok ? `Ab ${mal(BAL.urknall.moeglich)} kannst du zünden. Wachse noch ein Stück, dann lohnt es sich.` : !g.urRat() ? 'Möglich. Mit etwas mehr Masse bringt er noch mehr.' : f < BAL.urknall.rat ? 'Guter Zeitpunkt: Dieser Run wird langsamer, danach geht es wieder schneller.' : 'Ein guter Zeitpunkt. Der nächste Run rast an den alten Stufen vorbei.');
    los.disabled = !ok; txt(los, ok ? 'Urknall zünden' : 'Noch nicht bereit'); cls(los, 'bereit', g.urRat());
  };
  const welten = (): void => {
    const p = g.mitPlaetze(), l = [...s.welten].sort((a, b) => Number(wahl.has(b.i)) - Number(wahl.has(a.i)) || Number(b.f) - Number(a.f) || staerke(b) - staerke(a)).slice(0, 24); txt(platz, `${wahl.size} von ${p} Plätzen`);
    git.replaceChildren(...l.map((x) => { const k = kachel(app, x.w, { g: x.g, m: x.m, f: x.f, an: wahl.has(x.i), onclick: () => { if (wahl.has(x.i)) wahl.delete(x.i); else { if (wahl.size >= p) wahl = new Set([...wahl].slice(0, p - 1)); wahl.add(x.i); } app.sound.tap(); for (const [i, q] of l.entries()) cls(git.children[i]!, 'drin', wahl.has(q.i)); for (const [i, q] of l.entries()) cls(git.children[i]!, 'blass', !wahl.has(q.i)); txt(platz, `${wahl.size} von ${p} Plätzen`); } }); cls(k, 'blass', !wahl.has(x.i)); return k; }));
  };
  const zeile = (a: string, ...b: string[]): HTMLElement => h('div.liste', null, h('b', null, a), ...b.map((x) => h('span', null, x)));
  const extra = [g.hat('h3') ? 'Ein anderer Weg als zuletzt gibt ein Viertel mehr Urkraft.' : '', g.hat('h4') ? 'Ein neuer Größenrekord gibt die Hälfte mehr Urkraft.' : ''].filter(Boolean), auto = autoFelder(app);
  los.onclick = () => { if (!g.urBereit() || performance.now() - auf < 700) return; const mit = [...wahl]; sh.close(); app.knall(mit); };
  sh.body.append(h('div.inhalt', null, h('div.knallk', null, faktor, unter, bar, kraft, warum),
    h('div.dreier', null, zeile('Neu dazu', 'dauerhafte Stärke', 'Urkraft für Sterne'), zeile('Das bleibt', 'Sterne und Urkraft', 'Album und Nebel', 'gewählte Welten', 'erreichte Stufen'), zeile('Beginnt neu', 'Masse und Materie', 'Skilltree und Weg', 'übrige Welten')),
    ...extra.map((x) => h('p.leise', null, x)),
    s.welten.length ? h('div.karteb', null, h('div.kopfz', null, h('b', null, 'Kommen mit'), platz), git) : '',
    auto.length ? h('div.karteb', null, h('b', null, 'Läuft von allein'), ...auto) : '', s.urknalle ? h('p.leise', null, `Bisher ${s.urknalle === 1 ? 'ein Urknall' : s.urknalle + ' Urknalle'}, zusammen ${fmtMult(10 ** Math.min(300, s.dauer))} stärker.`) : ''), los);
  app.panelUpdate = zeig; zeig(); welten();
}

/** Film: Kollaps, Stille, Knall. Antippen springt zum Knall und danach ins Spiel. */
export function knallFilm(app: App, alt: number, r: { gewinn: string; faktor: number }, kurz: boolean, fertig: () => void): void {
  const v = app.view, k = v.urknall, set = app.game.s.set, q = kurz ? 0.45 : 1, a = stage(alt), n = app.game.s.stage, b = stage(n);
  const sh = sheet(app.ui, 'urknallfilm', 'Urknall', { full: true, noX: true, onClose: () => ende() }); sh.root.classList.add('klar'); sh.root.querySelector('header')!.remove(); sh.body.classList.add('knallf');
  const text = h('div.knallt', null, h('span', null, `Urknall ${app.game.s.urknalle}`), h('b', null, mal(r.faktor)), h('span', null, 'stärker, für immer'), h('em', null, `+${r.gewinn} Urkraft`)); sh.body.append(text);
  let t = 0, bereit = false, geknallt = false, zu = false, seit = performance.now(); const T0 = FILM.kollaps * q, T1 = T0 + FILM.stille * q, T2 = T1 + (kurz ? 2.7 : FILM.knall);
  const ende = (): void => { if (zu) return; zu = true; app.film = null; k.an = false; k.weg(); app.sound.still(false); fertig(); };
  k.an = true; app.sound.still(true); void k.lade(alt, n, { a: a.sky[1], b: a.sky[2], n: b.sky[2] }).then(() => { if (!bereit) { bereit = true; app.sound.kollaps(T0); } }); setTimeout(() => { bereit = true; }, 2500);
  sh.body.onclick = () => { if (performance.now() - seit < 450) return; seit = performance.now(); if (t < T1) { t = T1; bereit = true; } else sh.close(); };
  let brumm = 0;
  app.film = (dt) => {
    if (bereit) t += dt; const z = Math.min(1, t / T0), s = t > T0 ? Math.min(1, (t - T0) / (0.14 * q)) : 0; let kn = t >= T1 ? t - T1 : -1; if (kurz && kn > 0) kn *= 1.45;
    if (z < 1 && (brumm += dt * (2 + 9 * z)) > 1) { brumm = 0; app.vibePub(8 + 22 * z); }
    if (kn >= 0 && !geknallt) { geknallt = true; k.knall(v.teile); app.sound.knall(); app.vibePub(400); if (set.flash) app.hud.blitz(0.9); setTimeout(() => text.classList.add('an'), kurz ? 450 : 1300); if (!kurz) setTimeout(() => text.classList.add('klein'), 3300); }
    k.update(dt, z * z * (0.4 + 0.6 * z), s, kn, 1.3, v.px, v.shakeOn, set.flash); if (t > T2) sh.close();
  };
}
