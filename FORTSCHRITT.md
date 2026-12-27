# Fortschritt

**Nächster Schritt:** siehe „Offen“, oberster Punkt.

## Erledigt
- Projektgerüst, Arbeitsregeln, Plan mit eingearbeiteter Planprüfung
- Phase 1: Spielfeld-Logik mit Sog, Serie, Abprallen; 16 Orte und Kerne; Kamera-Zoom beim Aufstieg; Klang und Musik; Speichern mit Sicherungskopien; PWA mit Offline-Start; GitHub Actions

- Phase 1 hat ihr Prüftor bestanden (zwei Prüfrunden, alle Funde behoben)
- Phase 2 gebaut: Skilltree (37 von 45+ Knoten, Zweige Umlauf und Glück kommen mit den Welten), AFK, Ziel und Hinweis, erste Simulation

## Simulation, Stand Phase 2 (erster Run, aktiv)
| Molekül | Staubkorn | Kiesel | Meteorit | Asteroid | Mond | Käufe in 90 min | längste Kaufpause |
|---|---|---|---|---|---|---|---|
| 3 min | 8 min | 15 min | 24 min | 35 min | 48 min | 106 | 2 min 20 s |

## Offen
1. Prüftor Phase 2 abschließen
2. Phase 3: Welten
3. Phasen 4 bis 7 laut `BAUPLAN.md`

## Entscheidungen
- Der Standard-Branch des Repos ist `claude/pensive-archimedes-71lh2j`, weil das Repo leer war. Die Veröffentlichung läuft immer vom Standard-Branch, egal wie er heißt.
- Steuerung: schwebender Daumen-Stick statt direktem Nachziehen, damit man endlos in jede Richtung kommt.
- Stufenschwellen kommen aus der Simulation (Phase 2 und 4) und sind bis dahin vorläufig.

## Nur Leon kann das
- GitHub Pages einschalten: Repo → Settings → Pages → Source „GitHub Actions“. Bis dahin baut und prüft die Action nur, danach veröffentlicht jeder Push.

## Bekannte Grenzen
- In der Bauumgebung gibt es keine Grafikkarte. Bildrate auf dem Handy ist deshalb nicht gemessen. Gemessen: 17 Zeichenaufrufe, etwa 35 000 Dreiecke, Logik unter 0,1 ms je Bild.
