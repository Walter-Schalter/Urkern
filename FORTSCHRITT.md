# Fortschritt

**Nächster Schritt:** siehe „Offen“, oberster Punkt.

## Erledigt
- Projektgerüst, Arbeitsregeln, Plan mit eingearbeiteter Planprüfung
- Phase 1: Spielfeld-Logik mit Sog, Serie, Abprallen; 16 Orte und Kerne; Kamera-Zoom beim Aufstieg; Klang und Musik; Speichern mit Sicherungskopien; PWA mit Offline-Start; GitHub Actions

## Offen
1. Prüftor Phase 1 abschließen
2. Phase 2: Skilltree, AFK, nächstes Ziel, Simulation
3. Phasen 3 bis 7 laut `BAUPLAN.md`

## Entscheidungen
- Der Standard-Branch des Repos ist `claude/pensive-archimedes-71lh2j`, weil das Repo leer war. Die Veröffentlichung läuft immer vom Standard-Branch, egal wie er heißt.
- Steuerung: schwebender Daumen-Stick statt direktem Nachziehen, damit man endlos in jede Richtung kommt.
- Stufenschwellen kommen aus der Simulation (Phase 2 und 4) und sind bis dahin vorläufig.

## Nur Leon kann das
- GitHub Pages einschalten: Repo → Settings → Pages → Source „GitHub Actions“. Bis dahin baut und prüft die Action nur, danach veröffentlicht jeder Push.

## Bekannte Grenzen
- In der Bauumgebung gibt es keine Grafikkarte. Bildrate auf dem Handy ist deshalb nicht gemessen. Gemessen: 17 Zeichenaufrufe, etwa 35 000 Dreiecke, Logik unter 0,1 ms je Bild.
