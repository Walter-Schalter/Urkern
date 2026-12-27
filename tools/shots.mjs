// Bilder nach .shots/: node tools/shots.mjs stufen [von] [bis]
import { mkdirSync } from 'node:fs'; import { serve, launch, PHONE, watch } from './lib.mjs';
mkdirSync('.shots', { recursive: true });
const klein = process.argv.includes('--klein'), end = klein ? '-klein.png' : '.png'; // --klein: 360×640
const [what = 'stufen', a = '0', b = '3'] = process.argv.slice(2).filter((x) => x !== '--klein');
const srv = await serve(), br = await launch(), errs = [];
const page = await (await br.newContext({ ...PHONE, deviceScaleFactor: 3, ...(klein ? { viewport: { width: 360, height: 640 } } : {}), serviceWorkers: 'block' })).newPage(); watch(page, errs);
await page.goto(srv.url); await page.waitForFunction(() => window.__urkern?.game); await page.screenshot({ path: '.shots/titel.png' });
await page.evaluate(() => { const u = window.__urkern; u.started = true; u.hud.title(false); });
if (what === 'stufen') for (let n = +a; n <= +b; n++) {
  await page.evaluate((n) => {
    const u = window.__urkern, g = u.game; g.s.set.gfx = 'hoch'; g.s.stage = n; g.s.bestStage = n; const lg = [n];
    const D = g.s.mass.constructor; const a = u.stageLg(n), b = u.stageLg(n + 1); g.s.mass = D.pow(10, a + (b - a) * 0.55); g.s.stats.eaten = 50;
    u.showStage(n); u.applySettings(); u.field.r = 1.4; u.field.populate(g.fieldParams()); let t = 0; const F = u.field;
    for (let i = 0; i < 40; i++) { u.input = { on: true, dx: Math.cos(i * 0.12), dy: Math.sin(i * 0.12) }; u.step(1 / 30); }
    F.heat = 40; for (let i = 0; i < 12; i++) u.step(1 / 30);
  }, n);
  await page.screenshot({ path: `.shots/stufe-${String(n).padStart(2, '0')}.png` });
}
// Bildfolge vom Einsaugen: node tools/shots.mjs sog 7
if (what === 'sog') {
  await page.evaluate((n) => {
    const u = window.__urkern, g = u.game, D = g.s.mass.constructor; u.frame = () => {}; g.s.set.gfx = 'hoch'; g.s.stage = g.s.bestStage = n; g.s.mass = D.pow(10, u.stageLg(n) + (u.stageLg(n + 1) - u.stageLg(n)) * 0.55); g.s.stats.eaten = 50; u.showStage(n); u.applySettings(); u.field.r = 1.4; u.field.populate(g.fieldParams());
    for (let i = 0; i < 24; i++) { u.input = { on: true, dx: 1, dy: 0.4 }; u.step(1 / 30); } u.field.heat = 50; for (let i = 0; i < 2; i++) { const it = u.field.make(3 - i, u.field.x + 3 - i * 5.6, u.field.y + 1.4 - i * 2.6); it.r = i ? 0.6 : 0.95; it.vx = it.vy = 0; }
  }, +a);
  for (let i = 0; i < 12; i++) { await page.evaluate(() => { const u = window.__urkern; for (let k = 0; k < 5; k++) u.step(1 / 60); }); await page.screenshot({ path: `.shots/sog-${i}.png` }); }
}
if (what === 'skills') {
  await page.evaluate(() => { const u = window.__urkern, D = u.game.s.mass.constructor; u.game.s.mass = D.pow(10, 5.1); u.game.s.stage = u.game.s.bestStage = 4; u.game.s.stats.eaten = 50; u.showStage(4); u.game.s.matter = new D(3e4); u.game.buyAll(); u.game.s.matter = new D(9000); u.game.s.stats.skills = 30; for (let i = 0; i < 12; i++) u.step(1 / 30); });
  await page.waitForTimeout(700); await page.screenshot({ path: '.shots/fuss' + end }); await page.locator('.rund').first().tap(); await page.waitForTimeout(900); await page.screenshot({ path: '.shots/skills' + end });
  await page.locator('.zweige button').nth(1).tap(); await page.waitForTimeout(400); await page.screenshot({ path: '.shots/zweig' + end });
}
if (what === 'rueckkehr') {
  await page.evaluate(() => { const u = window.__urkern, D = u.game.s.mass.constructor; u.game.s.mass = D.pow(10, 5.1); u.game.s.stage = u.game.s.bestStage = 4; u.game.s.stats.eaten = 50; u.game.s.stufeT = 200; u.game.s.mass = D.pow(10, 5.2); u.showStage(4); u.game.s.seen = Date.now() - 9 * 3600e3; u.comeBack(); });
  await page.waitForTimeout(1900); await page.screenshot({ path: '.shots/rueckkehr' + end });
}
if (what === 'zoom') {
  await page.evaluate(() => { const u = window.__urkern; u.frame = () => {}; u.game.s.stats.eaten = 50; const D = u.game.s.mass.constructor; u.game.s.mass = D.pow(10, u.stageLg(1) - 0.01); for (let i = 0; i < 20; i++) { u.input = { on: true, dx: 1, dy: 0.3 }; u.step(1 / 30); } });
  for (let i = 0; i < 8; i++) { await page.evaluate(() => { const u = window.__urkern; for (let k = 0; k < 8; k++) u.step(1 / 30); }); await page.screenshot({ path: `.shots/zoom-${i}.png` }); }
}
const real = [...new Set(errs)].filter((e) => !/Service Worker registration blocked/.test(e)); if (real.length) console.log('FEHLER', real.slice(0, 12)); await br.close(); await srv.close();
