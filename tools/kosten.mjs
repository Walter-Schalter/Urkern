// Was kostet das Malen? node tools/kosten.mjs [stufen, z. B. 0,7,12] – Zeit je Bild in Software-Grafik, dann ohne je einen Teil. Nur im Vergleich aussagekräftig.
import { serve, launch, PHONE, watch } from './lib.mjs';
const srv = await serve(), br = await launch(), errs = [], page = await (await br.newContext({ ...PHONE, serviceWorkers: 'block' })).newPage(); watch(page, errs);
await page.goto(srv.url); await page.waitForFunction(() => window.__urkern?.game); await page.waitForTimeout(1500);
for (const n of (process.argv[2] ?? '4,7,12').split(',')) console.log(n.padStart(2), await page.evaluate((n) => {
  const u = window.__urkern, g = u.game, D = g.s.mass.constructor, v = u.view, gl = v.renderer.getContext(), px = new Uint8Array(4); u.frame = () => {}; u.started = true; u.hud.title(false); g.s.set.gfx = 'mittel'; g.s.stage = g.s.bestStage = n; g.s.stats.eaten = 50; g.s.mass = D.pow(10, u.stageLg(n) + (u.stageLg(n + 1) - u.stageLg(n)) * 0.4); u.showStage(n); u.applySettings(); u.field.r = 1.4; u.field.populate(g.fieldParams()); for (let i = 0; i < 6; i++) u.step(1 / 30);
  const zeit = () => { const L = []; for (let i = 0; i < 4; i++) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t = performance.now(); u.step(1e-4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); L.push(performance.now() - t); } L.sort((a, b) => a - b); return Math.round(L[1]); };
  const o = { alles: zeit() }, ohne = (k, x, f) => { const r = x[f]; x[f] = () => {}; o['ohne ' + k] = zeit(); x[f] = r; }; ohne('Kulisse', v.back, 'render');
  for (const [k, x] of [['Dinge', v.items], ['Kern', v.core], ['Ferne', v.far], ['Nähe', v.nah]]) { v.scene.remove(x); o['ohne ' + k] = zeit(); v.scene.add(x); } return Object.entries(o).map(([k, z]) => `${k} ${z}`).join(' · ') + ' ms';
}, +n));
if (errs.length) console.log('FEHLER', errs.slice(0, 5)); await br.close(); await srv.close();
