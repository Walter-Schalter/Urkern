import { add, h } from './dom';

export interface TreeNode { id: string; x: number; y: number; col: string; r: number; req: string[]; label: string; state: 'voll' | 'kaufbar' | 'teuer' | 'gesperrt' | 'zu'; sub: string; frac: number }
const NS = 'http://www.w3.org/2000/svg';
const el = (n: string, a: Record<string, string | number>): SVGElement => { const e = document.createElementNS(NS, n); for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v)); return e; };

/** Verschieb- und zoombare Karte aus Knoten; für Skilltree und Sternenhimmel */
export class TreeMap {
  readonly root = h('div.karte.fang');
  private svg = el('svg', { class: 'netz' }) as SVGSVGElement; private g = el('g', {}); private lines = el('g', {}); private dots = el('g', {});
  private els = new Map<string, { g: SVGElement; ring: SVGElement; body: SVGElement; txt: SVGElement; sub: SVGElement }>();
  private wires: { a: string; b: string; e: SVGElement }[] = [];
  private tx = 0; private ty = 0; private k = 1; private ptrs = new Map<number, { x: number; y: number }>(); private moved = 0; private pinch = 0;
  constructor(private pick: (id: string) => void, private min = 0.35, private deco?: (g: SVGElement) => void) {
    this.svg.append(this.g); this.g.append(this.lines, this.dots); this.root.append(this.svg); this.deco?.(this.lines);
    const r = this.root;
    r.addEventListener('pointerdown', (e) => { this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (this.ptrs.size === 1) this.moved = 0; this.pinch = 0; });
    r.addEventListener('pointermove', (e) => {
      const p = this.ptrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; this.moved += Math.abs(dx) + Math.abs(dy);
      if (this.ptrs.size === 1) { this.tx += dx; this.ty += dy; }
      else { const [a, b] = [...this.ptrs.values()] as [{ x: number; y: number }, { x: number; y: number }]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (this.pinch) this.zoom(d / this.pinch, (a.x + b.x) / 2, (a.y + b.y) / 2); this.pinch = d; this.tx += dx / 2; this.ty += dy / 2; }
      this.apply();
    });
    const up = (e: PointerEvent): void => {
      const tap = this.ptrs.size === 1 && this.moved < 12 && e.type === 'pointerup'; this.ptrs.delete(e.pointerId); this.pinch = 0;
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
  private apply(): void { this.g.setAttribute('transform', `translate(${this.tx.toFixed(1)} ${this.ty.toFixed(1)}) scale(${this.k.toFixed(3)})`); }
  center(x: number, y: number, k = this.k): void { const b = this.root.getBoundingClientRect(); this.k = k; this.tx = b.width / 2 - x * k; this.ty = b.height / 2 - y * k; this.apply(); }
  private nodes = new Map<string, TreeNode>();
  sel = '';
  update(list: TreeNode[]): void {
    for (const n of list) {
      let e = this.els.get(n.id);
      if (!e) {
        const g = el('g', { transform: `translate(${n.x.toFixed(1)} ${n.y.toFixed(1)})` }), body = el('circle', { r: n.r, class: 'k' }), ring = el('circle', { r: n.r + 5, class: 'ring', transform: 'rotate(-90)', pathLength: 100 });
        const t = el('text', { y: n.r + 22, class: 't' }), sub = el('text', { y: 5, class: 's' }); add(g, [ring, body, sub, t]); this.dots.append(g);
        for (const r of n.req) { const w = el('line', {}); this.lines.append(w); this.wires.push({ a: r, b: n.id, e: w }); }
        e = { g, ring, body, txt: t, sub }; this.els.set(n.id, e);
      }
      const old = this.nodes.get(n.id);
      if (!old || old.state !== n.state || this.selOld !== this.sel) { e.g.setAttribute('class', 'kn ' + n.state + (n.id === this.sel ? ' sel' : '')); (e.g as unknown as HTMLElement).style.setProperty('--c', n.col); }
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
