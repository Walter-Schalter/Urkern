# Fortschritt

**Nächster Schritt:** siehe „Offen“, oberster Punkt.

## Erledigt
- Projektgerüst, Arbeitsregeln, Plan mit eingearbeiteter Planprüfung
- Phase 1: Spielfeld-Logik mit Sog, Serie, Abprallen; 16 Orte und Kerne; Kamera-Zoom beim Aufstieg; Klang und Musik; Speichern mit Sicherungskopien; PWA mit Offline-Start; GitHub Actions

- Phase 1 hat ihr Prüftor bestanden (zwei Prüfrunden, alle Funde behoben; die letzten zwei Korrekturen hat der Bot geprüft, kein eigener Prüfer)
- Phase 2 abgeschlossen (sechs Prüfrunden, zuletzt noch ein echter Fehler: Die Eruption am Stern hatte keinen Knopf. Behoben und mit Tests und Bot geprüft, ohne weitere Prüferrunde): Skilltree (37 von 45+ Knoten, Zweige Umlauf und Glück kommen mit den Welten), AFK, Ziel und Hinweis, erste Simulation
- Grafikrunde abgeschlossen (2 Prüfrunden): neuer Look auf allen Stufen, Regeln in `STIL.md`, Vergleich in `screenshots/alle-stufen-vorher.png` und `-nachher.png`. Die Prüfung fand zwei echte Fehler, beide behoben: Schub und Eruption zählten zuletzt Gegessenes doppelt (jetzt mit Test), „Blitze aus“ wirkte nicht auf die Spielgrafik. Die drei schwächsten Stellen sind verbessert: Treffer auf leuchtenden Kernen, größere Beute in den späten Stufen, erkennbare Formen im Vordergrund
- Phase 3, Teil 1: System für Welten mit fünf Beispielwelten. Nebel und Weltkeime zum Einfangen, Größen, 12 Mutationen mit eigenem Stoff, Funken und Klang, Fund-Animationen, Schnellöffnen, Umlauf, Beste einsetzen, Lieblinge, Verkaufen, Krachen, Album mit Dauerbonus, Chancen zum Nachlesen, Pechschutz, Skillzweige Umlauf und Glück, dritter Weg „Sammler“ (jetzt 56 Knoten)

- Phase 3, Teil 2: 240 Welten aus 22 Familien, davon 22 geheim, von fünf Unteragenten gebaut, in Übersichtsbildern angesehen. Zu Ähnliches wurde ersetzt (6) oder gestrichen (2). Die Familien tauchen zwischen Kiesel und Sonnensystem nach und nach auf. Schnellöffnen hält nur noch bei Seltenem, die Fundliste scrollt

## Simulation, Stand Phase 3
Erster Run, durchgehend aktiv (Minuten bis zur Stufe):

| Molekül | Staubkorn | Kiesel | Meteorit | Asteroid | Mond | Gesteinsplanet | längste Kaufpause | längste Zeit ohne Neues |
|---|---|---|---|---|---|---|---|---|
| 3 | 8 | 15 | 24 | 35 | 47 | 62 | 64 s | 4,9 min |

Drei Tage ohne Urknall:

| Spielertyp | Gesteinsplanet nach | Riesenplanet nach | längste aktive Kaufpause Tag 1 | Tag 1 bis 3 | längste aktive Zeit ohne Neues |
|---|---|---|---|---|---|
| Fast nur AFK | 2 Tage 12 h | nicht in 3 Tagen | 60 s | 3 min 28 s | 3 min |
| 1 Stunde pro Tag | 12 h 35 min | 1 Tag | 76 s | 18 min 48 s | 5 min |
| Sehr intensiv | 1 h 2 min | 4 h | 47 min 42 s | 2 h 44 min | 17 min |

Welten bringen am Ende des ersten Runs etwa ×23. Die 5-Minuten-Grenze hält wie bisher nur im ersten Run, für längere Spielzeit kommt in Phase 4 der Urknall.

Leistung mit vollem Umlauf (Stufen 7, 10, 15): 47 bis 60 Zeichenaufrufe, 130 000 bis 162 000 Dreiecke, 1,6 bis 2,7 ms Rechenzeit je Bild (Software-Grafik, Bildrate auf dem Handy nicht gemessen). Danach wurden die Umlauf-Welten noch etwas vereinfacht.

## Simulation, Stand Phase 2
Erster Run, durchgehend aktiv (Minuten bis zur Stufe):

| Molekül | Staubkorn | Kiesel | Meteorit | Asteroid | Mond | Gesteinsplanet | Käufe in 90 min | längste Kaufpause | längste Zeit ohne Neues |
|---|---|---|---|---|---|---|---|---|---|
| 3 | 8 | 15 | 24 | 35 | 48 | 64 | 133 | 1 min 22 s | 9 min |

Drei Tage ohne Urknall:

| Spielertyp | Mond nach | Riesenplanet nach | längste aktive Kaufpause Tag 1 | Tag 1 bis 3 | längste aktive Zeit ohne Neues |
|---|---|---|---|---|---|
| Fast nur AFK | 2 Tage | nicht in 3 Tagen | 1 min 48 s | 3 min | 5 min |
| 1 Stunde pro Tag | 5 h 44 min | 13 h 1 min | 1 min 36 s | 20 min | 1 h 4 min |
| Sehr intensiv | 48 min | 4 h 3 min | 17 min | 1 h 53 min | 18 h 39 min |

**Noch nicht erfüllt:** Die 5-Minuten-Grenze für Käufe hält nur im ersten Run (90 Minuten geprüft). Wer einen Run über viele Stunden streckt, landet darüber, bei sehr intensivem Spiel schon am ersten Tag. Auch die Stufen ziehen sich dann: Der Riesenplanet braucht durchgehend gespielt rund 5 Stunden, der Stern noch deutlich länger. Lösen soll beides der Urknall in Phase 4. Ab dann prüft die Simulation die Grenze über alle 90 Tage und bricht sonst mit Fehler ab.

Geprüft im Test: Die Formel der Simulation trifft das echte Spielfeld am Anfang, in der Mitte und am Ende einer Stufe, auch mit gekauften Skills (erlaubt 0,8- bis 1,25-fach, mit den Testaufbauten auf den Stufen 2, 5, 7, 8 und 9 gemessen 0,81- bis 1,22-fach). Aktiv ist nach dieser Formel je nach Skills 2,4- bis 3,6-mal so schnell wie AFK, ohne Skills genau 3-mal. Offen ohne Finger bringt gleich viel wie geschlossen, auch mit angestauter Masse (Abweichung unter 7 %). Neue Stufen warten, solange ein Menü offen ist, und eine eben erst betretene Stufe zieht nicht durch Abwesenheit vorbei. Beide Wege im Skilltree lohnen sich, geprüft über ganze Tage: der Jäger bei langem Spielen am Stück, der Träumer, wenn das Spiel meist zu ist (auch bei 1 Stunde pro Tag).

## Offen
1. Prüftor Phase 3: Runde 1 fand acht echte Fehler, alle behoben (Doppeltipp verkaufte Geschütztes, Sammlung endete bei 200, Schnellöffnen hielt zu oft, Hinweise im Album unsichtbar, Doppeltipp übersprang Funde, Gleiches ließ sich nicht krachen, Krachen war nicht zu sehen, entfernte Welten machten die Sammlung leer). Runde 2: bestanden, dazu zwei kleine Fehler behoben (Hinweis im Album lag am Rand außer Sicht, Krachen aus der Liste ließ die Welt kurz schrumpfen)
   Für Phase 4 mitnehmen: Das Album füllt sich zu schnell (nach 2 Tagen fast alle offenen Welten). Familien über mehr Stufen verteilen und Nebelmenge in Ruhe senken, zusammen mit der 90-Tage-Simulation
   Für Phase 5 vorgemerkt: geheime Mutationen und `GEHEIM-NICHT-LESEN.md`
2. Phasen 4 bis 7 laut `BAUPLAN.md`

Regel ab jetzt: höchstens 2 Prüfrunden pro Phase, weitere nur bei schweren Fehlern.

## Kleinigkeiten (gesammelt, nicht dringend)
- Sammlung zeigt nach dem Blick in eine Welt wieder nur die ersten 120
- „Wirklich verkaufen“ bleibt scharf, wenn man danach den Liebling an- und ausschaltet
- Krachen mit sehr wenig Stärke ist kaum zu sehen
- Skilltree auf kleinen Handys (360 × 640): Knoten und Namen am Rand abgeschnitten, wenig Platz für die Karte
- Bei sehr langem Spielen (10 Tage, sehr intensiv) liegen Jäger und Träumer fast gleichauf, der Unterschied der Wege ist klein
- Die Ladung der Eruption wird nicht gespeichert und beginnt nach dem Neuladen bei null
- Spielstände aus Phase 1 können durch geänderte Schwellen eine Stufe springen
- Mehrere Aufstiege in einer Abwesenheit werden erst mit dem Urknall möglich, der Zoom dafür ist noch nicht im echten Ablauf geprüft

- Aufsteigende Zahlen überlappen sich teils (Stufen 9 und 14)
- Der Sog-Kreis sieht um jeden Kern gleich aus
- Canvas-Kantenglättung läuft auf Mittel und Hoch unnötig zusätzlich, Bloom-Puffer bleiben nach dem Wechsel auf Niedrig belegt, kein Rückfall für Handys ohne HalfFloat mit 4-facher Glättung
- Einige `smoothstep` mit vertauschten Grenzen und knappe `pow`-Basen in älteren Shadern
- Grafik „Niedrig“ spart kaum Dreiecke, nur Bloom und Auflösung
- 360 × 640: Knopf „Krachen lassen“ bricht um, große Welten reichen in der Nahansicht hinter die Karte; auf Kacheln überdecken sich „Colossal“ und „×2“
- Neuladen mitten im Fund legt den Nebel zurück, das Ergebnis kann dann ein anderes sein
- Ähnliche Motive: zwei Türme auf Wolken, zwei Seerosen, drei Schläfer auf Kissen, zwei Herzen
- Kein Test-Spielstand der Version 3 ab Stufe 3
- Querformat im Browser zeigt alles sehr klein

## Entscheidungen
- Der Standard-Branch des Repos ist `claude/pensive-archimedes-71lh2j`, weil das Repo leer war. Die Veröffentlichung läuft immer vom Standard-Branch, egal wie er heißt.
- Steuerung: schwebender Daumen-Stick statt direktem Nachziehen, damit man endlos in jede Richtung kommt.
- Stufenschwellen kommen aus der Simulation (Phase 2 und 4) und sind bis dahin vorläufig.

## Nur Leon kann das
- GitHub Pages einschalten: Repo → Settings → Pages → Source „GitHub Actions“. Bis dahin baut und prüft die Action nur, danach veröffentlicht jeder Push.

## Bekannte Grenzen
- In der Bauumgebung gibt es keine Grafikkarte. Bildrate auf dem Handy ist deshalb nicht gemessen. Gemessen: etwa 18 Zeichenaufrufe, 32 000 bis 49 000 Dreiecke, Logik unter 0,1 ms je Bild.
