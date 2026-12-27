# STIL.md: So sieht Urkern aus

**Maßstab: fotografischer Realismus auf allen Stufen**, seit Runde C auch bei den Welten. Vergleich: `screenshots/alle-stufen-runde-c-vorher.jpg` und `-nachher.jpg`.

## Grundsätze
1. **Der Kern ist der Star.** 25 bis 30 % der Bildbreite (Radius 1,25 bis 1,5 in Weltmaß, `coreRadius`), das hellste und detailreichste Ding im Bild. Ohne eigene Oberfläche, Relief und eine zweite Ebene (Wolken, Kristalle, Monde, Bahnen, Schein) ist ein Kern nicht fertig.
2. **Drei Tiefen.** Vorne höchstens zwei große, unscharfe, dunkle Silhouetten mit Lichtkante, nur seitlich und unten (`Near`). In der Mitte das Spielfeld. Hinten kleine, blasse Dinge im Dunst (`Far`) und der Himmel.
3. **Klare Größen.** Krümel 0,1 bis 0,17, Kleines bis 0,36, Mittleres bis 0,62, Großes bis 1,12, Riesen 1,9 bis 3,1 (`KLASS_R`).
4. **Keine Murmeln.** Jede Größe einer Stufe hat zwei Sorten mit deutlich anderer Silhouette (`auch`). Pro Stufe mindestens zwei Hingucker, die man am Umriss erkennt (Schwebeinsel, aufgebrochener Mond, Doppelhelix, Kieselturm, Schwarzes Loch).
5. **Farbe statt Weiß.** Reines Weiß nur für Glanzpunkte und einen Wimpernschlag beim Einschlag. Schatten sind farbig, nie grau. Etwa 70 % Stufenfarbe, 20 % Gegenfarbe, 10 % Akzent.
6. **Der Himmel ist Bühne.** Dunkel, ruhig, hinter dem Kern am dunkelsten (`HELL` in `backdrop.ts`). Nie heller als der Kern.

## Echt (gilt überall)
1. **Material kommt aus Bildern, Form aus Rechnung.** Die Kacheln stammen aus `vorlagen/materialien.jpg` und werden ohne Naht von drei Seiten auf erzeugte Formen gelegt. Nie ein Foto als flaches Bild zeigen.
2. **Kein Stück wie das andere.** 12 Formarten zu je 4 Ausprägungen; je Stück ergeben sich Form, zwei gemischte Stoffe, Farbton, Glut und Ausschnitt aus seiner Zufallszahl. Eine Sorte bleibt trotzdem erkennbar.
3. **Ein hartes Licht.** Sonne links oben, tiefe, fast schwarze Schattenseiten, kaum Grundlicht. Der glühende Kern hellt nur Nahes warm auf.
4. **Gedämpfte Farben.** Grau, Braun, Rost. Kräftig sind nur Glut, Gold, Sterne und Gas, und davon wenig. Glut sitzt in Spalten und Kehlen (`vH`), nie gleichmäßig verteilt. Frische Bruchseiten sind heller und rau. Essbares hat einen feinen warmen Rand, keinen bunten Schein.
5. **Bewegung mit Gewicht.** Stein dehnt sich nie und schrumpft nicht. Er trudelt, wird in Kernnähe heiß und taucht ein. Der Kern bekommt einen Stoß in Trefferrichtung und dreht träge weiter, kein Quetschen, kein Atmen.
6. **Einschlag statt Zauber.** Glutfleck, der zur dunklen Narbe abkühlt, ein bis zwei große Trümmer und viele kleine (schneller Start, starkes Abbremsen, Glut nur etwa 0,3 s), ein dichter Staubfächer im Sonnenlicht, wenige Funken. Keine Ringe, Sterne oder Blitze. Lichtspuren nur bei Seltenem.
7. **Staub wird deckend gemischt**, nie aufaddiert (`staub.ts`).

8. **Jede Stufe bricht anders.** Stein splittert und staubt, Sterne spucken Plasma, Gas verweht (`wucht` je Stufe in `stages.ts`: Staub, Glut, Hell; `bruch()` je Ding).

Technik: `fels.ts` (Formen `ART`, `SORTEN`, Shader, `FelsMesh` = eine Zeichnung für alle Stücke, `felsKern`). Die Formen liegen in Datentexturen, jedes Stück holt sich seine, deshalb kosten 48 Formen nur zwei Zeichenaufrufe. Eine neue Sorte braucht einen Namen in `Fels` (`stages.ts`), einen Eintrag in `SORTEN` und `f(...)` in der Stufe. Neue Kacheln: `tools/material/bauen.py` ergänzen und `python3 tools/material/bauen.py .shots/kacheln.png` starten, das schreibt `src/render/tex/gestein.webp` (763 KB, 11 Stoffe). `felsSchritte()` baut die Formen in Häppchen.

## Einsaugen
Dehnung in Zugrichtung → Gezeiten-Verformung zum Kern hin (`iQ`) → Lichtspur in der Farbe des Dings, auf der Spirale → Treffer.
Der Treffer ist gestaffelt: Kleines gibt Funken, Mittleres einen gezackten Blitz und Bruchstücke, Großes dazu eine Welle, Wackeln und höchstens alle 8 Sekunden eine kurze Bremse (nur bei Großem oder Besonderem). Immer: Delle und Krater, der in 1 bis 2 Sekunden abkühlt. Der Kern bleibt dabei erkennbar.

## Bausteine
- **Zeichner** (`zeichner.ts`): malt alles, was fliegt, in höchstens fünf Zeichenaufrufen. Jedes Ding hat in `stages.ts` genau einen `Stoff`: `fels`, `schild` oder `mol`, dazu wahlweise Farben `a`, `b`.
- **Gestein** (`fels.ts`): siehe „Echt“.
- **Schilde** (`schild.ts`): eine Fläche je Ding, der Shader rechnet den Körper. Kugeln (Monde, Planeten, Sterne) in `himmel.ts`, Gas und Licht (Nebel, Galaxien, Löcher, Teilchen) in `tief.ts`. Neue Sorte: Name in `Schild`, Eintrag in `SCHILDE`, mindestens zwei Spielarten.
- **Moleküle** (`molekuel.ts`): echte Baupläne aus Kugeln, Farben der Atome gedämpft.
- **Struktur** (`rauschbild.ts`): ein nahtloses Rauschbild, beim Start von der Grafikkarte gemalt, kein Download. Alle Shader holen Struktur daraus statt sie zu rechnen.
- **Kerne** (`core.ts`): dieselben Bausteine mit Einschlägen. Gesteinskerne werden in Häppchen vorbereitet (`kernSchritte`).
- Gas ist deckend gemischt, nie nur aufaddiert, sonst wird die Mitte ein weißer Fleck.

## Licht
Hartes Hauptlicht von links oben vorne `(-.62,.62,.42)`, überall gleich. Der Kern beleuchtet alles in seiner Nähe. Bloom auf Mittel und Hoch, auf Niedrig und im Akku-Modus aus: Dort tragen Schein-Flecken das Leuchten, jedes Bild muss auch ohne Bloom funktionieren.

## Grenzen
Höchstens etwa 50 Zeichenaufrufe und 150.000 Dreiecke je Bild. Muster-Kanten über `fwidth` oder `smoothstep` weich ziehen. Neue Stoffe werden beim Start übersetzt (`aufwaermen`), die nächste Stufe in Häppchen vorbereitet (`prepare`), nie mitten im Spiel. Der Aufstieg wartet, bis sie bereit ist.

`node tools/messen.mjs` misst Aussetzer, Programme, Zeichenaufrufe und Dreiecke; `node tools/kosten.mjs` und `node tools/gpu.mjs` vergleichen grob die Zeichenkosten (nur Software-Grafik, kein Ersatz fürs Handy).

## Prüfen
`node tools/shots.mjs stufen <von> <bis>` und `node tools/shots.mjs sog <stufe>` (3-fache Auflösung, nach `.shots/`), alle Sorten nebeneinander mit `node tools/shots.mjs fels <stufe>`, Übergang mit `node tools/shots.mjs zoom <stufe>`. Fragen: Sieht man zuerst den Kern? Erkennt man jede Sorte am Umriss? Ist irgendwo eine weiße Fläche? Gibt es vorne, Mitte, hinten?

## Welten
Jede Familie hat zwei Dateien: `src/core/data/welten/<familie>.ts` (Schlüssel, Name, Text, Seltenheit) und `src/render/welten/<familie>.ts` (Boden und Aufbau). Baukasten: `src/render/welten/kit.ts`. Vorbilder: `eis`, `wald`, `lava`, `uhrwerk`, `suess`.

### Was eine gute Welt ausmacht
1. **Eine Idee, ein Blick.** Jede Welt hat ein Hauptmotiv, das man in einem Satz sagen kann („ein Donut mit Kirsche“, „ein Baum, der die Welt zusammenhält“) und das am schwarzen Umriss bei 24 Bildpunkten noch zu erkennen ist. Ein einziges großes Motiv (0,5 bis 1 Körperradius hoch) schlägt fünfzig kleine.
2. **Nie nur umgefärbt.** Zwei Welten einer Familie unterscheiden sich in mindestens drei Punkten: Körperform, Hauptmotiv, Farbwelt, Bodenmuster (über `v`), Ring, Monde, Bewegung. Höchstens die Hälfte einer Familie sind Kugeln mit Aufbauten. Der Rest: flache Scheiben, Würfel, Ringe, Schalen, Spiralen, Türme, aufgeschnittene Körper, schwebende Bruchstücke, Doppelkörper, Tiere und Gegenstände als Welt.
3. **Echte Stoffe, klare Figur.** Die Form darf verspielt sein, das Material nicht: Stein, Metall, Eis, Laub mit echtem Licht (macht `kit.ts`). Zwei Hauptfarben und ein Akzent. Es leuchtet nur, was wirklich eine Lichtquelle ist.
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

## Rausch
- Sogscheibe: Material stürzt in Spiralen nach innen, innen heißer. Bei Stein deckender Staub mit glühendem Innenrand, bei Sternen und Gas strömendes Plasma in den Farben aus `wucht`.
- Der Kern bleibt erkennbar: Kruste dunkel, Spalten heller. Nie zu einem gelben oder weißen Fleck aufhellen.
- Explosion: ausgefranste Wolke, die von Weißglut über Orange zu dunklem Staub abkühlt, dazu Trümmer und Funken. Ohne Ringe. Sie folgt dem Kern.
- Kein graues oder weißes Vollbild als Blitz. Im Rausch Zahlen nur bei Riesen, die Summe steht oben.
