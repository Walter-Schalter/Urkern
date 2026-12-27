import { add, h, iconPath } from './dom';

export interface TreeNode { id: string; x: number; y: number; col: string; r: number; req: string[]; label: string; state: 'voll' | 'kaufbar' | 'teuer' | 'gesperrt' | 'zu'; sub: string; frac: number; icon: string }
const NS = 'http://www.w3.org/2000/svg';
const el = (n: string, a: Record<string, string | number>): SVGElement => { const e = document.createElementNS(NS, n); for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v)); return e; };

/** Verschieb- und zoombare Karte aus Knoten; für Skilltree und Sternenhimmel */
export class TreeMap {
  readonly root = h('div.karte.fang');
  private svg = el('svg', { class: 'netz' }) as SVGSVGElement; private g = el('g', {}); private lines = el('g', {}); private dots = el('g', {});
  private els = new Map<string, { g: SVGElement; ring: SVGElement; welle: SVGElement; sym: SVGElement; txt: SVGElement; sub: SVGElement }>();
  private wires: { a: string; b: string; e: SVGElement }[] = [];
  private tx = 0; private ty = 0; private k = 1; private ptrs = new Map<number, { x: number; y: number; sx: number; sy: number }>(); private moved = 0; private pinch = 0;
  constructor(private pick: (id: string) => void, private min = 0.35, private deco?: (g: SVGElement) => void, private rand = 700) {
    this.svg.append(this.g); this.g.append(this.lines, this.dots); this.root.append(this.svg); this.deco?.(this.lines);
    const r = this.root;
    r.addEventListener('pointerdown', (e) => { this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }); if (this.ptrs.size === 1) this.moved = 0; this.pinch = 0; });
    r.addEventListener('pointermove', (e) => {
      const p = this.ptrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; this.moved = Math.max(this.moved, Math.hypot(p.x - p.sx, p.y - p.sy), this.ptrs.size > 1 ? 99 : 0);
      if (this.ptrs.size === 1) { this.tx += dx; this.ty += dy; }
      else { const [a, b] = [...this.ptrs.values()]; if (!a || !b) return; const d = Math.hypot(a.x - b.x, a.y - b.y); if (this.pinch) this.zoom(d / this.pinch, (a.x + b.x) / 2, (a.y + b.y) / 2); this.pinch = d; this.tx += dx / 2; this.ty += dy / 2; }
      this.apply();
    });
    const up = (e: PointerEvent): void => {
      const tap = this.ptrs.size === 1 && this.moved < 14 && e.type === 'pointerup'; this.ptrs.delete(e.pointerId); this.pinch = 0;
      if (tap) this.tapAt(e.clientX, e.clientY);
    };
    r.addEventListener('pointerup', up); r.addEventListener('pointercancel', up); r.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') this.ptrs.delete(e.pointerId); });
    r.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom(e.deltaY < 0 ? 1.12 : 0.89, e.clientX, e.clientY); this.apply(); }, { passive: false });
  }
  /** großzügige Trefferfläche: der nächste Knoten in Daumennähe */
  private tapAt(cx: number, cy: number): void {
    const b = this.root.getBoundingClientRect(), x = (cx - b.left - this.tx) / this.k, y = (cy - b.top - this.ty) / this.k; let best = '', bd = 40 / Math.min(1, this.k);
    for (const n of this.nodes.values()) { if (n.state === 'zu') continue; const d = Math.hypot(n.x - x, n.y - y); if (d < bd) { bd = d; best = n.id; } }
    if (best) this.pick(best);
  }
  private zoom(f: number, cx: number, cy: number): void { const b = this.root.getBoundingClientRect(), k = Math.max(this.min, Math.min(1.8, this.k * f)), q = k / this.k; this.tx = cx - b.left - (cx - b.left - this.tx) * q; this.ty = cy - b.top - (cy - b.top - this.ty) * q; this.k = k; }
  /** Sichtbares ins Bild holen: alles oder nur die genannten Knoten */
  fit(ids?: string[], min = 0.66): void {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const n of this.nodes.values()) if (ids ? ids.includes(n.id) && n.state !== 'zu' : n.state !== 'zu' && n.state !== 'gesperrt') { x0 = Math.min(x0, n.x); x1 = Math.max(x1, n.x); y0 = Math.min(y0, n.y); y1 = Math.max(y1, n.y); }
    if (x0 > x1) return; const b = this.root.getBoundingClientRect(), k = Math.max(min, Math.min(1, b.width / (x1 - x0 + 130), b.height / (y1 - y0 + 110))); this.center((x0 + x1) / 2, (y0 + y1) / 2 + 8, k);
  }
  /** Kauf: Licht läuft die Verbindung entlang und der Knoten schlägt eine Welle */
  bought(id: string): void {
    const e = this.els.get(id); if (!e) return; e.welle.setAttribute('class', 'welle'); void (e.g as SVGGraphicsElement).getBoundingClientRect(); e.welle.setAttribute('class', 'welle an');
    for (const w of this.wires) if (w.b === id && this.nodes.get(w.a)?.state !== 'zu') { const c = w.e.cloneNode() as SVGElement; c.setAttribute('class', 'fluss'); this.lines.append(c); setTimeout(() => c.remove(), 440); }
  }
  private apply(): void {
    // Die Karte lässt sich nie ganz aus dem Bild schieben
    const b = this.root.getBoundingClientRect(); const m = this.rand * this.k; this.tx = Math.max(60 - m, Math.min(b.width - 60 + m, this.tx)); this.ty = Math.max(60 - m, Math.min(b.height - 60 + m, this.ty));
    this.root.classList.toggle('fern', this.k < 0.42);
    this.g.setAttribute('transform', `translate(${this.tx.toFixed(1)} ${this.ty.toFixed(1)}) scale(${this.k.toFixed(3)})`);
  }
  center(x: number, y: number, k = this.k): void { const b = this.root.getBoundingClientRect(); this.k = k; this.tx = b.width / 2 - x * k; this.ty = b.height / 2 - y * k; this.apply(); }
  /** sanft hinschieben, nur wenn die Stelle am Rand oder außerhalb liegt */
  zeige(x: number, y: number): void { const b = this.root.getBoundingClientRect(), sx = this.tx + x * this.k, sy = this.ty + y * this.k; if (sx < 70 || sx > b.width - 70 || sy < 60 || sy > b.height - 80) this.center(x, y); }
  private nodes = new Map<string, TreeNode>();
  sel = '';
  update(list: TreeNode[]): void {
    for (const n of list) {
      let e = this.els.get(n.id);
      if (!e) {
        const g = el('g', { transform: `translate(${n.x.toFixed(1)} ${n.y.toFixed(1)})` }), body = el('circle', { r: n.r, class: 'k' }), ring = el('circle', { r: n.r + 5, class: 'ring', transform: 'rotate(-90)', pathLength: 100 });
        const t = el('text', { y: n.r + 26, class: 't' }), q = n.r * 0.74, sub = el('text', { x: q, y: q + 4.5, class: 's' }), z = n.r / 15;
        const sym = el('path', { d: iconPath(n.icon), class: 'sym', transform: `scale(${z.toFixed(2)}) translate(-12 -12)` }), welle = el('circle', { r: n.r, class: 'welle' }); add(g, [welle, ring, body, sym, el('circle', { cx: q, cy: q, r: 11.5, class: 'marke' }), sub, t]); this.dots.append(g);
        for (const r of n.req) { const w = el('line', {}); this.lines.append(w); this.wires.push({ a: r, b: n.id, e: w }); }
        e = { g, ring, welle, sym, txt: t, sub }; this.els.set(n.id, e);
      }
      const old = this.nodes.get(n.id);
      if (!old || old.state !== n.state || !old.sub !== !n.sub || this.selOld !== this.sel) { e.g.setAttribute('class', 'kn ' + n.state + (n.id === this.sel ? ' sel' : '') + (n.sub ? '' : ' ohne')); (e.g as unknown as HTMLElement).style.setProperty('--c', n.col); }
      if (old && old.icon !== n.icon) e.sym.setAttribute('d', iconPath(n.icon));
      if (!old || old.label !== n.label) e.txt.textContent = n.label; if (!old || old.sub !== n.sub) e.sub.textContent = n.sub;
      const f = Math.round(n.frac * 100); if (!old || Math.round(old.frac * 100) !== f) e.ring.setAttribute('stroke-dasharray', `${f} 100`);
      this.nodes.set(n.id, n);
    }
    for (const w of this.wires) {
      const a = this.nodes.get(w.a), b = this.nodes.get(w.b); if (!a || !b) continue; const c = a.state === 'zu' || b.state === 'zu' ? 'zu' : b.state === 'voll' || (b.frac > 0 && a.frac > 0) ? 'an' : 'aus';
      if (w.e.getAttribute('class') === c) continue; const d = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
      for (const [k, v] of Object.entries({ x1: a.x + ux * a.r, y1: a.y + uy * a.r, x2: b.x - ux * b.r, y2: b.y - uy * b.r, class: c })) w.e.setAttribute(k, String(v)); (w.e as unknown as HTMLElement).style.setProperty('--c', b.col);
    }
    this.selOld = this.sel;
  }
  private selOld = '';
}
