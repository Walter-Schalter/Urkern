# PLAN: Urkern

Umsetzung zu `BAUPLAN.md`. Bei Widerspruch gilt der Bauplan.

## 1. Architektur

```
src/core/      Logik ohne Grafik (Zahlen, Zustand, Werte, Aktionen, Spielfeld, Speichern)
src/core/data/ alle Spielwerte (Stufen, Skills, Sterne, Welten, Mutationen, Ereignisse, Erfolge …)
src/render/    Three.js: Kern, Dinge, Umgebung, Welten, Partikel, große Animationen
src/audio/     Klang und Musik, komplett per WebAudio erzeugt
src/ui/        HTML/CSS-Oberfläche, ein Modul je Menü
src/platform/  IndexedDB, Service Worker, Vibration, Fenster-Sperre
src/sim/       Balance-Simulation auf src/core
tools/         Bot, Screenshots, Icon-Erzeugung
```

- Zahlen: `break_infinity.js` (bis 1e9e15) für Materie, Masse, Urkraft, Kosten.
- Das Spielfeld (Positionen, Sog, Abprallen, Serie) ist reine Logik in `core/field.ts`; die Grafik liest nur.
- Ein Zug = Aktion auf dem Zustand + Ereignisliste. Grafik, Klang und Oberfläche reagieren auf die Ereignisse.

## 2. Tempo-Modell (Herz der Balance)

- Grundwert eines eingesaugten Dings: `v(M) = (1+M)^α`. Masse/s = `v · Kraft`, Materie/s = `v · Kraft · Materiekraft · (1 + Weltensumme)`.
- Normaler Baum: Kosten geometrisch, zusammen ergeben sie `Kraft ~ Materie^β`. Mit `A = 1-α-β` gilt: Fortschritt `x = M^A` wächst **linear mit der Zeit** und proportional zur dauerhaften Kraft. Es gibt also nirgends eine Wand, nur ein Abflachen, das der nächste Urknall auflöst.
- Urknall: Verglichen wird die Masse des Runs mit der Masse, die für die bisherige Stärke normal wäre (`src/core/urknall.ts`). Je weiter man darüber liegt, desto höher der dauerhafte Faktor, höchstens etwa ×4 je Urknall. Die Länge eines Runs eicht sich selbst nach. Möglich ab ×1,3, empfohlen ab ×2,5 oder früher, wenn seit dem letzten Kauf und bis zum nächsten zusammen über vier Minuten vergehen, oder wenn ein Run schon lange läuft: nach 40 aktiven Minuten sinkt die Schwelle binnen 20 Minuten auf ×1,3 (`Game.urRat`, derselbe Rat steuert Hinweis, Dialog und Simulation). Der allererste braucht 70 Minuten gespielte Zeit, Ruhe zählt zu 1/144 mit. So ist jeder Urknall spürbar, beliebig oft, und Spammen lohnt nicht.
- Stufenschwellen liegen auf `x` und werden aus der Simulation gesetzt (Zielzeiten des Bauplans).
- AFK bringt ein Drittel der aktiven Rate, ohne Obergrenze. Ohne Käufe wächst man dabei langsamer als aktiv, dadurch entsteht der Abstand zwischen den Spielertypen.
- Welten bringen einen Anteil der eigenen Kraft als Materie/s und veralten dadurch nie.
- Jeder Knoten hat viele Ränge; Käufe liegen so dicht, dass aktiv immer in unter 5 Minuten etwas Sinnvolles kaufbar ist. Ab Run 2 gibt es „Alles kaufen“, später den Automaten.
- Das Feld ist so normiert, dass ein ordentlicher Spieler 1 Einheit/s einsaugt; ein Test mit einem Feld-Bot vergleicht das mit der Formel, die die Simulation benutzt.

## 3. Spielgefühl

- Schwebender Daumen-Stick: Finger irgendwo aufsetzen, Kern folgt weich, Anker wandert mit.
- Einsaugen in vier Teilen: Erfassen (Zittern) → Wirbeln (Spirale, Dehnung in Zugrichtung) → Verschmelzen (Schrumpfen, Blitz, Ring) → Nachhall (Kern federt, Ton der Serie, kurze Vibration).
- Serie: Töne steigen auf einer Pentatonik; klingt weich ab, bricht nie ab.
- Größeres prallt federnd ab, mit Wackeln und weichem Ton.
- Stufenaufstieg: Zeitlupe, Lichtwelle, Kamera zoomt über Größenordnungen heraus, bisherige Riesen werden zu Krümeln, neue Umgebung blendet ein.
- In jeder Stufe sind die Riesen von eben die Krümel von jetzt.

## 4. Stufen

| # | Stufe | Ort | Neu |
|---|---|---|---|
| 1 | Atom | Quantenschaum, türkis | Ziehen und Einsaugen |
| 2 | Molekül | leuchtende Ursuppe, violett | Serie, Skilltree |
| 3 | Staubkorn | goldene Lichtbahnen | Funkelsplitter (fliegen davon, viel wert) |
| 4 | Kiesel | rosige Staubscheibe | Welten, Nebel, Umlaufplätze |
| 5 | Meteorit | Glutregen | Schub durch Doppeltippen |
| 6 | Asteroid | Trümmergürtel, kupfer | Brocken durch Anstupsen zerbrechen |
| 7 | Mond | Silbernacht | Ereignisse, Urknall |
| 8 | Gesteinsplanet | Blaue Weite mit Polarlicht | Bewohner |
| 9 | Riesenplanet | Sturmwolken | eigener Ring fängt mit |
| 10 | Stern | Sonnenwind | Sonneneruption (lädt durch Serie) |
| 11 | Sonnensystem | Planetenbahnen | eigene Planeten sammeln mit |
| 12 | Sternhaufen | Diamantmeer | Farbketten |
| 13 | Nebel | Farbnebelgebirge | Sterngeburten |
| 14 | Galaxie | Spiralstraßen | Strömung der Spiralarme |
| 15 | Galaxienhaufen | kosmisches Netz | Gravitationslinsen verdoppeln |
| 16 | Multigalaxie | Blasen-Universen | Portale mit Regeln |
| 17+ | erzeugt | erzeugte Farbwelt | je 2 Regeln aus einem Vorrat |

Innerhalb jeder Stufe wächst der Kern sichtbar, dazu Ränge I–V.

## 5. Welten

- 22+ Familien × 10+ Welten = 220+ (davon 20+ geheim). Jede Welt = Form + Oberfläche + Aufbauten + Ringe/Monde + Wolken + Palette. Jede Familie hat eigene Oberfläche und eigene Aufbauten; innerhalb der Familie unterscheiden sich Form und Aufbau.
- Seltenheiten: Gewöhnlich, Ungewöhnlich, Selten, Episch, Legendär, Mythisch (+ Geheim). Familien schalten sich über Stufen und Sternbilder frei.
- Größen Tiny–Colossal; Mutationen Shiny, Gold, Diamond, Rainbow, Void + mindestens 5 eigene + geheime.
- Pechschutz pro Seltenheit und Mutation, unsichtbar.
- Weltkeime: solange der Kern kleiner als ein Planet ist, erscheinen Welten als kleine Keime.
- Fund-Animationen gestaffelt nach Seltenheit, überspringbar, verkürzbar.
- Schnellöffnen hält nur bei Seltenem; Verkaufen und Krachen gesammelt mit Filter; Gesperrtes, Mutiertes und ab „Legendär“ geschützt.

## 6. Bäume

- Normal: 48+ Knoten in Zweigen Sog, Serie, Ertrag, Umlauf, Glück, Ruhe (AFK), dazu ein exklusiver Weg pro Run (Jäger/Träumer/Sucher).
- Permanent: 90+ Knoten in Sternbildern, 50+ mit neuer Fähigkeit oder Regeländerung, dazu endlose Knoten. Kosten geometrisch über die ganze Spielzeit verteilt, sodass fast jeden Tag ein neuer kommt. Nächster interessanter Knoten ist hervorgehoben.

## 7. Entdecken

- 10 Ereignisse, warten als Blase am Rand, bis man sie antippt. Kein Countdown.
- Bewohner je Weltart mit 6 Entwicklungsstufen; Fortschritt und Bonus bleiben für immer.
- 25+ Geheimnisse mit Hinweisen im Spiel, 100+ Erfolge mit kleinen Boni.
- Umsetzung Phase 5, Reihenfolge der Teilschritte:
  1. `src/core/data/ereignisse.ts` + `src/core/ereignisse.ts`: 10 Ereignisse. Das nächste reift nach aktiver Zeit (rund 15 bis 25 min) oder in Ruhe, höchstens drei warten als Blase am Rand. Wirkung läuft nur, solange das Feld offen ist, und pausiert in Menüs. Jedes verändert das Feld spürbar (eigene Regel, Farbe, Klang), nicht nur eine Zahl. Kein Zeitbalken.
  2. Bewohner: ab Gesteinsplanet, gebunden an die Weltart im Album. 6 Stufen, Fortschritt auch in Ruhe, Bonus dauerhaft. Nahansicht nutzt die vorhandene Bühne (`src/render/buehne.ts`). Kurze Nachrichten, selten.
  3. Erfolge: mindestens 100 in Reihen, eigener Reiter, je kleiner Dauerbonus. Prüfung etwa einmal je Sekunde, nicht je Bild.
  4. Geheimnisse: mindestens 25 mit fairen Hinweisen, nur in `src/core/data/` und `GEHEIM-NICHT-LESEN.md`. Geheime Mutationen über den Haken `/*GEHEIM*/` in `src/render/welten/kit.ts`.
  5. Weitere Sterne für Ereignisse und Bewohner (`ereignis`, `leben` in `FxKey` sind vorbereitet, wirken aber noch nirgends).
  6. Simulation nutzt alles davon. „Wirklich Neues“ dann zusätzlich ohne die Urknalle ausweisen.
- Genau ein nächstes Ziel oben; ein „Was bringt gerade am meisten?“-Hinweis daneben.

## 8. Technik

- Grafik ohne teures Bloom: Leuchten über Fresnel und additive Sprites; Hintergrund-Shader in kleiner Auflösung in eine Textur; Dinge instanziert; ein Partikelpuffer. Grafikstufen Niedrig/Mittel/Hoch/Akku.
- Speichern: IndexedDB, Version, alle 10 s und beim Verlassen, rollierende Kopien (letzte, stündlich, täglich, vor Import/Update), Prüfsumme; kaputter Stand → Auswahl der Kopien, Original bleibt liegen. Web Locks gegen zwei Fenster. Uhr rückwärts: keine negative Zeit, kein Schaden.
- Service Worker selbst geschrieben: Dateiliste beim Build, Cache je Version, Update beim nächsten Start; fasst IndexedDB nie an.
- GitHub Actions: prüfen, bauen, nach Pages. Relativer Basispfad.

## 9. Phasen und Prüftor

Phasen 1–7 wie im Bauplan Abschnitt 10, Prüftor Abschnitt 11 nach jeder Phase.

## 10. Ergänzungen aus der Planprüfung

**Tempo**
- Urknall gibt zweierlei: Urkraft zum Ausgeben und zusätzlich einen dauerhaften Faktor auf alles („Tempo ×2,1“), der aus der je verdienten Urkraft folgt und durch Ausgeben nicht sinkt.
- 5-Minuten-Regel: harte Prüfung in der Simulation. Im Run gesichert durch viele versetzte Knoten mit Rängen, bei langen Runs durch die Urknall-Empfehlung.
- Simulation: `src/sim` nutzt ausschließlich Aktionen aus `src/core` (Käufe, Welten, Urknall, Sterne, Ereignisse). Drei Spielertypen, 90+ Tage. Prüft: erster Urknall 60–90 min, Sonnensystem 10–16 / 4–5 Tage, längste Pause ohne Kauf (5 min aktiv), täglich Neues. Die Takte 1–3 min und 15–30 min kommen mit den Ereignissen und Erfolgen in Phase 5 als Prüfung dazu. Ausgabe als Tabelle in `FORTSCHRITT.md`.
- Taktquellen: klein = Einsaugen, Serie, Splitter; mittel = Skill, Nebel, Welt, Erfolg; groß = Stufe oder Rang, Ereignis, Stern, seltener Fund; täglich = Sternknoten, Familie, Bewohnerstufe, Stufe, Geheimnis.
- Offenes Spiel ohne Finger und geschlossenes Spiel haben dieselbe Rate (ein Drittel). Der Kern treibt dabei sichtbar von selbst und saugt Kleines ein.
- AFK-Stufenaufstiege werden nach der Rückkehr-Zusammenfassung als Zoom nacherlebt.
- Nie erlebte Stufen überspringt AFK nicht: Die Masse bleibt kurz vor der Schwelle, der Rest staut sich (`stau`) und fließt beim Spielen ein. Der Balken einer neuen Stufe füllt sich nur so weit, wie sie gespielt wurde (je nach Stufe mindestens etwa 3 bis 6 Minuten), verloren geht nichts. Beim Urknall zählt Angestautes mit.

- Mond (Gezeiten) und Gesteinsplanet (Lufthülle) haben eigene Feldregeln. Ereignisse und Bewohner kommen dort in Phase 5 dazu und werden erst dann angekündigt.

**Urknall**
- Behalten: Sterne, Urkraft, Album, Erfolge, Geheimnisse, Bewohner, Nebel, erreichte Stufen, gewählte Welten (3 Plätze, später mehr). Neu: Masse, Materie, Skilltree, übrige Welten. Vorschau zeigt Bekommen/Bleibt/Weg. Automatik nur nach eigenem Einschalten. Test sichert die Liste.
- Größte Animation im Spiel. Startstufe überspringen kommt als Sternbild-Fähigkeit.

**Welten**
- Quellen: Nebel fallen beim Einsaugen und aus Ereignissen; seltene Welten schweben vorbei. Öffnen zeigt Größe → Welt → Mutation. Wahrscheinlichkeiten im Info-Blatt, Geheimes nur als „???“.
- „Beste einsetzen“, Sperren, mehr Plätze über Stufen und Skills, höchstens etwa 8 sichtbar, alle zählen. Krachenlassen gibt der Zielwelt Ränge.
- Album mit Größen- und Mutationsmarken, Schatten, Hinweisen, Dauerbonus je Eintrag.
- Jede Mutation: eigenes Material, eigene Partikel, eigener Klang. Doppelmutation über Sternbild.
- Void-Fund: Dunkel, Stille, Zeitlupe, Ausbruch. Häufiges unter 1 s.

**Oberfläche**
- Freischaltung: Stufe 1 nur Kern, Materie, Ziel. Skilltree ab Stufe 2, Welten ab 4, Ereignisse und Urknall ab 7, Bewohner ab 8; Album, Erfolge, Geheimnisse beim ersten Eintrag.
- Rückkehr-Bildschirm. Einstellungen: Ton, Musik, Vibration, Wackeln, Blitze, kurze Animationen, Grafikstufe, Spielstand (Export/Import als Datei und Text).
- Spielstand: Uhrsprung rückwärts setzt den Zeitstempel auf jetzt (kein Gewinn, keine Sperre). Migrationstest je Version. `navigator.storage.persist()`.
- Leistung: höchstens etwa 60 Zeichenaufrufe und 4 ms Logik je Bild.

**Stufen: Kern und Dinge**
Atom (Kern mit Elektronenbahnen; Quarks, Elektronen, Wasserstoff) · Molekül (verbundene Kugeln; Atome, Ionen, Ringe) · Staubkorn (Kristallflocke; Moleküle, Ruß, Eisnadeln) · Kiesel (gebänderter Stein; Staub, Perlen, Scherben) · Meteorit (Glutrisse, Schweif; Kiesel, Metall, Funken) · Asteroid (Krater, Kristalle; Meteoriten, Eisbrocken, Erz) · Mond (Krater, Trümmerring; Asteroiden, Kometen) · Gesteinsplanet (Meere, Wolken; Monde, Zwergplaneten) · Riesenplanet (Bänder, Ring; Planeten, Eiswelten) · Stern (Plasma, Korona; Riesen, braune Zwerge) · Sonnensystem (Stern mit Planeten; Sterne) · Sternhaufen (viele Sterne; Systeme) · Nebel (Wolke mit Sternen; Haufen) · Galaxie (Spirale; Nebel) · Galaxienhaufen (Galaxien und Fäden; Galaxien) · Multigalaxie (Blase voller Galaxien; Haufen). Ab 17: Kern aus zwei zufälligen Bausteinen, Farbwelt und Name aus der Stufennummer erzeugt, 2 Regeln aus dem Vorrat.

## 11. Verbesserungsrunden nach Leons Handytest (27.12.2026)
Rückmeldung: sehr entspannt, aber wenig Dopamin, hakt ab und zu stark, Klimpergeräusche nerven, Modelle und Animation nicht realistisch genug.

1. **Hakeln:** Verdacht ist die Trefferbremse (`stop` in `src/app.ts`), die bei Dauerserie ständig greift. Nur noch bei seltenen großen Momenten. `measure` soll auch einzelne lange Bilder werten und die Grafikstufe schneller senken. Das Video (30 Bilder/s) zeigt im Feld sonst keinen klaren Aussetzer, die Ursache ist also am Gerät zu bestätigen.
2. **Klang:** Kleine Teile als weiches, tiefes Plopp, viele zugleich verschmelzen zu Rauschen. Glocken nur bei Besonderem. Musik als ruhige Flächen ohne gezupfte Töne.
3. **Rausch:** Volle Serie lädt ihn auf, dann etwa 8 s lang alles einsaugen, auch Riesen, am Ende Explosion mit Belohnung. Dazu seltene Überraschungen wie ein goldener Brocken zum Jagen. Serie und Fortschritt sollen auch am Anschlag (×2,50) spürbar weitergehen. Danach Balance neu prüfen.
4. **Realismus pur:** Bisher ist jede Oberfläche reine Rechnung im Shader, es gibt keine Bildtexturen. Künftig fotografische Materialien aus `BILDER-PROMPT.md`, auf die Formen projiziert ohne Naht, Relief und Rauheit daraus abgeleitet, unregelmäßige Bruchformen, ein hartes Hauptlicht mit echten Schattenseiten, gedämpfte Farben, weniger Leuchten. Bewegung mit Gewicht: Trudeln, Zerbrechen, Splitter und Staub statt Gummi. Zuerst nur eine Stufe (Meteorit), Leon zeigen, dann übertragen. Grenzen: Ladegröße und Bildrate am Handy. Vorlage liegt in `vorlagen/materialien.jpg` (4×4, je rund 400 Pixel): Muster daraus auf viele verschiedene, erzeugte Formen legen, nie die Fotos selbst als flache Bilder. Jedes Stück bekommt eigenen Ausschnitt, Drehung, Farbton, Größe und Mischung zweier Materialien. Eingebackene Schatten vorher herausrechnen.

### Ablauf: drei Runden, je eine Sitzung (alle fertig)
Dauerauftrag von Leon, ohne Rückfragen und Bestätigungen. Immer nur eine Sitzung am Branch.

- **Runde A, der Meteorit:** Punkte 1, 2 und 4 nur für die Stufe Meteorit (Kern, alle Brocken, Licht, Hintergrund, Einschlag). Bremse und Klang gelten gleich für alle Stufen. Vorher/Nachher ansehen, ein frischer Unteragent nennt die drei schwächsten Stellen, diese verbessern. Look in `STIL.md` festhalten.
- **Runde B, der Rausch:** Punkt 3 samt Überraschungen, eigenem Klang und Bild. Der Spielbot in der Simulation muss ihn wie ein Mensch nutzen, alle Ziele der 90 Tage müssen weiter halten.
- **Runde C, alles andere:** Der Look aus Runde A auf alle übrigen Stufen. Welten bleiben als Figuren erkennbar und bekommen echtere Materialien und Licht. Unteragenten dürfen parallel arbeiten, jeder nur in eigenen Dateien. Danach Gesamtprüfung und `MORGEN-LESEN.md` (höchstens eine Bildschirmseite), dann ist der Auftrag zu Ende. Die Phasen 5 bis 7 beginnen nicht von allein.

Fertig ist eine Runde, wenn `npm run check` und der Bot grün sind, bei Änderungen am Tempo auch `npm run sim`, ein frischer Unteragent geprüft hat (höchstens 2 Prüfrunden) und alles gepusht ist. Alte Spielstände müssen weiter laden. Neue Bilddaten klein halten (Ziel unter 1,5 MB zusätzlich, offline verfügbar), auf „Niedrig“ muss es flüssig bleiben.
