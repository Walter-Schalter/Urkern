import type { App } from '../app';
import { fromText, toText } from '../core/save';
import { fmtTime } from '../core/num';
import { allSlots } from '../platform/storage';
import { h } from './dom';
import { sheet } from './sheet';

export function openSettings(app: App): void {
  const st = app.game.s.set;
  const sh = sheet(app.ui, 'einstellungen', 'Einstellungen');
  const slider = (name: string, key: 'sound' | 'music'): HTMLElement => h('label.feld', null, name, h('input', { type: 'range', min: '0', max: '1', step: '0.05', value: String(st[key]), oninput: (e: Event) => { st[key] = Number((e.target as HTMLInputElement).value); app.applySettings(); if (key === 'sound') app.sound.tap(); } }));
  const sw = (name: string, sub: string, key: 'vibe' | 'shake' | 'flash' | 'short'): HTMLElement => { const b = h('button.schalter', { role: 'switch', 'aria-label': name, 'aria-checked': String(st[key]), onclick: () => { st[key] = !st[key]; b.setAttribute('aria-checked', String(st[key])); app.applySettings(); } }); return h('div.feld', null, h('span', null, name, h('br'), h('small', null, sub)), b); };
  const names = { auto: 'Automatisch', niedrig: 'Niedrig', mittel: 'Mittel', hoch: 'Hoch', akku: 'Akku sparen' } as const;
  const gfx = h('div.wahl', null, ...(Object.keys(names) as (keyof typeof names)[]).map((k) => h('button', { 'aria-pressed': String(st.gfx === k), onclick: (e: Event) => { st.gfx = k; for (const b of gfx.children) b.setAttribute('aria-pressed', 'false'); (e.currentTarget as Element).setAttribute('aria-pressed', 'true'); app.applySettings(); } }, names[k])));
  sh.body.append(slider('Klänge', 'sound'), slider('Musik', 'music'), sw('Vibration', 'Leichtes Tippen beim Einsaugen', 'vibe'), sw('Wackeln', 'Bild bebt bei großen Momenten', 'shake'), sw('Blitze', 'Helles Aufleuchten', 'flash'), sw('Kurze Animationen', 'Große Momente gehen schneller vorbei', 'short'),
    h('div.feld', { style: 'display:grid;padding:12px 0' }, h('span', null, 'Grafik'), gfx),
    h('div', { style: 'display:grid;gap:10px;padding:14px 0' }, h('span', null, 'Spielstand ', h('small.leise', null, `· gespielt: ${fmtTime(app.game.s.tActive)} aktiv`)),
      h('div.reihe', null, h('button.knopf', { onclick: () => void saveFile(app) }, 'Als Datei sichern'), h('button.knopf', { onclick: () => pickFile(app) }, 'Datei laden')),
      h('div.reihe', null, h('button.knopf', { onclick: () => textSheet(app) }, 'Als Text'), h('button.knopf', { onclick: () => void copies(app) }, 'Sicherungskopien'))),
    h('p.leise.mitte', null, `Version ${__BUILD__}`));
}
async function saveFile(app: App): Promise<void> {
  const d = new Date(app.now()); const n = `urkern-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.txt`;
  const url = URL.createObjectURL(new Blob([app.saveText()], { type: 'text/plain' }));
  const a = h('a', { href: url, download: n }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
function pickFile(app: App): void {
  const i = h('input', { type: 'file', accept: '.txt,text/plain', onchange: async () => { const f = i.files?.[0]; if (f) confirmLoad(app, await f.text()); } }); i.click();
}
/** Vor dem Laden immer nachfragen und den alten Stand sichern */
export function confirmLoad(app: App, raw: string): void {
  let info: string; let text = '';
  try { text = fromText(raw); info = app.describe(text); } catch (e) { const s = sheet(app.ui, 'fehler', 'Das hat nicht geklappt', { onClose: () => app.rescueAgain() }); s.body.append(h('p', null, (e as Error).message), h('p.leise', null, 'Dein jetziger Stand ist unverändert.')); return; }
  let took = false;
  const s = sheet(app.ui, 'laden', 'Diesen Stand laden?', { onClose: () => { if (!took) app.rescueAgain(); } });
  s.body.append(h('p', null, info), h('p.leise', null, 'Dein jetziger Stand bleibt als Sicherungskopie erhalten.'), h('div.reihe', null, h('button.knopf', { onclick: () => s.close() }, 'Abbrechen'), h('button.knopf.stark', { onclick: () => { took = true; s.close(); void app.importText(text); } }, 'Laden')));
}
function textSheet(app: App): void {
  const s = sheet(app.ui, 'text', 'Spielstand als Text');
  const out = h('textarea', { readOnly: true, value: toText(app.saveText()), 'aria-label': 'Dein Spielstand' }); const inp = h('textarea', { placeholder: 'Text hier einfügen', 'aria-label': 'Text zum Laden' });
  const copy = h('button.knopf', { onclick: async () => { out.select(); try { await navigator.clipboard.writeText(out.value); copy.textContent = 'Kopiert'; } catch { document.execCommand('copy'); copy.textContent = 'Markiert'; } } }, 'Kopieren');
  s.body.append(h('div', { style: 'display:grid;gap:10px' }, out, copy, inp, h('button.knopf', { onclick: () => { if (inp.value.trim()) confirmLoad(app, inp.value); } }, 'Text laden')));
}
export async function copies(app: App, broken = false): Promise<void> {
  const list = (await allSlots()).filter((x) => x.key !== 'aktuell').sort((a, b) => b.time - a.time).filter((x, i, l) => l.findIndex((y) => y.time === x.time) === i);
  const s = sheet(app.ui, 'kopien', broken ? 'Spielstand retten' : 'Sicherungskopien', { noX: broken });
  if (broken) s.body.append(h('p', null, 'Der letzte Stand lässt sich nicht lesen. Er wird aufgehoben, nichts geht verloren. Wähle eine Kopie:'));
  let n = 0;
  for (const c of list) {
    let info: string; try { info = app.describe(c.text); } catch { continue; } n++;
    s.body.append(h('div.feld', null, h('span', null, new Date(c.time).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' }), h('br'), h('small', null, (c.note ? c.note + ' · ' : '') + info)), h('button.knopf', { onclick: () => { if (broken) { s.close(); void app.importText(c.text); } else confirmLoad(app, c.text); } }, 'Laden')));
  }
  if (!n) s.body.append(h('p.leise', null, 'Noch keine Kopien vorhanden.'));
  if (broken) s.body.append(h('div.reihe', { style: 'padding-top:14px' }, h('button.knopf', { onclick: () => pickFile(app) }, 'Datei laden'), h('button.knopf', { onclick: () => { s.close(); app.freshStart(); } }, 'Neu beginnen')));
}
