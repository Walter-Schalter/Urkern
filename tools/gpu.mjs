// Zeichenaufwand vergleichen: node tools/gpu.mjs [stufe] [grafik]. Rechnet in Software, taugt nur für „vorher gegen nachher“ auf derselben Maschine.
import { serve, launch, PHONE } from './lib.mjs';
const [st = '4', gfx = 'mittel'] = process.argv.slice(2), srv = await serve(), br = await launch(), page = await (await br.newContext({ ...PHONE, serviceWorkers: 'block' })).newPage();
await page.goto(srv.url); await page.waitForFunction(() => window.__urkern?.game); await page.waitForTimeout(1200);
console.log(await page.evaluate(([n, gfx]) => {
  const u = window.__urkern, g = u.game, D = g.s.mass.constructor, r = u.view.renderer, gl = r.getContext(), px = new Uint8Array(4); u.frame = () => {}; u.started = true; g.s.set.gfx = gfx; g.s.stage = g.s.bestStage = n; g.s.mass = D.pow(10, u.stageLg(n) + 0.1); u.showStage(n); u.applySettings(); u.field.r = 1.4; u.field.populate(g.fieldParams());
  const ms = (k) => { const t = performance.now(); for (let i = 0; i < k; i++) { u.input = { on: true, dx: Math.cos(i * 0.1), dy: Math.sin(i * 0.1) }; u.step(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return Math.round((performance.now() - t) / k); };
  ms(8); const o = { alles: ms(20) }; for (const [k, m] of [['Dinge', u.view.items], ['Kern', u.view.core], ['Ferne', u.view.far], ['Hintergrund', u.view.back.mesh], ['Sterne', u.view.stars]]) { const v = m.visible; m.visible = false; o['ohne ' + k] = ms(12); m.visible = v; } o.draw = r.info.render.calls; o.dreiecke = r.info.render.triangles; return JSON.stringify(o);
}, [+st, gfx])); await br.close(); await srv.close();
