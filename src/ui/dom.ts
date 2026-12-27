type Kid = Node | string | number | null | undefined | false;
/** Kleiner Baukasten: h('div.karte', {onclick}, …) */
export function h<K extends keyof HTMLElementTagNameMap>(sel: K | `${K}.${string}`, props?: Record<string, unknown> | null, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const [tag, ...cls] = sel.split('.');
  const e = document.createElement(tag as K);
  if (cls.length) e.className = cls.join(' ');
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) (e as unknown as Record<string, unknown>)[k] = v;
    else if (k === 'style') e.style.cssText = String(v);
    else if (k in e && k !== 'list' && k !== 'role') (e as unknown as Record<string, unknown>)[k] = v;
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  add(e, kids); return e;
}
export function add(e: Element, kids: Kid[]): void { for (const k of kids) if (k !== null && k !== undefined && k !== false) e.append(k instanceof Node ? k : String(k)); }
/** Text nur bei Änderung setzen, spart Layout-Arbeit */
export function txt(e: HTMLElement, s: string): void { if (e.textContent !== s) e.textContent = s; }
export function cls(e: Element, c: string, on: boolean): void { if (e.classList.contains(c) !== on) e.classList.toggle(c, on); }
export function css(e: HTMLElement, k: string, v: string): void { if (e.style.getPropertyValue(k) !== v) e.style.setProperty(k, v); }

const P: Record<string, string> = {
  skill: 'M12 2l2.4 6.1L21 9l-5 4.3L17.6 20 12 16.4 6.400 20 8 13.300 3 9l6.600-.900z',
  welt: 'M12 5.500a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM2.500 15.500c-1.600 2.700-.300 3.900 3 2.900M21.500 8.500c1.600-2.700.300-3.900-3-2.900',
  zahnrad: 'M12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M5.300 18.700l2.100-2.100M16.600 7.400l2.100-2.100',
  zu: 'M6 6l12 12M18 6L6 18', knall: 'M12 1.500l1.800 7 6.700-3-4.300 5.700 6.300 2.300-6.900 1 2.600 6.500-5.400-4.300L10 22.500l-.600-6.600-6.600 2.100 4.600-5.200L1.500 9.500l7 .200z',
  stern: 'M12 3v18M3 12h18M6 6l12 12M18 6L6 18', buch: 'M4 5c3-1.500 5.500-1.500 8 .500 2.500-2 5-2 8-.500v14c-3-1.500-5.500-1.500-8 .500-2.500-2-5-2-8-.500zM12 5.500v14',
  schloss: 'M6.500 11h11v9h-11zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', sonne: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1.500v2.500M12 20v2.500M1.500 12H4M20 12h2.500M4.600 4.600l1.700 1.700M17.700 17.700l1.700 1.700M4.600 19.400l1.700-1.700M17.700 6.300l1.700-1.700',
  frage: 'M9 9a3 3 0 1 1 4.500 2.600c-1 .600-1.500 1.200-1.500 2.400M12 17.500v.100', pokal: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4.500 3.200 4.800M17 6h3c0 3-1 4.500-3.200 4.800M12 14v4M8.500 20h7',
};
export function icon(n: string, size = 24): SVGSVGElement {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', String(size)); s.setAttribute('height', String(size)); s.setAttribute('aria-hidden', 'true'); s.classList.add('ico');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', P[n] ?? P.frage!); s.append(p); return s;
}
