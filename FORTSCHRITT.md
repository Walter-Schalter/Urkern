# Fortschritt

**Nächster Schritt:** siehe „Offen“, oberster Punkt.

## Erledigt
- Projektgerüst, Arbeitsregeln, Plan mit eingearbeiteter Planprüfung
- Phase 1: Spielfeld-Logik mit Sog, Serie, Abprallen; 16 Orte und Kerne; Kamera-Zoom beim Aufstieg; Klang und Musik; Speichern mit Sicherungskopien; PWA mit Offline-Start; GitHub Actions

- Phase 1 hat ihr Prüftor bestanden (zwei Prüfrunden, alle Funde behoben)
- Phase 2 gebaut: Skilltree (37 von 45+ Knoten, Zweige Umlauf und Glück kommen mit den Welten), AFK, Ziel und Hinweis, erste Simulation

## Simulation, Stand Phase 2
Erster Run, durchgehend aktiv (Minuten bis zur Stufe):

| Molekül | Staubkorn | Kiesel | Meteorit | Asteroid | Mond | Gesteinsplanet | Käufe in 90 min | längste Kaufpause |
|---|---|---|---|---|---|---|---|---|
| 3 | 8 | 15 | 24 | 35 | 48 | 64 | 122 | 1 min 40 s |

Drei Tage ohne Urknall (gesamte Zeit bis zur Stufe):

| Spielertyp | Mond | Riesenplanet | längste aktive Kaufpause |
|---|---|---|---|
| Fast nur AFK | 20 h | 1 Tag 8 h | 3 min |
| 1 Stunde pro Tag | 13 h | 20 h | 26 min |
| Sehr intensiv | 8 h 26 min | 12 h | 66 min |

Die langen Kaufpausen am zweiten und dritten Tag sind erwartet: Hier fehlt noch der Urknall, der genau dafür da ist. Ab Phase 4 gilt die 5-Minuten-Grenze für die ganzen 90 Tage und führt sonst zum Fehler.

Die Formel der Simulation wird im Test gegen das echte Spielfeld gemessen, auch mit gekauften Skills (Abweichung 0,8- bis 1,3-fach).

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
