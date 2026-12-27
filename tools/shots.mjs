// Bilder nach .shots/: node tools/shots.mjs stufen [von] [bis]
import { mkdirSync, readdirSync, readFileSync } from 'node:fs'; import { serve, launch, PHONE, watch } from './lib.mjs';
mkdirSync('.shots', { recursive: true });
const klein = process.argv.includes('--klein'), end = klein ? '-klein.png' : '.png'; // --klein: 360×640
const [what = 'stufen', a = '0', b = '3'] = process.argv.slice(2).filter((x) => x !== '--klein');
// Geheimes kommt nie auf Bilder
const DIR = 'src/core/data/welten/', GEHEIM = readdirSync(DIR).flatMap((f) => [...readFileSync(DIR + f, 'utf8').matchAll(/^\s*\['([a-z]+)'.*GEHEIM/gm)].map((m) => f.slice(0, -3) + '.' + m[1])); if (GEHEIM.length < 20) throw new Error('Liste der geheimen Welten unvollständig');
const srv = await serve(), br = await launch(), errs = [];
const page = await (await br.newContext({ ...PHONE, deviceScaleFactor: 3, ...(klein ? { viewport: { width: 360, height: 640 } } : {}), serviceWorkers: 'block' })).newPage(); watch(page, errs);
await page.goto(srv.url); await page.waitForFunction(() => window.__urkern?.game); await page.screenshot({ path: '.shots/titel.png' });
await page.evaluate(() => { const u = window.__urkern; u.started = true; u.hud.title(false); });
if (what === 'stufen') for (let n = +a; n <= +b; n++) {
  await page.waitForTimeout(400);
  await page.evaluate((n) => {
    const u = window.__urkern, g = u.game; g.s.set.gfx = 'akku'; g.s.stage = n; g.s.bestStage = n; const lg = [n];
    const D = g.s.mass.constructor; const a = u.stageLg(n), b = u.stageLg(n + 1); g.s.mass = D.pow(10, a + (b - a) * 0.55); g.s.stats.eaten = 50;
    u.showStage(n); u.applySettings(); u.field.r = 1.4; u.field.populate(g.fieldParams()); let t = 0; const F = u.field;
    for (let i = 0; i < 40; i++) { u.input = { on: true, dx: Math.cos(i * 0.12), dy: Math.sin(i * 0.12) }; u.step(1 / 30); }
    F.heat = 40; for (let i = 0; i < 12; i++) { if (i === 10) { g.s.set.gfx = 'hoch'; u.applySettings(); } u.step(1 / 30); } u.frame = () => {}; // sonst rechnet die Software-Grafik neben der Aufnahme weiter
  }, n);
  await page.screenshot({ path: `.shots/stufe-${String(n).padStart(2, '0')}.png` });
}
// alle Sorten einer realistischen Stufe nebeneinander: node tools/shots.mjs fels 4
if (what === 'fels') {
  await page.evaluate((n) => { const u = window.__urkern, g = u.game, D = g.s.mass.constructor; u.frame = () => {}; g.s.set.gfx = 'hoch'; g.s.stage = g.s.bestStage = n; g.s.mass = D.pow(10, u.stageLg(n) + 0.1); g.s.stats.eaten = 50; u.showStage(n); u.applySettings(); u.field.r = 1.4; const F = u.field; F.items = [];
    const L = [[0, ''], [1, ''], [2, ''], [3, ''], [3, ''], [2, 'funkel'], [2, 'komet'], [1, 'perle'], [4, '']]; for (let z = 0; z < 9; z++) for (let s = 0; s < 5; s++) { const it = F.make(L[z][0], F.x + (s - 2) * 1.95, F.y + 9 - z * 2.1 - (z > 7 ? 0.8 : 0), L[z][1]); it.r = z < 1 ? 0.3 : z < 2 ? 0.5 : z > 7 ? 1.3 : 0.86; it.seed = ((z * 5 + s) * 0.618) % 1; it.vx = it.vy = 0; it.age = 9; } u.view.items.update(F, 1, 1, 0.01); u.view.core.visible = false; u.view.umlauf.visible = false; u.hud.root.style.display = 'none'; const U = u.view; U.items.update = () => {}; F.items = []; u.step(0.0001); }, +a);
  await page.waitForTimeout(600); await page.evaluate(() => window.__urkern.step(0.0001)); await page.screenshot({ path: '.shots/fels.png' });
}
// Bildfolge vom Einsaugen: node tools/shots.mjs sog 7
if (what === 'sog') {
  await page.evaluate((n) => {
    const u = window.__urkern, g = u.game, D = g.s.mass.constructor; u.frame = () => {}; g.s.set.gfx = 'hoch'; g.s.stage = g.s.bestStage = n; g.s.mass = D.pow(10, u.stageLg(n) + (u.stageLg(n + 1) - u.stageLg(n)) * 0.55); g.s.stats.eaten = 50; u.showStage(n); u.applySettings(); u.field.r = 1.4; u.field.populate(g.fieldParams());
    for (let i = 0; i < 24; i++) { u.input = { on: true, dx: 1, dy: 0.4 }; u.step(1 / 30); } u.field.heat = 50; for (let i = 0; i < 2; i++) { const it = u.field.make(3 - i, u.field.x + 3 - i * 5.6, u.field.y + 1.4 - i * 2.6); it.r = i ? 0.6 : 0.95; it.vx = it.vy = 0; }
  }, +a);
  for (let i = 0; i < 12; i++) { await page.evaluate(() => { const u = window.__urkern; for (let k = 0; k < 5; k++) u.step(1 / 60); }); await page.screenshot({ path: `.shots/sog-${i}.png` }); }
}
// Rausch und Goldbrocken: node tools/shots.mjs rausch 4
if (what === 'rausch') {
  await page.evaluate((n) => { const u = window.__urkern, g = u.game, D = g.s.mass.constructor; u.frame = () => {}; g.s.set.gfx = 'hoch'; g.s.stage = g.s.bestStage = n; g.s.mass = D.pow(10, u.stageLg(n) + (u.stageLg(n + 1) - u.stageLg(n)) * 0.45); g.s.stats.eaten = 50; g.s.tips.push('rausch', 'gold', 'stau'); u.showStage(n); u.applySettings(); u.field.r = 1.4; u.field.populate(g.fieldParams()); u.k = 0;
    // steuert wie ein Mensch auf das nächste lohnende Ding zu
    const R = u.view.renderer, malen = R.render.bind(R); u.lauf = (sek) => { R.render = () => {}; /* Zwischenbilder rechnen, aber nicht zeichnen: spart Minuten */ for (let t = 0; t < sek; t += 1 / 60) { const F = u.field; if (u.k++ % 20 === 0) { let b = null, w = 0; for (const i of F.items) if (!i.caught && (F.kann(i.r) || i.sp === 'brocken')) { const s = (i.sp === 'brocken' ? 90 : i.units) / (1 + Math.hypot(i.x - F.x, i.y - F.y)); if (s > w) { w = s; b = i; } } if (b) { const d = Math.hypot(b.x - F.x, b.y - F.y) || 1; u.input = { on: true, dx: (b.x - F.x) / d, dy: (b.y - F.y) / d }; } } u.step(1 / 60); } R.render = malen; }; u.zeig = () => u.step(0.0001); u.lauf(1); u.field.heat = 70; u.field.serieN = 340; }, +a);
  const bild = async (n) => { await page.evaluate(() => window.__urkern.zeig()); await page.screenshot({ path: `.shots/rausch${a}-${n}${end}`, timeout: 60000 }); }, lauf = (t) => page.evaluate((t) => window.__urkern.lauf(t), t);
  await page.evaluate(() => { const u = window.__urkern, b = u.field.spawnSpecial('brocken'); b.x = u.field.x + 2.6; b.y = u.field.y + 1.2; b.vx = b.vy = 0; b.age = 3; u.field.lad = 0.2; }); await lauf(0.2); await bild('0gold'); await page.evaluate(() => { const u = window.__urkern; for (let i = 0; i < 400 && u.field.count('brocken'); i++) u.lauf(1 / 60); }); await lauf(0.1); await bild('1goldaus');
  await page.evaluate(() => { const u = window.__urkern; u.field.lad = 0.99; for (let i = 0; i < 400 && !(u.field.rauschT > 0); i++) u.lauf(1 / 60); }); await lauf(0.5); await bild('2start'); await lauf(2); await bild('3mitte'); await lauf(2); await bild('4voll');
  await page.evaluate(() => { const u = window.__urkern; for (let i = 0; i < 900 && u.field.rauschT > 0.08; i++) u.lauf(1 / 60); }); await bild('5sog'); await page.evaluate(() => { const u = window.__urkern; for (let i = 0; i < 60 && u.field.rauschT > 0; i++) u.lauf(1 / 60); }); await lauf(0.05); await bild('6knall'); await lauf(0.25); await bild('7front'); await lauf(0.9); await bild('8danach');
}
if (what === 'skills') {
  await page.evaluate(() => { const u = window.__urkern, D = u.game.s.mass.constructor; u.game.s.mass = D.pow(10, 5.1); u.game.s.stage = u.game.s.bestStage = 4; u.game.s.stats.eaten = 50; u.showStage(4); u.game.s.matter = new D(3e4); u.game.buyAll(); u.game.s.matter = new D(9000); u.game.s.stats.skills = 30; for (let i = 0; i < 12; i++) u.step(1 / 30); });
  await page.waitForTimeout(700); await page.screenshot({ path: '.shots/fuss' + end }); await page.locator('.rund').first().tap(); await page.waitForTimeout(900); await page.screenshot({ path: '.shots/skills' + end });
  await page.locator('.zweige button').nth(1).tap(); await page.waitForTimeout(400); await page.screenshot({ path: '.shots/zweig' + end });
}
if (what === 'welten') {
  const warte = (ms) => page.waitForTimeout(ms), bild = (n) => page.screenshot({ path: `.shots/w-${n}${end}` });
  await page.evaluate(([st, geheim]) => { const u = window.__urkern, g = u.game, D = g.s.mass.constructor; g.s.set.gfx = 'mittel'; g.s.mass = D.pow(10, u.stageLg(st) + (u.stageLg(st + 1) - u.stageLg(st)) * 0.4); g.s.stage = g.s.bestStage = st; g.s.stats.eaten = 50; u.showStage(st); u.applySettings(); u.field.populate(g.fieldParams()); g.s.nebel = [90, 9, 3]; while (g.oeffne()); g.s.welten = g.s.welten.filter((x) => !geheim.includes(x.w)); for (const k of geheim) delete g.s.album[k]; g.s.nebel = [24, 3, 1]; g.beste(); for (let i = 0; i < 25; i++) u.step(1 / 30); u.field.spawnSpecial('nebel'); u.field.spawnSpecial('nebel').hits = 1; u.field.spawnSpecial('welt'); }, [+a || 7, GEHEIM]);
  await warte(2500); await bild('umlauf');
  const auf = async (t) => { await page.locator('.rund', { hasText: 'Welten' }).tap(); await warte(500); await page.locator('.reiter button').nth(t).tap(); await warte(2600); };
  // node tools/shots.mjs welten 10 album = nur das Album, wartet auf die sichtbaren Bilder
  if (b === 'album') { await auf(2); await page.waitForFunction(() => { const v = window.__urkern.view.vorschau; return v.da.size >= 60; }, null, { timeout: 60000 }); await warte(400); await bild('album'); await br.close(); await srv.close(); process.exit(0); }
  await auf(0); await bild('menue'); await page.locator('.inhalt .gitter .kachel').first().tap(); await warte(1800); await bild('nah'); await page.locator('.nahk .knopf', { hasText: 'Krachen' }).tap(); await warte(900); await bild('krachen'); await warte(2500); await page.locator('.blatt .x').last().tap(); await warte(700);
  await page.locator('.reiter button').nth(1).tap(); await warte(600); await bild('nebel'); await page.locator('summary').tap(); await page.evaluate(() => { const e = document.querySelector('.inhalt'); e.scrollTop = 9999; }); await warte(400); await bild('chancen');
  await page.locator('.reiter button').nth(2).tap(); await page.waitForFunction(() => !window.__urkern.view.vorschau.busy && window.__urkern.view.vorschau.q.size < 150, null, { timeout: 40000 }).catch(() => {}); await warte(500); await bild('album'); await page.locator('.inhalt .gitter .kachel').first().tap(); await warte(1500); await bild('art'); await page.locator('.blatt .x').last().tap(); await warte(500);
  await page.locator('.reiter button').nth(1).tap(); await warte(500); await page.locator('.inhalt .knopf.stark').tap(); await warte(9000); await bild('alle');
}
// Urknall als Bildfolge und Sternenhimmel: node tools/shots.mjs urknall
if (what === 'urknall') {
  const warte = (ms) => page.waitForTimeout(ms), bild = (n) => page.screenshot({ path: `.shots/u-${n}${end}` }), lauf = (n) => page.evaluate((n) => { const u = window.__urkern; for (let i = 0; i < n; i++) u.step(1 / 30); }, n);
  await page.evaluate((geheim) => { const u = window.__urkern, g = u.game, D = g.s.mass.constructor; u.frame = () => {}; g.s.set.gfx = 'hoch'; g.s.tActive = 5000; g.s.stage = g.s.bestStage = 7; g.s.mass = D.pow(10, 9.5); g.s.stats.eaten = 50; g.s.tips.push('stau'); g.s.nebel = [30, 10, 0]; while (g.oeffne()); g.s.welten = g.s.welten.filter((x) => !geheim.includes(x.w)); g.beste(); u.showStage(7); u.applySettings(); u.field.populate(g.fieldParams()); for (let i = 0; i < 40; i++) { u.input = { on: true, dx: 1, dy: 0.3 }; u.step(1 / 30); } u.input = { on: false, dx: 0, dy: 0 }; }, GEHEIM);
  await page.locator('.rund', { hasText: 'Urknall' }).tap(); for (let i = 0; i < 14; i++) { await warte(250); await lauf(4); } await bild('dialog'); await page.locator('.knallb .knopf.stark').tap(); await warte(1800); await lauf(1);
  let t = 0; for (const [i, x] of [1.7, 2.9, 4.1, 4.3, 5.3, 7.2, 8.4].entries()) { await lauf(Math.round((x - t) * 30)); t = x; await warte(200); await bild('film-' + i); }
  await lauf(60); await page.evaluate(() => { const g = window.__urkern.game; g.s.urkraft = g.s.urkraft.add(1e7); for (let i = 0; i < 22; i++) g.kaufStern(g.naechsterStern().id); }); await lauf(10); await page.locator('.rund', { hasText: 'Sterne' }).tap(); await warte(800); await bild('himmel'); await page.getByLabel('Ganzen Himmel zeigen').tap(); await warte(500); await bild('himmel-ganz');
}
if (what === 'liste') {
  const warte = (ms) => page.waitForTimeout(ms);
  await page.evaluate(() => { const u = window.__urkern, g = u.game; g.s.set.gfx = 'niedrig'; g.s.stage = g.s.bestStage = 10; g.s.stats.eaten = 50; u.showStage(10); u.applySettings(); g.s.nebel = [600, 0, 0]; while (g.oeffne()); g.s.nebel = [60, 0, 0]; }); await warte(500);
  await page.locator('.rund', { hasText: 'Welten' }).tap(); await warte(500); await page.locator('.reiter button').nth(1).tap(); await warte(400); await page.locator('.inhalt .knopf.stark').tap();
  for (let i = 0; i < 90 && !(await page.locator('.strom.an h2').count()); i++) { if (await page.locator('.fund .reihe.an').count()) await page.locator('.fund .knopf.stark').first().tap({ timeout: 900 }).catch(() => {}); else await page.touchscreen.tap(196, 300); await warte(200); }
  await warte(2500); await page.screenshot({ path: '.shots/w-liste' + end }); await page.locator('.strom .knopf.stark').tap({ timeout: 3000 }).catch((e) => console.log('Fertig nicht antippbar', e.message.slice(0, 900)));
}
// Bildfolge eines Fundes: node tools/shots.mjs fund eis.frostauge 4,5   (Größe, Mutationen)
if (what === 'fund') {
  await page.evaluate(([w, o]) => { const u = window.__urkern, [g, ...m] = o.split(',').map(Number); u.game.s.stage = u.game.s.bestStage = 7; u.showStage(7); u.frame = () => {}; u.probe(w, g, m); }, [a, b]);
  await page.waitForTimeout(2500); const von = +(process.argv[5] ?? 0); if (von) { await page.evaluate((n) => { const u = window.__urkern; for (let k = 0; k < n; k++) u.step(1 / 60); }, von); await page.waitForTimeout(300); }
  for (let i = 0; i < 12; i++) { await page.evaluate(() => { const u = window.__urkern; for (let k = 0; k < 20; k++) u.step(1 / 60); }); await page.waitForTimeout(250); await page.screenshot({ path: `.shots/fund-${String(i).padStart(2, '0')}.png` }); }
}
if (what === 'rueckkehr') {
  await page.evaluate(() => { const u = window.__urkern, D = u.game.s.mass.constructor; u.game.s.mass = D.pow(10, 5.1); u.game.s.stage = u.game.s.bestStage = 4; u.game.s.stats.eaten = 50; u.game.s.stufeT = 200; u.game.s.mass = D.pow(10, 5.2); u.showStage(4); u.game.s.seen = Date.now() - 9 * 3600e3; u.comeBack(); });
  await page.waitForTimeout(1900); await page.screenshot({ path: '.shots/rueckkehr' + end });
}
if (what === 'zoom') {
  await page.evaluate((a) => { const u = window.__urkern; u.frame = () => {}; u.game.s.stats.eaten = 50; const D = u.game.s.mass.constructor; const n = +(+a || 0); u.game.s.stage = u.game.s.bestStage = n; if (n) { u.showStage(n); u.field.r = 1.4; u.field.populate(u.game.fieldParams()); } u.game.s.mass = D.pow(10, u.stageLg(n + 1) - (n ? -0.001 : 0.01)); u.game.s.stufeT = 999; for (let i = 0; i < 20; i++) { u.input = { on: true, dx: 1, dy: 0.3 }; if (i > 14 || !n) u.step(1 / 30); } }, a);
  for (let i = 0; i < 8; i++) { await page.evaluate(() => { const u = window.__urkern; for (let k = 0; k < 8; k++) u.step(1 / 30); }); await page.screenshot({ path: `.shots/zoom${a}-${i}.png` }); }
}
const real = [...new Set(errs)].filter((e) => !/Service Worker registration blocked/.test(e)); if (real.length) console.log('FEHLER', real.slice(0, 12)); await br.close(); await srv.close();
