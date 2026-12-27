# Fortschritt

**Nächster Schritt:** siehe „Offen“, oberster Punkt.

## Erledigt
- Projektgerüst, Arbeitsregeln, Plan mit eingearbeiteter Planprüfung
- Phase 1: Spielfeld-Logik mit Sog, Serie, Abprallen; 16 Orte und Kerne; Kamera-Zoom beim Aufstieg; Klang und Musik; Speichern mit Sicherungskopien; PWA mit Offline-Start; GitHub Actions

- Phase 1 hat ihr Prüftor bestanden (zwei Prüfrunden, alle Funde behoben)
- Phase 2 gebaut: Skilltree (37 von 45+ Knoten, Zweige Umlauf und Glück kommen mit den Welten), AFK, Ziel und Hinweis, erste Simulation

## Simulation, Stand Phase 2
Erster Run, durchgehend aktiv (Minuten bis zur Stufe):

| Molekül | Staubkorn | Kiesel | Meteorit | Asteroid | Mond | Gesteinsplanet | Käufe in 90 min | längste Kaufpause | längste Zeit ohne Neues |
|---|---|---|---|---|---|---|---|---|---|
| 3 | 8 | 15 | 24 | 35 | 48 | 64 | 133 | 1 min 22 s | 9 min |

Drei Tage ohne Urknall:

| Spielertyp | Mond nach | Riesenplanet nach | längste aktive Kaufpause Tag 1 | Tag 1 bis 3 | längste aktive Zeit ohne Neues |
|---|---|---|---|---|---|
| Fast nur AFK | 2 Tage | nicht in 3 Tagen | 1 min 48 s | 3 min | 5 min |
| 1 Stunde pro Tag | 5 h 44 min | 13 h 1 min | 1 min 42 s | 18 min | 1 h 4 min |
| Sehr intensiv | 48 min | 4 h 3 min | 14 min | 96 min | 18 h 17 min |

**Noch nicht erfüllt:** Die 5-Minuten-Grenze für Käufe hält nur im ersten Run (90 Minuten geprüft). Wer einen Run über viele Stunden streckt, landet darüber, bei sehr intensivem Spiel schon am ersten Tag. Lösen soll das der Urknall in Phase 4. Ab dann prüft die Simulation die Grenze über alle 90 Tage und bricht sonst mit Fehler ab.

Geprüft im Test: Die Formel der Simulation trifft das echte Spielfeld am Anfang, in der Mitte und am Ende einer Stufe, auch mit gekauften Skills (erlaubt 0,8- bis 1,25-fach, mit den Testaufbauten gemessen 0,81- bis 1,20-fach). Aktiv ist nach dieser Formel je nach Skills 2,4- bis 3,6-mal so schnell wie AFK, ohne Skills genau 3-mal. Offen ohne Finger bringt gleich viel wie geschlossen, auch mit angestauter Masse (Abweichung unter 7 %). Neue Stufen warten, solange ein Menü offen ist, und eine eben erst betretene Stufe zieht nicht durch Abwesenheit vorbei. Beide Wege im Skilltree lohnen sich, geprüft über ganze Tage: der Jäger bei langem Spielen am Stück, der Träumer, wenn das Spiel meist zu ist (auch bei 1 Stunde pro Tag).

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
- In der Bauumgebung gibt es keine Grafikkarte. Bildrate auf dem Handy ist deshalb nicht gemessen. Gemessen: etwa 18 Zeichenaufrufe, 32 000 bis 45 000 Dreiecke, Logik unter 0,1 ms je Bild.
