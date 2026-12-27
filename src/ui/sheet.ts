import { h, icon } from './dom';
/** Blatt von unten; nur eines zugleich, Zurück-Taste schließt */
export interface Sheet { root: HTMLElement; body: HTMLElement; close: () => void; update?: () => void; name: string }
let open: Sheet | null = null;
export const current = (): Sheet | null => open;
export function sheet(host: HTMLElement, name: string, title: string, opt: { full?: boolean; onClose?: () => void; noX?: boolean } = {}): Sheet {
  open?.close();
  const body = h('div.rolle');
  const root = h('div.blatt.fang', { role: 'dialog', 'aria-label': title, onclick: (e: MouseEvent) => { if (e.target === root && !opt.noX) s.close(); } },
    h('section', null, h('header', null, h('h2', null, title), opt.noX ? null : h('button.x', { 'aria-label': 'Schließen', onclick: () => s.close() }, icon('zu'))), body));
  if (opt.full) root.classList.add('voll');
  let done = false;
  const s: Sheet = { root, body, name, close: () => { if (done) return; done = true; if (open === s) open = null; root.classList.remove('an'); root.style.pointerEvents = 'none'; setTimeout(() => root.remove(), 240); opt.onClose?.(); } };
  open = s; host.append(root); requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('an')));
  history.pushState({ blatt: name }, '');
  return s;
}
addEventListener('popstate', () => open?.close());
