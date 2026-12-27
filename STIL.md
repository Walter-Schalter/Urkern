# STIL.md: So sieht Urkern aus

Vorlage ist der Gesteinsplanet (`screenshots/gesteinsplanet-nachher.png`). Alles Neue wird damit verglichen.

## Grundsätze
1. **Der Kern ist der Star.** 25 bis 30 % der Bildbreite (Radius 1,25 bis 1,5 in Weltmaß, `coreRadius`), das hellste und detailreichste Ding im Bild. Ohne eigene Oberfläche, Relief und eine zweite Ebene (Wolken, Kristalle, Monde, Bahnen, Schein) ist ein Kern nicht fertig.
2. **Drei Tiefen.** Vorne höchstens zwei große, unscharfe, dunkle Silhouetten mit Lichtkante, nur seitlich und unten (`Near`). In der Mitte das Spielfeld. Hinten kleine, blasse Dinge im Dunst (`Far`) und der Himmel.
3. **Klare Größen.** Krümel 0,1 bis 0,17, Kleines bis 0,36, Mittleres bis 0,62, Großes bis 1,12, Riesen 1,9 bis 3,1 (`KLASS_R`).
4. **Keine Murmeln.** Jede Größe einer Stufe hat zwei Sorten mit deutlich anderer Silhouette (`auch`). Pro Stufe mindestens zwei Hingucker, die man am Umriss erkennt (Schwebeinsel, aufgebrochener Mond, Doppelhelix, Kieselturm, Schwarzes Loch).
5. **Farbe statt Weiß.** Reines Weiß nur für Glanzpunkte und einen Wimpernschlag beim Einschlag. Schatten sind farbig, nie grau. Etwa 70 % Stufenfarbe, 20 % Gegenfarbe, 10 % Akzent.
6. **Der Himmel ist Bühne.** Dunkel, ruhig, hinter dem Kern am dunkelsten (`HELL` in `backdrop.ts`). Nie heller als der Kern.

## Einsaugen
Dehnung in Zugrichtung → Gezeiten-Verformung zum Kern hin (`iQ`) → Lichtspur in der Farbe des Dings, auf der Spirale → Treffer.
Der Treffer ist gestaffelt: Kleines gibt Funken, Mittleres einen gezackten Blitz und Bruchstücke, Großes dazu eine Welle, eine kurze Zeitlupe und Wackeln. Immer: Delle und Krater, der in 1 bis 2 Sekunden abkühlt. Der Kern bleibt dabei erkennbar.

## Bausteine
- **Stoffe** (`mat.ts`): `t` mischt Farbe B nach A, oder `base` direkt. `h` = Höhe fürs Relief, `gl` = Glanz, `me` = Metall, `glow` = leuchtet selbst. Stein und Mond matt, Eis und Wasser glänzend mit Tiefe, Metall mit großen glatten Flächen, Sterne `glow=1` und trotzdem unter Weiß bleiben.
- **Formen** (`geo.ts`): Radius etwa 1. `klein` = sparsame Fassung für Krümel, Kleines und Ferne. Umriss vor Feinheit.
- **Kerne** (`core.ts`): feste Körper über `bodyMaterial` mit `ho` (Relief) und `f` (Farbe). Nebel, Galaxien und Netze über `flaeche`: deckend gemischt, nie nur aufaddiert, sonst wird die Mitte ein weißer Fleck.
- Punkte immer mit echtem Zufall verteilen (`z()` aus `points`), Goldschnitt-Reihen ergeben sichtbare Kringel.

## Licht
Hauptlicht von links oben vorne `(-.45,.65,.62)`. Der Kern beleuchtet alles in seiner Nähe. Bloom auf Mittel und Hoch, auf Niedrig und im Akku-Modus aus: Dort tragen Schein-Flecken das Leuchten, jedes Bild muss auch ohne Bloom funktionieren.

## Grenzen
Höchstens etwa 50 Zeichenaufrufe und 150.000 Dreiecke je Bild. Muster-Kanten über `fwidth` oder `smoothstep` weich ziehen. Neue Stoffe werden beim Start übersetzt, nie mitten im Spiel.

## Prüfen
`node tools/shots.mjs stufen <von> <bis>` und `node tools/shots.mjs sog <stufe>` (3-fache Auflösung, nach `.shots/`). Fragen: Sieht man zuerst den Kern? Erkennt man jede Sorte am Umriss? Ist irgendwo eine weiße Fläche? Gibt es vorne, Mitte, hinten?

## Welten
Jede Familie hat zwei Dateien: `src/core/data/welten/<familie>.ts` (Schlüssel, Name, Text, Seltenheit) und `src/render/welten/<familie>.ts` (Boden und Aufbau). Baukasten: `src/render/welten/kit.ts`. Vorbilder: `eis`, `wald`, `lava`, `uhrwerk`, `suess`.

### Was eine gute Welt ausmacht
1. **Eine Idee, ein Blick.** Jede Welt hat ein Hauptmotiv, das man in einem Satz sagen kann („ein Donut mit Kirsche“, „ein Baum, der die Welt zusammenhält“) und das am schwarzen Umriss bei 24 Bildpunkten noch zu erkennen ist. Ein einziges großes Motiv (0,5 bis 1 Körperradius hoch) schlägt fünfzig kleine.
2. **Nie nur umgefärbt.** Zwei Welten einer Familie unterscheiden sich in mindestens drei Punkten: Körperform, Hauptmotiv, Farbwelt, Bodenmuster (über `v`), Ring, Monde, Bewegung. Höchstens die Hälfte einer Familie sind Kugeln mit Aufbauten. Der Rest: flache Scheiben, Würfel, Ringe, Schalen, Spiralen, Türme, aufgeschnittene Körper, schwebende Bruchstücke, Doppelkörper, Tiere und Gegenstände als Welt.
3. **Anime-Stil.** Satte, klare Farben, farbige Schatten, zwei Hauptfarben und ein Akzent in Gegenfarbe. Kein Grau in Grau, kein Matsch. Mindestens eine Stelle leuchtet.
4. **Dreierlei Größe.** Ein großes Motiv, einige mittlere Aufbauten, feine Details im Boden.
5. **Leben.** Etwas bewegt sich langsam: Trabant, Zahnrad, Wiegen, Pulsieren, Funken. Nie hektisch.
6. **Seltener heißt spektakulärer.** Gewöhnlich: klar und niedlich. Episch und Legendär: ungewöhnliche Form, Licht, Bewegung. Mythisch und Geheim: Da bleibt einem der Mund offen.

### Technik
- `boden` ist GLSL und gilt für alle Welten der Familie. Über `v` (Zahl je Welt) andere Muster wählen, damit Böden nicht gleich aussehen: `if(v<2.5){…} else …`. Farben kommen aus `uA` bis `uD`. Sparsam mit `vor` und `f3` (höchstens etwa drei Aufrufe).
- Kanten mit `smoothstep` oder `fwidth` weich ziehen. Keine vertauschten Grenzen in `smoothstep`: statt `smoothstep(.2,.0,x)` lieber `1.-smoothstep(.0,.2,x)`. Kein `pow` mit negativer Basis.
- Feinheit immer über `b.n(x, min)`: In der Umlaufbahn wird dieselbe Welt mit etwa einem Drittel gebaut. Punkte für `F.rohr` sind echte `v3(…)`.
- Alles bleibt innerhalb von etwa 1,9 Radien, der Körper hat Radius etwa 0,8 bis 1. Ringförmige oder flache Welten mit `b.kipp` zum Betrachter neigen.
- Grenzen je Welt: nah höchstens 30.000 Dreiecke und 5 Zeichenaufrufe, klein (`--klein`) höchstens 8.000 Dreiecke.
- Mutationen macht der Shader von selbst. Sie brauchen Helligkeitsunterschiede in `base`; eine einfarbige Fläche wird auch mit Mutation langweilig.

### Ansehen
`node tools/galerie.mjs <familie|familie.welt>… [--aus=…] [--px=420] [--spalten=n]`, dazu `--klein` (Umlaufbahn), `--schatten` (Umrisse), `--mut` (alle Mutationen), `--sichten` (von allen Seiten). Fragen: Weiß ich beim Umriss, was es ist? Sehe ich auf einen Blick, dass es nicht die Nachbarwelt ist? Würde ich mich freuen, wenn sie aus einem Nebel kommt?
