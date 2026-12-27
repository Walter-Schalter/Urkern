import { h, icon } from './dom';
/** Blatt von unten; nur eines zugleich, die Zurück-Taste schließt es */
export interface Sheet { root: HTMLElement; body: HTMLElement; close: () => void; update?: () => void; name: string; fixed: boolean }
let open: Sheet | null = null;
let ignore = 0;
export const current = (): Sheet | null => open;
export function sheet(host: HTMLElement, name: string, title: string, opt: { full?: boolean; onClose?: () => void; noX?: boolean } = {}): Sheet {
  open?.close();
  const body = h('div.rolle');
  const root = h('div.blatt.fang', { role: 'dialog', 'aria-label': title, onclick: (e: MouseEvent) => { if (e.target === root && !opt.noX) s.close(); } },
    h('section', null, h('header', null, h('h2', null, title), opt.noX ? null : h('button.x', { 'aria-label': 'Schließen', onclick: () => s.close() }, icon('zu'))), body));
  if (opt.full) root.classList.add('voll');
  let done = false;
  const s: Sheet = {
    root, body, name, fixed: !!opt.noX, close: () => {
      if (done) return; done = true; if (open === s) open = null;
      root.classList.remove('an'); root.style.pointerEvents = 'none'; setTimeout(() => root.remove(), 240);
      opt.onClose?.();
      // Verlaufseintrag wieder entfernen, falls kein neues Blatt übernimmt
      setTimeout(() => { if (!open && (history.state as { blatt?: string } | null)?.blatt) { ignore++; history.back(); } }, 30);
    },
  };
  open = s; host.append(root); requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('an')));
  if ((history.state as { blatt?: string } | null)?.blatt) history.replaceState({ blatt: name }, ''); else history.pushState({ blatt: name }, '');
  return s;
}
addEventListener('popstate', () => {
  if (ignore > 0) { ignore--; return; }
  if (!open) return;
  if (open.fixed) history.pushState({ blatt: open.name }, ''); else open.close();
});
