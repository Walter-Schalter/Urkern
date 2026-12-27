// Test-Bot: spielt den fertigen Build mit echten Berührungen (Chrome-Touch-Ereignisse)
import { serve, launch, PHONE, watch } from './lib.mjs';
const srv = await serve(), srv2 = await serve(), br = await launch(); const res = []; let failed = 0;
const T0 = Date.now();
const ok = (n, c, info = '') => { console.log(`${((Date.now() - T0) / 1000).toFixed(0).padStart(3)} s ${c ? '✓' : '✗'} ${n}${info ? ' – ' + info : ''}`); if (!c) failed++; };
const open = async (ctx, errs, url = srv.url) => { const p = await ctx.newPage(); p.setDefaultTimeout(8000); watch(p, errs); await p.goto(url); await p.waitForFunction(() => window.__urkern?.game, null, { timeout: 20000 }); return p; };
const audio = (p) => p.evaluate(() => window.__urkern.sound.c?.state ?? 'aus');
/** echter Tipp mit dem Daumen */
const tap = async (p, x = 196, y = 600) => { await p.touchscreen.tap(x, y); await p.waitForTimeout(350); };
const st = (p) => p.evaluate(() => { const s = window.__urkern.game.s; return { m: s.mass.toString(), lg: s.mass.add(1).log10(), mat: s.matter.toString(), stage: s.stage, eaten: s.stats.eaten, tips: s.tips.length, t: s.tTotal }; });
/** Daumen auf das Feld setzen und Kreise und Zickzack ziehen */
async function drag(p, sec) {
  const c = await p.context().newCDPSession(p); const at = (x, y) => [{ x, y, radiusX: 9, radiusY: 9, force: 1, id: 1 }]; const cx = 196, cy = 620;
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(cx, cy) }); const t0 = Date.now(); let i = 0;
  while (Date.now() - t0 < sec * 1000) { i++; const a = i * 0.09 + Math.sin(i * 0.031) * 2; await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(cx + Math.cos(a) * 75, cy + Math.sin(a) * 75) }); await p.waitForTimeout(24); }
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach();
}
async function spiel() {
  const errs = [], ctx = await br.newContext(PHONE); let p = await open(ctx, errs);
  await p.waitForTimeout(500); await tap(p); await p.waitForTimeout(300); ok('Ton läuft nach dem Antippen, vor dem ersten Ziehen', (await audio(p)) === 'running', await audio(p));
  const a = await st(p); await drag(p, 9); const b = await st(p);
  ok('Ziehen saugt ein', b.eaten > a.eaten + 8, `${b.eaten} Dinge in 9 s`);
  const perf = await p.evaluate(() => { const u = window.__urkern; u.input = { on: true, dx: 1, dy: 0.2 }; const g = u.game, f = u.field, pr = g.fieldParams(); let t = performance.now(); for (let i = 0; i < 300; i++) f.step(1 / 60, u.input, pr); const logic = (performance.now() - t) / 300; const r = u.view.renderer; let gl = 0; const o = r.render; t = performance.now(); r.render = () => { gl++; }; for (let i = 0; i < 100; i++) u.view.render(f, pr, 1 / 60, 0.5); const cpu = (performance.now() - t) / 100; r.render = o; r.info.reset(); u.view.render(f, pr, 1 / 60, 0.5); return { logic: logic.toFixed(2), cpu: cpu.toFixed(2), calls: r.info.render.calls, tri: r.info.render.triangles }; });
  ok('Leistung', perf.calls <= 60 && +perf.logic < 4, `${perf.calls} Zeichenaufrufe, ${perf.tri} Dreiecke, Logik ${perf.logic} ms, Bildaufbau CPU ${perf.cpu} ms (Software-Grafik, Bildrate nicht aussagekräftig)`);
  // Aufstieg, ohne dass dabei Shader übersetzt werden
  const pr0 = await p.evaluate(() => { const u = window.__urkern, g = u.game, f = u.frame; g.s.mass = g.s.mass.constructor.pow(10, u.stageLg(1) - 0.001); u.input = { on: true, dx: 1, dy: 0 }; for (let i = 0; i < 6; i++) u.step(1 / 60); const a = new Set(u.view.renderer.info.programs.map((x) => x.cacheKey)); g.s.mass = g.s.mass.constructor.pow(10, u.stageLg(1) + 0.001); for (let i = 0; i < 30; i++) u.step(1 / 60); return { neu: u.view.renderer.info.programs.filter((x) => !a.has(x.cacheKey)).length, stage: g.s.stage }; }); ok('Kein Übersetzen im Aufstieg', pr0.neu === 0 && pr0.stage === 1, pr0.neu + ' neue Programme'); await drag(p, 4); const s1 = await st(p); ok('Stufenaufstieg im Spiel', s1.stage >= 1);
  // Skilltree mit echten Tipps
  await p.evaluate(() => { const g = window.__urkern.game; g.s.matter = g.s.matter.add(20000); }); await p.waitForTimeout(3500);
  const l0 = await p.evaluate(() => window.__urkern.game.s.stats.skills); await p.locator('.rund').first().tap(); await p.waitForTimeout(500); await p.locator('.auswahl .stark').tap(); await p.waitForTimeout(300); // Urfunke, danach sind mehrere Knoten kaufbar
  const node = await p.locator('.kn.kaufbar:not(.sel) .k').last().boundingBox(), nx = node.x + node.width / 2, ny = node.y + node.height / 2, name0 = await p.locator('.auswahl b').first().textContent();
  const cdpT = await p.context().newCDPSession(p); const tp = (type, x, y) => cdpT.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await tp('touchStart', nx, ny); for (let i = 0; i < 8; i++) await tp('touchMove', nx + (i % 2 ? 3 : -2), ny + (i % 3)); await tp('touchEnd'); await p.waitForTimeout(150);
  ok('Zittriger Tipp wählt den Knoten', (await p.locator('.kn.sel').count()) === 1 && (await p.locator('.auswahl b').first().textContent()) !== name0, name0);
  for (let j = 0; j < 4; j++) { await tp('touchStart', 300, 300); for (let i = 1; i < 8; i++) await tp('touchMove', 300 - i * 38, 300); await tp('touchEnd'); }
  await p.locator('.mittig').tap(); await p.waitForTimeout(120); const back = await p.locator('.kn.voll .k').first().boundingBox(); ok('Karte findet zurück', back && back.x > 0 && back.x < 393);

  const kn = () => p.locator('.kn.voll .k').first().boundingBox(), w0 = (await kn()).width, two = (type, d) => cdpT.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 196 - d, y: 330, id: 0 }, { x: 196 + d, y: 330, id: 1 }] });
  await two('touchStart', 40); for (let d = 45; d < 90; d += 5) await two('touchMove', d); await two('touchEnd'); await p.waitForTimeout(100); ok('Zwei Finger zoomen den Baum', (await kn()).width > w0 * 1.2); await p.locator('.mittig').tap();
  for (let i = 0; i < 3; i++) { await p.locator('.auswahl .stark').tap(); await p.waitForTimeout(150); }
  const l1 = await p.evaluate(() => ({ n: window.__urkern.game.s.stats.skills, k: window.__urkern.game.kraftLg() })); ok('Skills kaufen', l1.n > l0 && l1.k > 0, `${l0} → ${l1.n}`); await p.locator('.blatt .x').tap(); await p.waitForTimeout(400);
  // Neu laden mitten im Spiel
  const v = await st(p); await p.evaluate(() => window.__urkern.save()); await p.reload(); await p.waitForFunction(() => window.__urkern?.game); await p.waitForTimeout(400); await tap(p); const w = await st(p);
  ok('Neu laden behält den Stand', w.stage === v.stage && w.lg >= v.lg - 0.001 && w.eaten >= v.eaten, `Masse ${(10 ** v.lg).toFixed(0)} → ${(10 ** w.lg).toFixed(0)}, Stufe ${v.stage} → ${w.stage}, gefangen ${v.eaten} → ${w.eaten}`);
  // AFK: Seite versteckt lassen und Uhr zwei Stunden vorstellen
  await p.evaluate(async () => { const u = window.__urkern; await u.save(); u.game.s.stufeT = 180; /* diese Stufe wurde schon drei Minuten gespielt */ u.offset = 7200e3; u.comeBack(); }); await p.waitForSelector('.blatt.an'); const x = await st(p);
  ok('AFK bringt Ertrag und Zusammenfassung', x.lg > w.lg && x.t > w.t + 7000, `Stufe ${w.stage} → ${x.stage}`);
  await p.waitForTimeout(2500); const zu = await st(p); await p.screenshot({ path: '.shots/rueckkehr-bot.png' }); await p.locator('.blatt .knopf.stark').tap(); await p.waitForTimeout(400); ok('Zusammenfassung schließt', await p.locator('.blatt').count() === 0);
  const auf = await p.waitForFunction((n) => window.__urkern.game.s.stage > n, zu.stage, { timeout: 15000 }).then(() => true, () => false);
  ok('Aufstieg wartet, bis man hinsieht', zu.stage === x.stage && auf, `Stufe ${x.stage} bleibt hinter dem Fenster, danach ${(await st(p)).stage}`);
  // Eben erst betreten: Abwesenheit füllt den Balken nicht
  const fr = await p.evaluate(() => { const u = window.__urkern; u.offset += 7200e3; const n = u.game.s.stage; u.comeBack(); return { n, m: u.game.s.stage, pr: u.game.progress() }; }); ok('Frische Stufe zieht nicht vorbei', fr.n === fr.m && fr.pr < 0.5, `Balken ${(fr.pr * 100).toFixed(0)} %`); await p.locator('.blatt .knopf.stark').tap(); await p.waitForTimeout(400);
  // Stern: Eruption mit dem zweiten Finger, während der Daumen steuert
  await p.evaluate(() => { const u = window.__urkern, g = u.game, D = g.s.mass.constructor; u.alt = [g.s.stage, g.s.bestStage, g.s.mass, g.s.stau]; g.s.stau = new D(0); g.s.stage = g.s.bestStage = 9; g.s.mass = D.pow(10, u.stageLg(9) + 0.5); u.showStage(9); u.field.populate(g.fieldParams()); });
  await p.waitForSelector('.glut'); await p.waitForTimeout(500); const gb = await p.locator('.glut').boundingBox(), gx = gb.x + gb.width / 2, gy = gb.y + gb.height / 2, two2 = (type, pts) => cdpT.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const druck = async (bild) => { await two2('touchStart', [{ x: 150, y: 500, id: 0 }]); await two2('touchMove', [{ x: 170, y: 480, id: 0 }]); await two2('touchStart', [{ x: 170, y: 480, id: 0 }, { x: gx, y: gy, id: 1 }]); await p.waitForTimeout(60); const e = await p.evaluate(() => ({ c: window.__urkern.field.charge, on: window.__urkern.input.on })); if (bild) await p.screenshot({ path: bild }); await two2('touchEnd', []); return e; };
  await p.evaluate(() => { window.__urkern.field.charge = 0.5; }); const leer = await druck(); await p.evaluate(() => { window.__urkern.field.charge = 1; }); await p.waitForTimeout(300); const bereit = await p.locator('.glut.neu').count(), voll = await druck('.shots/eruption.png');
  ok('Eruption mit dem zweiten Finger', leer.c >= 0.5 && bereit === 1 && voll.c < 0.1 && voll.on, `halb geladen bleibt ${leer.c.toFixed(2)}, bereit ${bereit}, danach ${voll.c.toFixed(2)}, Daumen steuert ${voll.on}`);
  await p.evaluate(() => { const u = window.__urkern, s = u.game.s; [s.stage, s.bestStage, s.mass, s.stau] = u.alt; u.showStage(s.stage); u.field.populate(u.game.fieldParams()); }); await p.waitForTimeout(150); ok('Knopf nur, wo er gilt', !(await p.locator('.glut').isVisible()));
  // Welten: Nebel im Feld fangen, öffnen, überspringen, Schnellöffnen, Umlauf, Liebling, Album, Neuladen
  await p.evaluate(() => { const u = window.__urkern, g = u.game, D = g.s.mass.constructor; g.s.stage = g.s.bestStage = 5; g.s.mass = D.pow(10, u.stageLg(5) + 0.1); g.s.stau = new D(0); u.showStage(5); u.field.populate(g.fieldParams()); g.s.nebel = [0, 0, 0]; g.treibt(1); const n = u.field.spawnSpecial('nebel'); n.hits = 1; n.x = u.field.x + 1.5; n.y = u.field.y; });
  ok('Nebel im Feld lässt sich fangen', await p.waitForFunction(() => window.__urkern.game.s.nebel[1] > 0, null, { timeout: 9000 }).then(() => true, () => false));
  await p.evaluate(() => { window.__urkern.game.s.nebel = [40, 2, 0]; }); await p.waitForTimeout(400); const wk = p.locator('.rund', { hasText: 'Welten' }), zahl = () => p.evaluate(() => { const g = window.__urkern.game, s = g.s; return { neb: s.nebel.reduce((a, b) => a + b, 0), n: s.welten.reduce((a, x) => a + x.n, 0), um: s.umlauf.length, pl: g.plaetze(), w: g.welt, arten: Object.keys(s.album).length }; });
  await wk.tap(); await p.waitForTimeout(500); const w0n = await zahl(); await p.locator('.nebelk').nth(1).tap(); await p.waitForTimeout(700); await p.touchscreen.tap(196, 300); await p.waitForTimeout(500); const w1n = await zahl(); ok('Nebel öffnen und überspringen', w1n.n === w0n.n + 1 && await p.locator('.fund .reihe.an').count() === 1, `${w0n.neb} → ${w1n.neb} Nebel`);
  await p.locator('.fund .knopf', { hasText: 'Alle öffnen' }).tap(); for (let i = 0; i < 60 && !(await p.locator('.strom h2').count()); i++) { if (await p.locator('.fund .reihe.an').count()) await p.locator('.fund .knopf.stark').first().tap({ timeout: 900 }).catch(() => {}); else await p.touchscreen.tap(196, 300); await p.waitForTimeout(250); }
  const w2n = await zahl(); ok('Schnellöffnen bis zur Fundliste', w2n.neb <= 2 && w2n.n >= w0n.n + 38, `${w2n.n} Welten, ${w2n.arten} Arten`); await p.waitForFunction(() => { const v = window.__urkern.view.vorschau; return !v.q.size && !v.busy; }, null, { timeout: 60000 }); /* Shader übersetzen dauert ohne Grafikkarte Sekunden */ await p.locator('.strom .knopf.stark').tap(); await p.waitForTimeout(600);
  await p.locator('.reiter button').nth(0).tap(); await p.waitForTimeout(400); if (await p.locator('.inhalt > .knopf.stark:not(:disabled)').count()) await p.locator('.inhalt > .knopf.stark').tap(); await p.waitForTimeout(300); const w3n = await zahl(); ok('Beste einsetzen füllt den Umlauf', w3n.um === w3n.pl && w3n.w > 0, `${w3n.um} von ${w3n.pl}, Materie ×${(1 + w3n.w).toFixed(2)}`);
  await p.locator('.inhalt .gitter .kachel').first().tap(); await p.waitForTimeout(700); await p.locator('.nahk .knopf', { hasText: 'Liebling' }).tap(); await p.waitForTimeout(200); const kr = p.locator('.nahk .knopf', { hasText: 'Krachen' }); if (await kr.isEnabled()) await kr.tap(); await p.waitForTimeout(2600); const w4n = await zahl(); ok('Liebling und Krachen', w4n.n < w3n.n && await p.evaluate(() => window.__urkern.game.s.welten.some((x) => x.f && x.k > 0)), `${w3n.n} → ${w4n.n} Welten`); await p.locator('.blatt .x').last().tap(); await p.waitForTimeout(600);
  await p.locator('.reiter button').nth(2).tap(); await p.waitForTimeout(900); ok('Album zeigt Funde', await p.locator('.inhalt .kachel:not(.sil)').count() >= Math.min(4, w4n.arten)); await p.locator('.blatt .x').last().tap(); await p.waitForTimeout(400);
  await p.evaluate(() => window.__urkern.save()); await p.reload(); await p.waitForFunction(() => window.__urkern?.game); await p.waitForTimeout(400); await tap(p); const w5n = await zahl(); ok('Welten überstehen das Neuladen', w5n.n === w4n.n && w5n.um === w4n.um && Math.abs(w5n.w - w4n.w) < 1e-6);
  await p.evaluate(() => { const u = window.__urkern, s = u.game.s; [s.stage, s.bestStage, s.mass, s.stau] = [2, 5, s.mass.constructor.pow(10, 4), new s.mass.constructor(0)]; u.showStage(2); u.field.populate(u.game.fieldParams()); });
  // Uhr zurück
  await p.evaluate(async () => { const u = window.__urkern; u.offset = -9e8; u.comeBack(); await u.save(); }); const y = await st(p); ok('Uhr rückwärts schadet nicht', y.lg >= x.lg - 1e-9);
  // Offline-Start
  await p.evaluate(async () => { window.__urkern.offset = 0; await window.__urkern.save(); await navigator.serviceWorker.ready; }); await p.waitForFunction(() => navigator.serviceWorker.controller || caches.keys().then((k) => k.length > 0));
  await p.waitForTimeout(800); await ctx.setOffline(true); await srv.close(); await p.reload({ waitUntil: 'load' }); await p.waitForFunction(() => window.__urkern?.game, null, { timeout: 15000 }); const z = await st(p); ok('Offline-Start mit Spielstand', z.stage === y.stage);
  ok('Keine Fehler in der Konsole', errs.length === 0, errs.slice(0, 3).join(' | ')); await ctx.close();
}
async function stand() {
  const srv = srv2, errs = [], ctx = await br.newContext({ ...PHONE, serviceWorkers: 'block' }); const p = await open(ctx, errs, srv.url); await p.evaluate(() => window.__urkern.save());
  const q = await ctx.newPage(); q.setDefaultTimeout(8000); await q.goto(srv.url); await q.waitForSelector('.blatt.an'); ok('Zweites Fenster wartet', (await q.locator('h2').textContent()).includes('läuft schon')); await q.evaluate(() => history.back()); await q.waitForTimeout(400); ok('Zurück schließt den Hinweis nicht', await q.locator('.blatt.an').count() === 1); await p.close(); await q.waitForFunction(() => window.__urkern?.game, null, { timeout: 8000 }); await q.waitForTimeout(300); await tap(q); ok('Zweites Fenster übernimmt nach dem Schließen', true);
  await q.locator('.zahn').tap(); await q.waitForSelector('.blatt.an'); await q.waitForTimeout(400); await q.screenshot({ path: '.shots/einstellungen.png' });
  // Kopien liegen in 10-Minuten-Fächern: nicht über eine Grenze hinweg prüfen
  { const rest = 600e3 - (Date.now() % 600e3); if (rest < 40e3) await q.waitForTimeout(rest + 500); }
  const round = await q.evaluate(async () => { const u = window.__urkern; u.game.s.stats.eaten = 777; const t = u.saveText(); u.game.s.stats.eaten = 555; await u.importText(t); return u.game.s.stats.eaten; }); ok('Export und Import', round >= 777);
  // kaputter Stand: nie still überschreiben
  await q.evaluate(async () => { const u = window.__urkern; await u.save(); u.canSave = false; await new Promise((ok) => { const r = indexedDB.open('urkern', 1); r.onsuccess = () => { const t = r.result.transaction('stand', 'readwrite'); t.objectStore('stand').put({ key: 'aktuell', time: 1, text: 'URKERN1.abc.{kaputt' }); t.oncomplete = () => { r.result.close(); ok(); }; }; }); });
  await q.reload(); await q.waitForSelector('.blatt.an'); await q.waitForTimeout(500); await q.screenshot({ path: '.shots/retten.png' });
  const kept = await q.evaluate(() => new Promise((ok) => { const r = indexedDB.open('urkern', 1); r.onsuccess = () => { const a = r.result.transaction('stand').objectStore('stand').getAll(); a.onsuccess = () => { r.result.close(); ok(a.result.some((x) => x.key.startsWith('kaputt-') && x.text.includes('{kaputt')) && a.result.some((x) => x.key === 'aktuell' && x.text.includes('{kaputt'))); }; }; })); ok('Kaputter Stand bleibt erhalten', kept);
  await q.evaluate(() => history.back()); await q.waitForTimeout(400); ok('Rettungsfenster übersteht die Zurück-Taste', (await q.locator('.blatt.an h2').textContent()).includes('retten'));
  { const [fc] = await Promise.all([q.waitForEvent('filechooser'), q.locator('.blatt .knopf', { hasText: 'Datei laden' }).tap()]); await fc.setFiles({ name: 'x.txt', mimeType: 'text/plain', buffer: Buffer.from('Unsinn') }); await q.waitForTimeout(500); await q.locator('.blatt .x').last().tap(); await q.waitForTimeout(700); ok('Falsche Datei führt zurück zur Rettung', (await q.locator('.blatt.an h2').last().textContent()).includes('retten')); }
  await q.evaluate(() => { const u = window.__urkern; u.offset += 600e3; u.comeBack(); }); await q.waitForTimeout(400); ok('Rettung übersteht den Hintergrund', (await q.locator('.blatt.an h2').last().textContent()).includes('retten')); await q.evaluate(() => { window.__urkern.offset = 0; });
  await q.locator('.blatt .knopf', { hasText: 'Laden' }).first().tap(); await q.waitForTimeout(600); { const n = await q.evaluate(() => window.__urkern.game.s.stats.eaten); ok('Kopie lädt (Stand vor dem Import)', n >= 555 && n < 777, String(n)); }
  // abgerissene Datenbank: Speichern erholt sich
  const saved = await q.evaluate(async () => { const u = window.__urkern; await u.save(); const del = indexedDB.deleteDatabase('urkern'); await new Promise((ok) => { del.onsuccess = del.onerror = del.onblocked = ok; }); u.game.s.stats.eaten = 4321; await u.save(); return new Promise((ok) => { const r = indexedDB.open('urkern', 1); r.onsuccess = () => { try { const a = r.result.transaction('stand').objectStore('stand').get('aktuell'); a.onsuccess = () => { r.result.close(); ok(Number(/"eaten":(\d+)/.exec(a.result?.text ?? '')?.[1] ?? 0) >= 4321); }; } catch { ok(false); } }; }); }); ok('Speichern erholt sich nach Verbindungsabriss', saved); await tap(q);
  const h0 = await q.evaluate(() => history.length); for (let i = 0; i < 3; i++) { await q.locator('.zahn').tap(); await q.waitForTimeout(350); await q.locator('.blatt .x').tap(); await q.waitForTimeout(400); } ok('Menüs müllen den Verlauf nicht voll', (await q.evaluate(() => history.length)) <= h0 + 1);
  await ctx.close();
}
await Promise.all([stand().catch((e) => ok('Ablauf Spielstand', false, e.message.split('\n')[0])), spiel().catch((e) => ok('Ablauf Spiel', false, e.message.split('\n')[0]))]);
await br.close(); await srv2.close(); await srv.close().catch(() => {}); process.exit(failed ? 1 : 0);
