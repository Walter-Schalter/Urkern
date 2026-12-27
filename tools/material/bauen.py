"""Macht aus vorlagen/materialien.jpg nahtlose Kacheln: python3 tools/material/bauen.py
Je Gegenstand: Ausschnitt aus der Mitte, eingebackenes Licht herausrechnen, mit Bildsteppen (image quilting) zu
einer großen, nahtlosen Fläche neu zusammensetzen. Ergebnis: src/render/tex/gestein.webp (Kacheln untereinander)."""
import sys, numpy as np
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
G = 512  # Kantenlänge einer Kachel
# Name: (Spalte, Zeile, Mitte x, Mitte y, Halbbreite) in Bildpunkten innerhalb des 512er-Feldes, Block, Lichtglättung, Farbsättigung
M = {
  'chondrit': (0, 0, 190, 205, 92, 70, 40, 1.0),
  'kruste':   (1, 0, 262, 268, 92, 74, 22, .9),
  'basalt':   (2, 0, 265, 265, 118, 84, 44, .8),
  'glut':     (3, 0, 262, 262, 132, 104, 0, 1.0),
  'eisen':    (0, 1, 235, 250, 100, 76, 34, .8),
  'eis':      (1, 1, 250, 260, 122, 80, 40, 1.0),
  'amethyst': (2, 1, 262, 270, 105, 76, 34, 1.0),
  'regolith': (0, 2, 215, 235, 105, 80, 30, .9),
  'bruch':    (3, 3, 330, 300, 92, 70, 28, .9),
  'granit':   (3, 1, 225, 235, 92, 74, 40, .8),
  'staub':    (2, 3, 255, 262, 88, 74, 40, .9),
}
def weich(a, r):
    if r <= 0: return a
    k = np.exp(-.5 * (np.arange(-3 * r, 3 * r + 1) / r) ** 2); k /= k.sum(); p = 3 * r
    for ax in (0, 1):
        pad = [(p, p) if i == ax else (0, 0) for i in range(a.ndim)]
        a = np.apply_along_axis(lambda v: np.convolve(v, k, 'valid'), ax, np.pad(a, pad, 'reflect'))
    return a
def entlichten(a, r):
    if r <= 0: return a
    l = a @ np.array([.3, .59, .11]); w = weich(l, r); m = np.median(l)
    return np.clip(a * (m / np.maximum(w, 12))[..., None] ** .92, 0, 255)
def naht(e):
    """billigster Weg von oben nach unten durch die Fehlerfläche"""
    c = e.copy()
    for y in range(1, len(c)):
        l = np.pad(c[y - 1], 1, constant_values=1e9); c[y] += np.minimum(np.minimum(l[:-2], l[1:-1]), l[2:])
    x = int(np.argmin(c[-1])); m = np.zeros_like(e)
    for y in range(len(c) - 1, -1, -1):
        m[y, x:] = 1
        if y: a = max(0, x - 1); x = a + int(np.argmin(c[y - 1, a:x + 2]))
    return m
def steppen(src, B, rg, frei=False):
    """Blöcke mit Überlappung O auf einem Torus: Der Rand passt von selbst zum gegenüberliegenden"""
    n = max(4, round(G / (B * .7))); S = G / n; O = B - int(S); out = np.zeros((G, G, 3)); da = np.zeros((G, G), bool); H, W, _ = src.shape
    var = [src, src[:, ::-1], src[::-1], src[::-1, ::-1]]; var += [v.transpose(1, 0, 2) for v in var] # auch gedreht, sonst entstehen Streifen
    if frei: # ruhige Flächen zusätzlich in schrägen Winkeln, sonst sieht man das Raster der Stücke
        im, q = Image.fromarray(np.clip(src, 0, 255).astype(np.uint8)), int(H * .146) + 1; var += [np.asarray(im.rotate(g, Image.BICUBIC), float)[q:H - q, q:W - q] for g in (45, 135, 225, 315, 30, 60, 120, 150)]
    for j in range(n):
        for i in range(n):
            y0, x0 = int(j * S), int(i * S); iy = (np.arange(B) + y0) % G; ix = (np.arange(B) + x0) % G
            alt, m = out[np.ix_(iy, ix)], da[np.ix_(iy, ix)]; best = []
            for _ in range(260):
                v = int(rg.integers(len(var))); h, w = var[v].shape[:2]; y, x = int(rg.integers(h - B + 1)), int(rg.integers(w - B + 1)); p = var[v][y:y + B, x:x + B]
                best.append((float((((p - alt) ** 2).sum(-1) * m)[::2, ::2].sum()), v, y, x))
            best.sort(); _, v, y, x = best[int(rg.integers(3))]; p = var[v][y:y + B, x:x + B]; e = ((p - alt) ** 2).sum(-1); k = np.ones((B, B))
            if m[:, :O].mean() > .5: k[:, :O] = np.minimum(k[:, :O], naht(e[:, :O]))
            if m[:O].mean() > .5: k[:O] = np.minimum(k[:O], naht(e[:O].T).T)
            if m[:, -O:].mean() > .9: k[:, -O:] = np.minimum(k[:, -O:], naht(e[:, -O:][:, ::-1])[:, ::-1])
            if m[-O:].mean() > .9: k[-O:] = np.minimum(k[-O:], naht(e[-O:].T[:, ::-1])[:, ::-1].T)
            k = np.where(m, k, 1); w = weich(k, 1); w = np.where(m, w, 1)[..., None]
            out[np.ix_(iy, ix)] = p * w + alt * (1 - w); da[np.ix_(iy, ix)] = True
    return out
def eine(name):
    c, r, x, y, h, B, licht, satt = M[name]; bild = np.asarray(Image.open('vorlagen/materialien.jpg').convert('RGB'), float); a = bild[r * 512 + y - h:r * 512 + y + h, c * 512 + x - h:c * 512 + x + h]
    a = entlichten(a, licht); g = a @ np.array([.3, .59, .11]); a = np.clip(g[..., None] + (a - g[..., None]) * satt, 0, 255)
    t = steppen(a, B, np.random.default_rng(7 + list(M).index(name)), name in ('kruste', 'bruch', 'eis'))
    if licht: g = t @ np.array([.3, .59, .11]); lo, hi = np.percentile(g, [1, 99]); t = np.clip((t - lo * .7) * (205 / max(60, hi - lo * .7)) , 0, 255) # voller Tonumfang, die Helligkeit setzt das Spiel
    return t.astype(np.uint8)
if __name__ == '__main__':
    with ProcessPoolExecutor(4) as ex: t = list(ex.map(eine, M))
    import os; os.makedirs('src/render/tex', exist_ok=True); Image.fromarray(np.concatenate(t)).save('src/render/tex/gestein.webp', quality=72, method=6)
    print(list(M), os.path.getsize('src/render/tex/gestein.webp') // 1024, 'KB')
    if len(sys.argv) > 1: Image.fromarray(np.concatenate([np.concatenate([np.tile(x, (2, 2, 1))[::2, ::2] for x in (t + [t[0] * 0] * 2)[i:i + 3]], 1) for i in range(0, len(t), 3)])).save(sys.argv[1])
