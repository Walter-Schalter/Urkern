# Urkern – Arbeitsregeln

`BAUPLAN.md` ist verbindlich (Abschnitt 1 ist fest). `PLAN.md` = Umsetzung, `FORTSCHRITT.md` = Stand. „Mach weiter“ heißt: FORTSCHRITT.md lesen, beim nächsten Schritt weitermachen, keine Rückfragen.

## Befehle
- `npm run dev` / `npm run build` / `npm run preview`
- `npm run check` = Typprüfung + Tests + Build (muss vor jedem Push grün sein)
- `npm run sim` = Balance-Simulation (3 Spielertypen, 90 Tage), Fehler bei Zielverletzung
- `npm run bot` = Playwright-Bot mit echten Berührungen gegen den Build; einzeln mit `npm run bot knall`, `rausch`, `stand` oder `spiel`
- `node tools/messen.mjs` = Aussetzer, Zeichenaufrufe, Dreiecke im Spiel (vor und nach Grafikänderungen)
- `node tools/kosten.mjs 0,7,12` = Malzeit je Stufe und Bestandteil (nur Software-Grafik, nur im Vergleich)
- `npm run shots` = Screenshots nach `.shots/` (nicht im Git); `node tools/shots.mjs rausch <stufe>` zeigt einen ganzen Rausch

## Regeln
- `src/core/` kennt weder DOM noch Three.js noch `Date.now()`/`Math.random()` (Zeit und Zufall werden hereingereicht). Tests und Simulation nutzen genau diesen Code.
- Spielwerte stehen in `src/core/data/`, Logik daneben, Darstellung in `src/render/`, Oberfläche in `src/ui/`.
- Spielstand-Format ändern: `SAVE_VERSION` erhöhen, Migration in `src/core/save.ts`, alten Stand als Fixture in `tests/fixtures/` ablegen.
- SPOILER: Geheime Welten, Mutationen und Geheimnisse nur in `src/core/data/` und `GEHEIM-NICHT-LESEN.md` nennen. Nie in Plan, Fortschritt, Commits, Screenshots für Leon oder Nachrichten.
- Tests nie löschen, abschwächen oder überspringen. Balance: Werte anpassen, nicht die Ziele.
- Texte auf Deutsch, nur Größen- und Mutationsnamen auf Englisch. Kein Countdown, kein Verlust, keine roten Warnzähler.
- Browser ist vorinstalliert (Playwright global), nie `playwright install`.
- Kein PR ohne Auftrag. Commit und Push nach jedem Teilschritt.
