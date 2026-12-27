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
  zahnrad: 'M4 7h9M19 7h1M16 4.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM4 17h1M11 17h9M8 14.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z',
  zu: 'M6 6l12 12M18 6L6 18', knall: 'M12 1.500l1.800 7 6.700-3-4.300 5.700 6.300 2.300-6.900 1 2.600 6.500-5.400-4.300L10 22.500l-.600-6.600-6.600 2.100 4.600-5.200L1.500 9.500l7 .200z',
  stern: 'M12 3v18M3 12h18M6 6l12 12M18 6L6 18', buch: 'M4 5c3-1.500 5.500-1.500 8 .500 2.500-2 5-2 8-.500v14c-3-1.500-5.500-1.500-8 .500-2.500-2-5-2-8-.500zM12 5.500v14',
  schloss: 'M6.500 11h11v9h-11zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', sonne: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1.500v2.500M12 20v2.500M1.500 12H4M20 12h2.500M4.600 4.600l1.700 1.700M17.700 17.700l1.700 1.700M4.600 19.400l1.700-1.700M17.700 6.300l1.700-1.700',
  stern2: 'M12 2.500l2.300 7.200 7.200 2.300-7.200 2.300L12 21.500l-2.300-7.200L2.500 12l7.200-2.300z',
  urkraft: 'M12 2.500c1 4 5.500 6 5.500 11.500a5.500 5.500 0 0 1-11 0c0-2.500 1.300-4 2.500-5.500.300 1.500 1 2.300 2 2.500 0-3-.500-5.500 1-8.500z', plaetze: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', nebel: 'M7 18.500a4 4 0 0 1-.500-8 5.500 5.500 0 0 1 10.700-1A4.500 4.500 0 0 1 17 18.500z',
  mitte: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5M12 11v2M11 12h2',
  // Wirkungen im Skilltree
  kraft: 'M12 4v9M8 9.500l4 4 4-4M5 19.500a9 9 0 0 1 14 0', materie: 'M12 3l7.500 4.500v9L12 21l-7.500-4.500v-9zM4.500 7.500L12 12l7.500-4.500M12 12v9', reach: 'M12 10.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zM7.500 7.500a6.400 6.400 0 0 0 0 9M16.500 7.500a6.400 6.400 0 0 1 0 9M4.500 4.500a10.600 10.600 0 0 0 0 15M19.500 4.500a10.600 10.600 0 0 1 0 15',
  speed: 'M4 6l6 6-6 6M12 6l6 6-6 6', serie: 'M4 18l5-6 4 3 7-9M15 6h5v5', halten: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4.500l3 2', fern: 'M3 12h11M10 7.500l4.500 4.500L10 16.500M19 5v14', schub: 'M3 8h9M3 12h13M3 16h9M15 7l5 5-5 5',
  kette: 'M7 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM17 4a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM17 15a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM9.500 10.500l5-3M9.500 13.500l5 3', brocken: 'M12 3l3 6-2 3 3 3-4 6M5 7l4 2-2 5 3 4M19 8l-2 4 2 5', puls: 'M12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',
  echo: 'M9 6a6 6 0 1 0 0 12A6 6 0 0 0 9 6zM15 6.300a6 6 0 0 1 0 11.400', funkel: 'M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z', perle: 'M5 13a2.300 2.300 0 1 0 0 4.600A2.300 2.300 0 0 0 5 13zM12 7.500a2.300 2.300 0 1 0 0 4.600 2.300 2.300 0 0 0 0-4.600zM19 4a2.300 2.300 0 1 0 0 4.600A2.300 2.300 0 0 0 19 4zM7 14l3-2.500M14 8.500l3-1.500', gold: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8l1.200 2.700 2.800.300-2.100 1.900.600 2.900L12 14.300l-2.500 1.500.600-2.900L8 11l2.800-.300z',
  afk: 'M19 14.500A8 8 0 0 1 9.500 5a7.500 7.500 0 1 0 9.500 9.500z', spar: 'M4 19h16M6 19v-5M11 19V10M16 19V5', aktiv: 'M13 2L5 13.500h6L10 22l9-12.500h-6.500z', glueck: 'M12 12c-2-5-8-4-7 0 .800 2.500 4 2 7 0zM12 12c2-5 8-4 7 0-.800 2.500-4 2-7 0zM12 12c-3 3-2 7 0 8 2-1 3-5 0-8z',
  dicht: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 1.500V6M12 18v4.500M1.500 12H6M18 12h4.500', finger: 'M9 12.500V5a1.700 1.700 0 0 1 3.400 0v6l4.800 1c1.300.300 2 1.300 1.800 2.600l-.800 4.400c-.200 1.200-1 2-2.200 2h-4c-1 0-1.800-.400-2.400-1.200L5.500 14.500c-.900-1.300.700-2.800 2-1.900z',
  presse: 'M4 4h16M4 20h16M12 6.500V10M9.500 8L12 10.500 14.500 8M12 17.500V14M9.500 16l2.500-2.500 2.500 2.500', atom: 'M12 10.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zM12 7.500c5.500 0 10 2 10 4.500s-4.500 4.500-10 4.500S2 14.500 2 12s4.500-4.500 10-4.500zM8.100 9.800C10.900 5 14.800 2.100 17 3.300s1.700 6.100-1.100 10.900S9.200 21.900 7 20.700s-1.700-6.100 1.100-10.900z',
  filter: 'M3.500 4.500h17L14 12.500V20l-4-2v-5.500z', flamme: 'M12 2.500c1 4 5.500 6 5.500 11.500a5.500 5.500 0 0 1-11 0c0-2.500 1.300-4 2.500-5.500.300 1.500 1 2.300 2 2.500 0-3-.500-5.500 1-8.500z', tausch: 'M4 8.500h14M14.500 5L18 8.500 14.500 12M20 15.500H6M9.500 12L6 15.500 9.500 19',
  ruhe: 'M4 13c2.500-3 5.500-3 8 0s5.500 3 8 0M4 18c2.500-3 5.500-3 8 0s5.500 3 8 0M12 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', wolke: 'M7 18.500a4 4 0 0 1-.500-8 5.500 5.500 0 0 1 10.700-1A4.500 4.500 0 0 1 17 18.500z', wind: 'M3 9h11a2.700 2.700 0 1 0-2.700-2.700M3 13h15a2.700 2.700 0 1 1-2.700 2.700M3 17h7', schlaf: 'M4 6h6l-6 7h6M13 11h7l-7 8.500h7',
  frage: 'M9 9a3 3 0 1 1 4.500 2.600c-1 .600-1.500 1.200-1.500 2.400M12 17.500v.100', pokal: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4.500 3.200 4.800M17 6h3c0 3-1 4.500-3.200 4.800M12 14v4M8.500 20h7',
};
export const iconPath = (n: string): string => P[n] ?? P.frage!;
export function icon(n: string, size = 24): SVGSVGElement {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', String(size)); s.setAttribute('height', String(size)); s.setAttribute('aria-hidden', 'true'); s.classList.add('ico');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', P[n] ?? P.frage!); s.append(p); return s;
}
