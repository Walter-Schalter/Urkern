// Aussetzer und Aufwand messen: node tools/messen.mjs [stufe] [grafik] – zählt Übersetzungen mitten im Spiel, Zeichenaufrufe, Dreiecke, Rechenzeit und Speicherwachstum.
// Software-Grafik: Die Bildrate sagt nichts über das Handy, die Zählwerte schon.
import { serve, launch, PHONE, watch } from './lib.mjs';
const [st = '4', gfx = 'mittel'] = process.argv.slice(2), srv = await serve(), br = await launch(), errs = [];
const page = await (await br.newContext({ ...PHONE, viewport: { width: 98, height: 212 }, /* winzig, sonst staut sich die Software-Grafik */ serviceWorkers: 'block' })).newPage(); watch(page, errs);
await page.addInitScript(() => { const z = (window.__z = { link: 0, tex: 0, daten: 0 }), P = WebGL2RenderingContext.prototype; for (const [f, k] of [['linkProgram', 'link'], ['texStorage2D', 'tex'], ['texStorage3D', 'tex'], ['bufferData', 'daten']]) { const o = P[f]; P[f] = function (...a) { z[k]++; return o.apply(this, a); }; } });
await page.goto(srv.url); await page.waitForFunction(() => window.__urkern?.game); await page.waitForTimeout(1500);
const r = await page.evaluate(async ([n, gfx]) => {
  const u = window.__urkern, g = u.game, D = g.s.mass.constructor, z = window.__z; u.frame = () => {}; u.started = true; u.hud.title(false); g.s.set.gfx = gfx; g.s.stage = g.s.bestStage = n; g.s.stats.eaten = 50; g.s.mass = D.pow(10, u.stageLg(n) + (u.stageLg(n + 1) - u.stageLg(n)) * 0.4); u.showStage(n); u.applySettings(); u.field.r = 1.4; u.field.populate(g.fieldParams());
  const start = { ...z }; const wann = [], ms = [], inf = u.view.renderer.info.render; let calls = 0, tri = 0, stopp = 0; let vor = 0; const heap = []; let kauf = 0;
  const auf = performance.now(); u.view.items.setStage(4); const formen = performance.now() - auf; u.view.items.setStage(n);
  for (let i = 0; i < 900; i++) {
    const v = { ...z }; u.input = { on: true, dx: Math.cos(i * 0.02), dy: Math.sin(i * 0.02) }; if (i === 200) u.dash(); if (i % 300 === 299) g.buyAll?.(); if (i === 600) { g.s.mass = D.pow(10, u.stageLg(n + 1) + 0.01); }
    const t = performance.now(); if (i >= 450 && i < 599) { u.view.prepare(n + 1); vor = Math.max(vor, performance.now() - t); } u.step(1 / 60); const d = performance.now() - t; ms.push(d); if (u.stop > 0) stopp++; calls = Math.max(calls, inf.calls); tri = Math.max(tri, inf.triangles);
    if (z.link > v.link) wann.push(`Bild ${i}: ${z.link - v.link} Programme, ${d.toFixed(0)} ms`); else if (d > 25) wann.push(`Bild ${i}: ${d.toFixed(0)} ms`); if (i % 10 === 0) heap.push(performance.memory.usedJSHeapSize); if (i % 60 === 0) { await new Promise((o) => setTimeout(o)); }
  }
  const s = [...ms].sort((a, b) => a - b); let wuchs = 0; for (let i = 1; i < heap.length; i++) wuchs += Math.max(0, heap[i] - heap[i - 1]);
  const T = performance.now(); let text; for (let i = 0; i < 20; i++) text = u.saveText(); const sp = (performance.now() - T) / 20;
  return { 'Programme beim Start': start.link, 'Programme im Spiel': z.link - start.link, Aussetzer: wann, 'ms Mitte / 99 % / längstes': [s[450], s[890], s[899]].map((x) => +x.toFixed(2)), 'Nächste Stufe vorbereiten ms': +vor.toFixed(1), 'Formen am Stück ms': +formen.toFixed(0), 'Bilder gebremst von 900': stopp, 'Zeichenaufrufe höchstens': calls, 'Dreiecke höchstens': tri, 'Müll je Bild (KB)': +(wuchs / 900 / 1024).toFixed(1), 'Speichern ms': +sp.toFixed(2), 'Stand KB': Math.round(text.length / 1024), Texturen: u.view.renderer.info.memory.textures };
}, [+st, gfx]);
console.log(JSON.stringify(r, null, 1)); if (errs.some((e) => !/Service Worker/.test(e))) console.log('FEHLER', [...new Set(errs)].filter((e) => !/Service Worker/.test(e)).slice(0, 6)); await br.close(); await srv.close();
