# Fortschritt

**Nächster Schritt:** Die Verbesserungsrunden A, B und C sind fertig. Phase 5 beginnt erst, wenn Leon es sagt. Kurzfassung für Leon: `MORGEN-LESEN.md`.

## Erledigt
- Projektgerüst, Arbeitsregeln, Plan mit eingearbeiteter Planprüfung
- Phase 1: Spielfeld-Logik mit Sog, Serie, Abprallen; 16 Orte und Kerne; Kamera-Zoom beim Aufstieg; Klang und Musik; Speichern mit Sicherungskopien; PWA mit Offline-Start; GitHub Actions

- Phase 1 hat ihr Prüftor bestanden (zwei Prüfrunden, alle Funde behoben; die letzten zwei Korrekturen hat der Bot geprüft, kein eigener Prüfer)
- Phase 2 abgeschlossen (sechs Prüfrunden, zuletzt noch ein echter Fehler: Die Eruption am Stern hatte keinen Knopf. Behoben und mit Tests und Bot geprüft, ohne weitere Prüferrunde): Skilltree (37 von 45+ Knoten, Zweige Umlauf und Glück kommen mit den Welten), AFK, Ziel und Hinweis, erste Simulation
- Grafikrunde abgeschlossen (2 Prüfrunden): neuer Look auf allen Stufen, Regeln in `STIL.md`, Vergleich in `screenshots/alle-stufen-vorher.png` und `-nachher.png`. Die Prüfung fand zwei echte Fehler, beide behoben: Schub und Eruption zählten zuletzt Gegessenes doppelt (jetzt mit Test), „Blitze aus“ wirkte nicht auf die Spielgrafik. Die drei schwächsten Stellen sind verbessert: Treffer auf leuchtenden Kernen, größere Beute in den späten Stufen, erkennbare Formen im Vordergrund
- Phase 3, Teil 1: System für Welten mit fünf Beispielwelten. Nebel und Weltkeime zum Einfangen, Größen, 12 Mutationen mit eigenem Stoff, Funken und Klang, Fund-Animationen, Schnellöffnen, Umlauf, Beste einsetzen, Lieblinge, Verkaufen, Krachen, Album mit Dauerbonus, Chancen zum Nachlesen, Pechschutz, Skillzweige Umlauf und Glück, dritter Weg „Sammler“ (jetzt 56 Knoten)

- Phase 3 hat ihr Prüftor bestanden (zwei Runden, zehn echte Fehler behoben)
- Phase 3, Teil 2: 240 Welten aus 22 Familien, davon 22 geheim, von fünf Unteragenten gebaut, in Übersichtsbildern angesehen. Zu Ähnliches wurde ersetzt (6) oder gestrichen (2). Die Familien tauchen zwischen Kiesel und Sonnensystem nach und nach auf. Schnellöffnen hält nur noch bei Seltenem, die Fundliste scrollt
- Phase 4: Urknall mit Vorschau, Mitnahme von Welten, Film (Kollaps, Stille, Knall) und Klang; Sternenhimmel mit 83 Sternen in 9 Sternbildern, 64 davon ändern Regeln; Automatik nur nach Einschalten; Stufen bis Sonnensystem und weiter neu geeicht; Simulation über 90 Tage mit harten Zielen

- Verbesserungsrunde A abgeschlossen (eine Prüfrunde, vier echte Fehler behoben, die drei schwächsten Stellen verbessert):
  - **Hakeln:** Die Trefferbremse griff bei Dauerserie auf 40 bis 54 von 900 Bildern, jetzt 0 (nur noch bei Großem, höchstens alle 8 s). Dazu zwei weitere Ursachen gefunden: Die nächste Stufe wurde in einem einzigen Bild gebaut (135 ms), jetzt in Häppchen (längstes 33 ms), und der Aufstieg wartet kurz, bis sie fertig ist. Alle Effekte werden beim Start übersetzt. Einzelne lange Bilder senken die Grafikstufe schneller
  - **Klang:** Plopp und Rieseln statt Klimpern, Anteil hoher Töne von 28,7 % auf 3,0 %, Musik als ruhige Flächen, Weltfund weicher
  - **Meteorit:** echtes Gestein aus `vorlagen/materialien.jpg` auf 48 erzeugten Formen, neuer Kern mit glühenden Spalten, hartes Licht, Splitter und Staub statt Ringe und Gummi. Regeln in `STIL.md` („Echt“), Bilder `screenshots/meteorit-vorher.png`, `-nachher.png`, `-einschlag.png`
  - Gemessen (Software-Grafik): 44 Zeichenaufrufe (vorher 51 bis 54), höchstens 159 000 Dreiecke (vorher bis 187 000, Ziel 150 000), 12 Texturen, 604 KB neue Bilddaten. **Nur auf dem Handy prüfbar:** Bildrate, Wärme, ob das Hakeln wirklich weg ist, und wie der Klang über den Lautsprecher wirkt. Die Bildtexturen kosten in der Software-Grafik mehr Zeit als der alte Look
  - Bot: Wischt im Test jetzt im Tempo eines Daumens. Der gelegentlich rote Punkt „Karte findet zurück“ lag daran, nicht am Spiel

- Verbesserungsrunde B abgeschlossen, der Rausch:
  - **Rausch:** Eine warme Serie lädt ihn auf (etwa 70 s, feiner Faden unter der Serie, bleibt gespeichert). Dann 8 s: Alles stürzt spiralförmig in den Kern, auch Riesen, die dabei zerreißen. Am Ende Explosion mit Belohnung. Ohne Finger läuft die Zeit nur mit 35 %, in Menüs steht sie. Kein Countdown, die Anzeige zählt nur die Beute hoch
  - **Überraschungen:** Goldbrocken (weicht aus, drei Treffer, ab Staubkorn) und Trümmerschauer (ab Kiesel)
  - **Serie am Anschlag:** Jeder Rausch derselben Serie legt etwas auf ×2,50 drauf (`tiefBonus`), dazu zählt die Serie sichtbar weiter
  - **Bild und Klang:** `src/render/rausch.ts` (Sogscheibe, Druckwelle), je ein Zeichenaufruf, beim Start übersetzt. Meteorit mit Glut, Trümmern und Staub, übrige Stufen in Stufenfarben. Klang tief: Grollen, Einatmen, Schlag
  - **Balance:** Werte in `BAL.rausch` und `RAUSCH`. Damit das Tempo gleich bleibt, gleicht `Game.einsaug()` den Mehrertrag aus. Der Ausgleich steckt in `activeUnits`, deshalb ist nichts davon ein dauerhafter Bonus
  - Gemessen: Stufe 4 unverändert 45 Zeichenaufrufe und 185 000 Dreiecke, Stufe 7 jetzt 56 (vorher 55) und 239 000 (vorher 216 000, zufallsabhängig). Im Rausch höchstens 22 Zeichenaufrufe, 0 neue Programme. Keine gebremsten Bilder
  - Prüfung: eine Runde, acht echte Fehler, alle behoben (Wellen verschluckten den Goldbrocken, Beute wuchs im offenen Menü, Verluste bei Neuladen und Urknall, „Blitze aus“ im Rausch). Dabei Spielstand Version 7. Bot 52 von 52 Punkten grün, 85 Tests. Die Korrekturen haben Tests und Bot geprüft, kein eigener Prüfer
  - Bilder: vorher `screenshots/meteorit-nachher.png`, nachher `screenshots/rausch-meteorit.jpg` und `rausch-gesteinsplanet.jpg`. **Nur auf dem Handy prüfbar:** Bildrate im Rausch, Klang über den Lautsprecher, Vibration

- Verbesserungsrunde C abgeschlossen, alle Stufen:
  - **Look:** Alle 16 Stufen und die endlosen danach haben echte Stoffe, hartes Licht und eigene Hintergründe. Neue Bausteine siehe `STIL.md`. Welten behalten ihre Figur und haben jetzt echtes Material (`welten/kit.ts`). Nebel im Menü zeigt dasselbe Gas wie im Spiel
  - **Einschlag und Rausch:** Farben je Stufe (`wucht`), Explosion folgt dem Kern, beim Aufstieg wechselt der Kern im Lichtblitz
  - **Gemessen (Software-Grafik):** höchstens 30 Zeichenaufrufe (vorher 44 bis 58), höchstens 152 000 Dreiecke (vorher 189 000 bis 239 000; die meisten Stufen liegen jetzt unter 135 000), 25 Programme beim Start (vorher 48), 159 KB neue Bilddaten. Die nächste Stufe vorzubereiten kostet höchstens rund 40 ms. Welten in Nahansicht rechnen in Software-Grafik etwa 1,6- bis 1,9-mal so lang wie vorher
  - **Prüfung:** eine Runde. Zwei echte Fehler behoben (nach einem Verlust der Grafikdaten fehlte die Struktur; in Stufe Staubkorn waren einzelne Moleküle unsichtbar, aber fangbar), dazu Stellen im Shader, die manche Handys anders rechnen könnten. Der Bot fand, dass der Planetenkern beim Start nicht vorbereitet wurde. Die Korrekturen haben Tests, Bot und Bilder geprüft, kein eigener Prüfer. 85 Tests und alle vier Bot-Teile grün. Keine Balance geändert, deshalb keine neue Simulation
  - Bilder: `screenshots/alle-stufen-runde-c-vorher.jpg`, `-nachher.jpg` und `runde-c-*.jpg` (links vorher, rechts nachher). **Nur auf dem Handy prüfbar:** Bildrate, Wärme, Akku

## Simulation, Stand Runde B (`npm run sim`, 90 Tage, alle Ziele eingehalten)

| | Fast nur AFK | 1 Stunde pro Tag | Sehr intensiv |
|---|---|---|---|
| Gesteinsplanet (Tag) | 2,5 | 0,5 | 0,04 |
| Riesenplanet | 4,5 | 2 | 0,3 |
| Stern | 9,5 | 5 | 1,2 |
| Sonnensystem | 23,5 | 14 | 4,0 |
| Sternhaufen | 39 | 23 | 7,2 |
| Nebel | 68,5 | 40 | 12,6 |
| Galaxie | später | 72 | 23,2 |
| Galaxienhaufen | später | später | 34,2 |
| Multigalaxie | später | später | 59,6 |
| Erster Urknall nach aktivem Spiel | 35 min | 1 h | 1 h 10 min |
| Urknalle in 90 Tagen | 243 | 455 | 1599 |
| Rausche in 90 Tagen | 633 | 3809 | 30492 |
| Aktive Zeit je Run (Mitte) | 4 min | 10 min | 28 min |
| Längste aktive Kaufpause | 3 min | 3 min | 3 min |
| Längste aktive Zeit ohne Neues | 6 min | 30 min | 47 min |
| Längste Zeit ohne wirklich Neues | 0,5 Tage | 0,5 Tage | 0,4 Tage |

„Wirklich Neues“ zählt neue Stufen, neue Sterne, neue Welten und jeden Urknall. Ohne die Urknalle wären die Lücken in späten Wochen größer, Ereignisse, Bewohner, Geheimnisse und Erfolge aus Phase 5 sollen sie füllen. Die Spieler der Simulation zünden genau dann, wenn das Spiel selbst dazu rät (`Game.urRat`), eigene Regeln haben sie nicht mehr. Die Kaufpausen zählen auch Käufe der eingeschalteten Automatik. Ohne jede Automatik gemessen (25 Tage mit 1 Stunde, 10 Tage intensiv): längste Pause gut 3 Minuten.

Geändert an einem Test: Der Vergleich der Wege über ganze Tage rechnet jetzt ohne Urknall und ohne zufällige Funde, weil deren Schwankung größer war als der Unterschied der Wege. Die Bedingung selbst (Jäger vorn bei langem Spielen, Träumer vorn bei AFK) ist gleich geblieben.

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
1. Prüftor Phase 4: Runde 1 nicht bestanden, alle gemeldeten Fehler behoben (Rat zum Urknall, Reife des ersten Urknalls, Gedächtnis und Wege, alte Stände ab Stufe 8, doppelte Nebel, Doppeltipp, Prallfeder, Sterne der Ruhe, kleine Handys, Chancenliste, Schalter nach dem Kauf, fehlende Tests), Runde 2 wurde nicht mehr gemacht. **Die Verbesserungsrunden A, B und C aus `PLAN.md` §11 sind fertig.** Phasen 5 bis 7 ruhen, bis Leon sie freigibt. Vor Phase 5 fehlt noch Prüfrunde 2 der Phase 4. Dafür vorgemerkt: geheime Mutationen, `GEHEIM-NICHT-LESEN.md`, weitere Sterne für Ereignisse und Bewohner
2. Phasen 5 bis 7 laut `BAUPLAN.md`

Regel ab jetzt: höchstens 2 Prüfrunden pro Phase, weitere nur bei schweren Fehlern.

## Arbeitsweise für neue Sitzungen
- Eine Sitzung baut höchstens eine Phase und lässt sie prüfen. Es arbeitet immer nur eine Sitzung am Branch.
- Vor dem Bauen lesen: `CLAUDE.md`, `BAUPLAN.md` (nur die Abschnitte der Phase, dazu 1, 6, 9, 11), diese Datei, `PLAN.md` §7 und §8, bei Optik `STIL.md`. Code gezielt suchen statt ganz lesen (rund 9800 Zeilen).
- Reihenfolge am Ende: Werte einstellen → `npm run check` → Bot → `npm run sim` (rund 10 Minuten, im Hintergrund, Bot nicht gleichzeitig starten, sonst laufen Wartezeiten ab) → Bilder ansehen → Prüfer.
- Schwellen neu eichen, wenn sich das Tempo ändert: `tools/eichen-anfang.ts` (Stufen 1–7), `tools/eichen-spaet.ts` (Stufen 8–15). Für ein kurzes Bild reicht `npm run sim 12`.
- Neue dauerhafte Boni (Erfolge, Bewohner, Geheimnisse) müssen in `dauerLg` der Stats einfließen, damit die Urknall-Formel sie als normale Stärke kennt.
- Das Feld gegen die Formel (`Game.expected()`) prüfen Tests: Wer am Feld etwas ändert, misst mit `src/sim/fieldbot.ts` nach.

## Kleinigkeiten (gesammelt, nicht dringend)
- Aus Runde C: Atom und Galaxienhaufen haben eher dunkle, zarte Kerne; Aufbauten auf Welten werfen keine Schatten aufeinander; lackiertes Gold wirkt noch wie Lack; nach einem Verlust der Grafikdaten fehlt der Hintergrund einige Bilder lang
- Aus Runde B: Mit dem Stern „Boden“ klingt die vertiefte Serie bis zum Urknall nicht ab (wächst nur sehr langsam)
- Aus Runde A: Umrisse großer Brocken zeigen aus der Nähe gerade Strecken; einige Mutationsklänge klimpern noch bewusst als Besonderes
- Aus der Prüfung von Phase 4: „Wechselspiel“ bringt mit drei Wegen nichts mehr, „Ansteckung“ erreicht nur einfache Mutationen, laufendes „Morgenlicht“ wird nicht angezeigt, „Nachklang“ vergisst den Höchststand beim Neuladen
- Urknall-Dialog: nur die 24 stärksten Welten wählbar, von einem Stapel nur ein Stück
- „Ein neuer Himmel“ entfällt, wenn man im ersten Urknall-Film neu lädt
- Mit „Blitze aus“ wird das Bild beim Knall trotzdem in einem Schritt halb hell
- Sternbilder könnten eine feine Figur und je Regelstern ein eigenes Symbol bekommen (Phase 7)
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
- Erledigt: GitHub Pages ist eingeschaltet. Jeder Push veröffentlicht nach https://walter-schalter.github.io/Urkern/

## Bekannte Grenzen
- In der Bauumgebung gibt es keine Grafikkarte. Bildrate auf dem Handy ist deshalb nicht gemessen. Gemessen: etwa 18 Zeichenaufrufe, 32 000 bis 49 000 Dreiecke, Logik unter 0,1 ms je Bild.
