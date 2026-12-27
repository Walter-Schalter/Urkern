import type { FxKey } from './skills';

/** Permanenter Sternenhimmel, gekauft mit Urkraft. Bleibt für immer. */
export interface Stern {
  id: string; name: string; text: string; bild: number; x: number; y: number; req: string[];
  fx: Partial<Record<FxKey, number>>;
  /** ändert Regeln oder gibt eine Fähigkeit, statt nur Zahlen zu erhöhen */
  regel: boolean;
  /** log10 Startpreis und Anstieg je Rang */
  lg: number; g: number;
  /** 0 = endlos */
  max: number;
}
export const BILDER = [
  { name: 'Ursprung', col: '#ffe27a', text: 'Neue Anfänge werden leichter.' }, { name: 'Uhrmacher', col: '#ffb35c', text: 'Das Spiel nimmt dir Arbeit ab.' }, { name: 'Zwillinge', col: '#6ff0ff', text: 'Dein Kern lernt Neues.' },
  { name: 'Tänzer', col: '#ff8a9a', text: 'Die Serie wird lebendig.' }, { name: 'Karawane', col: '#8affb0', text: 'Deine Welten halten zusammen.' }, { name: 'Kleeblatt', col: '#ff9ae0', text: 'Das Glück bekommt neue Regeln.' },
  { name: 'Schläfer', col: '#a8b8ff', text: 'Auch in Ruhe geschieht viel.' }, { name: 'Phönix', col: '#ff9a5a', text: 'Jeder Urknall wird größer.' }, { name: 'Ewigkeit', col: '#e8ecff', text: 'Diese Sterne enden nie.' },
] as const;

/** id, Name, Text, x, y (im Sternbild), Vorgänger, Wirkung, Preis lg, Anstieg, Ränge, Regel? */
type Z = [string, string, string, number, number, string, Partial<Record<FxKey, number>>, number, number, number, 1?];
const N = {};
const B: Z[][] = [
  [ // Ursprung
    ['a0', 'Urlicht', 'Ein Licht, das jeden Anfang heller macht.', 0, 0, '', { kraft: 1.25 }, 0.3, 0.45, 5],
    ['a1', 'Erinnerung', 'Jeder Run beginnt mit dem Urfunken.', -1, 1, 'a0', N, 0.6, 0, 1, 1],
    ['a2', 'Mitgift', 'Du startest mit Materie für die ersten Knoten.', 1, 1, 'a0', N, 0.9, 1.1, 4, 1],
    ['a3', 'Kinderschuhe', 'Runs beginnen als Staubkorn.', -1.4, 2, 'a1', N, 1.3, 0, 1, 1],
    ['a4', 'Steiler Weg', 'Runs beginnen als Meteorit.', -1.8, 3, 'a3', N, 3.2, 0, 1, 1],
    ['a5', 'Mondgeburt', 'Runs beginnen als Mond.', -1.2, 4, 'a4', N, 6.5, 0, 1, 1],
    ['a6', 'Riesenwuchs', 'Runs beginnen als Riesenplanet.', -0.4, 5, 'a5', N, 12, 0, 1, 1],
    ['a7', 'Sternenkind', 'Runs beginnen als Stern.', 0.5, 6, 'a6', N, 20, 0, 1, 1],
    ['a8', 'Zeitraffer', 'In den ersten 5 Minuten jedes Runs wächst du doppelt so schnell.', 1.5, 2, 'a2', N, 1.7, 0, 1, 1],
    ['a9', 'Gedächtnis', 'Jeder Knoten, den du schon einmal hattest, beginnt mit Rang 1.', 1.8, 3, 'a8', N, 4.2, 0, 1, 1],
    ['a10', 'Tiefes Gedächtnis', 'Diese Knoten beginnen mit Rang 5.', 1.2, 4, 'a9', N, 9.5, 0, 1, 1],
    ['a11', 'Morgenröte', 'Alles, was am Anfang steht, wird stärker.', 0, 3, 'a3 a8', { kraft: 1.12, materie: 1.12 }, 2.6, 0.7, 8],
  ],
  [ // Uhrmacher
    ['b0', 'Unruh', 'Das Uhrwerk beginnt zu ticken.', 0, 0, 'a0', { materie: 1.2 }, 0.8, 0.5, 6],
    ['b1', 'Kluge Hände', 'Der Skilltree kauft sich auf Wunsch von allein.', -1, 1, 'b0', N, 1.1, 0, 1, 1],
    ['b2', 'Nebelöffner', 'Nebel öffnen sich auf Wunsch von allein. Bei Seltenem wird angehalten.', 1, 1, 'b0', N, 1.9, 0, 1, 1],
    ['b3', 'Ordnungssinn', 'Die besten Welten setzen sich auf Wunsch von allein ein.', 1.6, 2, 'b2', N, 2.3, 0, 1, 1],
    ['b4', 'Händler', 'Überzählige einfache Welten verkaufen sich auf Wunsch von allein.', 1.9, 3.1, 'b3', N, 3.4, 0, 1, 1],
    ['b5', 'Wegweiser', 'Dein Weg wird auf Wunsch in jedem Run wieder von allein gewählt.', -1.7, 2, 'b1', N, 2.8, 0, 1, 1],
    ['b6', 'Zündschnur', 'Der Urknall kann auf Wunsch von allein kommen, ab dem Faktor, den du wählst.', -1.4, 3.2, 'b5', N, 5.2, 0, 1, 1],
    ['b7', 'Schmelzer', 'Überzählige Welten krachen auf Wunsch in deinen stärksten Liebling, statt verkauft zu werden.', 1.2, 4.2, 'b4', N, 7.2, 0, 1, 1],
    ['b8', 'Feinmechanik', 'Jedes Rad greift ins nächste.', 0, 2.4, 'b1 b2', { kraft: 1.1 }, 3, 0.62, 10],
  ],
  [ // Zwillinge
    ['c0', 'Anziehung', 'Dein Kern erinnert sich an jede Kraft.', 0, 0, 'a0', { reach: 0.05, speed: 0.03 }, 0.5, 0.55, 5],
    ['c1', 'Zwilling', 'Ein zweiter kleiner Kern begleitet dich und saugt mit ein.', 0, 1.1, 'c0', N, 1.0, 0, 1, 1],
    ['c2', 'Früher Schub', 'Der Schub steht schon als Atom bereit.', -1.3, 1.4, 'c0', N, 1.4, 0, 1, 1],
    ['c3', 'Schubwelle', 'Am Ende jedes Schubs läuft eine Schwerkraftwelle los und reißt alles mit.', -1.9, 2.5, 'c2', N, 2.4, 0, 1, 1],
    ['c4', 'Doppelschub', 'Zwei Schübe direkt hintereinander.', -1.5, 3.6, 'c3', N, 4.6, 0, 1, 1],
    ['c5', 'Weites Maul', 'Dein Kern schluckt deutlich Größeres.', 1.3, 1.4, 'c0', N, 2.0, 0, 1, 1],
    ['c6', 'Prallfeder', 'Abprallen an Größerem gibt jetzt Materie.', 1.9, 2.5, 'c5', N, 3.0, 0, 1, 1],
    ['c7', 'Drilling', 'Ein dritter Kern kreist mit.', 0, 2.3, 'c1', N, 4.0, 0, 1, 1],
    ['c8', 'Ringträger', 'Der eigene Ring kreist auf jeder Stufe.', 0.8, 3.4, 'c7', N, 6.0, 0, 1, 1],
    ['c9', 'Perlenfluss', 'Perlenschnüre kommen auf jeder Stufe und doppelt so oft.', 1.5, 3.6, 'c6', N, 5.0, 0, 1, 1],
    ['c10', 'Farbgedächtnis', 'Vier Gleichfarbige hintereinander reißen auf jeder Stufe alle dieser Farbe mit.', -0.6, 3.6, 'c7', N, 8.0, 0, 1, 1],
    ['c11', 'Innere Glut', 'Die Eruption lädt auf jeder Stufe.', 0.1, 4.7, 'c8 c10', N, 10.5, 0, 1, 1],
  ],
  [ // Tänzer
    ['d0', 'Takt', 'Der Rhythmus bleibt dir im Blut.', 0, 0, 'c0', { serie: 0.08, halten: 0.08 }, 1.0, 0.55, 6],
    ['d1', 'Nachklang', 'Deine Serie fällt nie mehr unter ein Drittel ihres Höchststands im Run.', -1.1, 1, 'd0', N, 1.8, 0, 1, 1],
    ['d2', 'Auftakt', 'Beim Start und nach jeder Rückkehr ist die Serie schon halb geladen.', 1.1, 1, 'd0', N, 2.2, 0, 1, 1],
    ['d3', 'Funkenregen', 'Alle 40 Dinge einer Serie erscheint ein Splitter.', -1.6, 2.1, 'd1', N, 3.6, 0, 1, 1],
    ['d4', 'Mitreißend', 'Je länger die Serie, desto schneller dein Kern.', 1.7, 2.1, 'd2', N, 4.4, 0, 1, 1],
    ['d5', 'Crescendo', 'Die Serie kann über ihr altes Ende hinaus wachsen.', -1, 3.2, 'd3', N, 5.6, 0, 1, 1],
    ['d6', 'Sphärenmusik', 'Eine laufende Serie hebt auch den Ertrag deiner Welten.', 1, 3.2, 'd4', N, 7.6, 0, 1, 1],
    ['d7', 'Zugabe', 'Jedes 250. Ding, das du einsaugst, bringt einen Nebel.', 0, 4.2, 'd5 d6', N, 9.0, 0, 1, 1],
    ['d8', 'Rhythmus', 'Alles schwingt im selben Takt.', 0, 2, 'd1 d2', { aktiv: 0.02, kraft: 1.06 }, 3.2, 0.6, 10],
  ],
  [ // Karawane
    ['e0', 'Lagerfeuer', 'Deine Welten rücken zusammen.', 0, 0, 'b0', { welt: 1.12 }, 1.2, 0.5, 6],
    ['e1', 'Treue Begleiter', 'Ein Platz mehr für Welten, die beim Urknall bleiben.', -1.1, 1, 'e0', N, 1.6, 1.5, 6, 1],
    ['e2', 'Doppelnatur', 'Welten können zwei Mutationen tragen.', 1.1, 1, 'e0', N, 2.7, 1.8, 3, 1],
    ['e3', 'Verwandtschaft', 'Welten derselben Familie stärken sich im Umlauf gegenseitig.', -1.8, 2.1, 'e1', N, 3.8, 0, 1, 1],
    ['e4', 'Vielfalt', 'Jede andere Familie im Umlauf stärkt alle.', -1.5, 3.3, 'e3', N, 5.8, 0, 1, 1],
    ['e5', 'Patenschaft', 'Lieblinge zählen im Umlauf eineinhalbfach.', 1.8, 2.1, 'e2', N, 4.8, 0, 1, 1],
    ['e6', 'Reifezeit', 'Mitgenommene Welten wachsen mit jedem Urknall.', 1.5, 3.3, 'e5', N, 6.8, 0, 1, 1],
    ['e7', 'Zwillingsnebel', 'Mancher Nebel enthält gleich zwei Welten.', 0, 3, 'e2 e3', N, 8.4, 0, 1, 1],
    ['e8', 'Nachglühen', 'Beim Krachen entsteht manchmal ein neuer Nebel.', 0, 4.2, 'e7', N, 10, 0, 1, 1],
    ['e9', 'Weite Bahnen', 'Platz für eine Welt mehr im Umlauf.', 0, 1.8, 'e1 e2', { plaetze: 1 }, 2.4, 1.9, 5],
  ],
  [ // Kleeblatt
    ['f0', 'Gutes Omen', 'Das Schicksal schaut genauer hin.', 0, 0, 'b0', { glueck: 1.06, mutation: 1.05 }, 1.3, 0.55, 6],
    ['f1', 'Kein Zwerg', 'Tiny-Welten gibt es nicht mehr.', -1.1, 1, 'f0', N, 2.1, 0, 1, 1],
    ['f2', 'Neugier', 'Nebel zeigen öfter Welten, die dir noch fehlen.', 1.1, 1, 'f0', N, 2.5, 0, 1, 1],
    ['f3', 'Zweiter Wurf', 'Die Größe wird zweimal gewürfelt, die bessere zählt.', -1.7, 2.1, 'f1', N, 5.4, 0, 1, 1],
    ['f4', 'Leuchtfeuer', 'Leuchtnebel und Urnebel treiben doppelt so oft vorbei.', 1.7, 2.1, 'f2', N, 4.4, 0, 1, 1],
    ['f5', 'Geduld', 'Der Schutz vor Pechsträhnen greift früher.', 0, 2, 'f1 f2', N, 3.3, 0, 1, 1],
    ['f6', 'Keimruf', 'Weltkeime schweben doppelt so oft vorbei.', 1.4, 3.3, 'f4', N, 6.4, 0, 1, 1],
    ['f7', 'Geburtstag', 'Jeder Urknall schenkt dir einen Urnebel.', -1.4, 3.3, 'f3', N, 7.8, 0, 1, 1],
    ['f8', 'Ansteckung', 'Kracht Mutiertes in eine Welt ohne Mutation, springt die Mutation über.', 0, 3.3, 'f5', N, 8.8, 0, 1, 1],
    ['f9', 'Flüstern', 'Was sich sonst versteckt, kommt öfter hervor.', 0, 4.4, 'f8', N, 11, 0, 1, 1],
  ],
  [ // Schläfer
    ['g0', 'Kissen', 'Weich gebettet, gut verdient.', 0, 0, 'c0', { afk: 0.05 }, 0.9, 0.6, 6],
    ['g1', 'Tiefschlaf', 'Die ersten zwei Stunden jeder Abwesenheit zählen doppelt.', -1.1, 1, 'g0', N, 1.5, 0, 1, 1],
    ['g2', 'Morgenlicht', 'Warst du länger als 20 Minuten weg, saugst du danach 5 Minuten lang doppelt so viel ein.', 1.1, 1, 'g0', N, 2.6, 0, 1, 1],
    ['g3', 'Schlafwandler', 'Auch bei geschlossenem Spiel kauft der Skilltree weiter.', -1.7, 2.1, 'g1', N, 3.5, 0, 1, 1],
    ['g4', 'Traumfänger', 'In Ruhe sammeln sich bessere Nebel.', 1.7, 2.1, 'g2', N, 4.9, 0, 1, 1],
    ['g5', 'Grenzgänger', 'Abwesenheit füllt den Balken einer neuen Stufe ganz.', 0, 2, 'g1 g2', N, 6.2, 0, 1, 1],
    ['g6', 'Traumurknall', 'Ist die Zündschnur an, brennt sie auch, wenn das Spiel zu ist.', -1.1, 3.2, 'g3', N, 9.2, 0, 1, 1],
    ['g7', 'Sternenschlaf', 'Ruhe ist auch Wachstum.', 1.1, 3.2, 'g4', { kraft: 1.08, afk: 0.02 }, 5.2, 0.7, 10],
  ],
  [ // Phönix
    ['h0', 'Glutnest', 'Mehr Urkraft aus jedem Urknall.', 0, 0, 'a0', { urkraft: 1.12 }, 1.0, 0.6, 8],
    ['h1', 'Widerhall', 'Jeder Urknall macht dich für immer etwas stärker, ganz ohne Urkraft.', -1.1, 1, 'h0', N, 2.0, 0, 1, 1],
    ['h2', 'Zwei Wege', 'Du gehst in jedem Run zwei Wege zugleich.', 1.1, 1, 'h0', N, 3.7, 0, 1, 1],
    ['h3', 'Wechselspiel', 'Ein anderer Weg als im letzten Run gibt ein Viertel mehr Urkraft.', 1.7, 2.1, 'h2', N, 3.9, 0, 1, 1],
    ['h4', 'Sternstunde', 'Ein neuer Größenrekord gibt die Hälfte mehr Urkraft.', -1.7, 2.1, 'h1', N, 4.3, 0, 1, 1],
    ['h5', 'Restwärme', 'Übrige Materie wird beim Urknall zu Urkraft.', -1.2, 3.3, 'h4', N, 7.0, 0, 1, 1],
    ['h6', 'Drei Wege', 'Alle drei Wege stehen dir offen.', 1.2, 3.3, 'h3', N, 13, 0, 1, 1],
    ['h7', 'Aschekind', 'Aus Asche wird Kraft.', 0, 2.1, 'h1 h2', { kraft: 1.08, urkraft: 1.03 }, 4, 0.65, 12],
  ],
  [ // Ewigkeit
    ['z1', 'Ewige Kraft', 'Mehr Kraft, ohne Ende.', 0, 0, 'h7', { kraft: 1.12 }, 6, 0.42, 0],
    ['z2', 'Ewiger Strom', 'Mehr Materie, ohne Ende.', -1.2, 0.9, 'z1', { materie: 1.15 }, 7, 0.42, 0],
    ['z3', 'Ewiger Umlauf', 'Stärkere Welten, ohne Ende.', 1.2, 0.9, 'z1', { welt: 1.1 }, 8, 0.45, 0],
    ['z4', 'Ewige Glut', 'Mehr Urkraft, ohne Ende.', -0.7, 2.1, 'z2', { urkraft: 1.06 }, 10, 0.5, 0],
    ['z5', 'Ewiges Glück', 'Ein wenig mehr Glück, ohne Ende.', 0.7, 2.1, 'z3', { glueck: 1.02, mutation: 1.02 }, 9, 0.6, 0],
  ],
];
/** Lage der Sternbilder am Himmel: Mitte und Drehung */
const LAGE: [number, number, number][] = [[0, 0, 180], [-330, -30, 235], [330, -30, 125], [650, 150, 90], [-650, 150, 270], [-420, -420, 320], [430, -420, 40], [0, -330, 0], [0, -900, 0]];
export const STERNE: Stern[] = B.flatMap((rows, bild) => {
  const [cx, cy, w] = LAGE[bild]!, a = (w * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return rows.map(([id, name, text, x, y, req, fx, lg, g, max, r]) => ({ id, name, text, bild, x: cx + (x * c + y * s) * 92, y: cy + (x * s - y * c) * 92, req: req ? req.split(' ') : [], fx, lg, g, max, regel: !!r }));
});
/** Sterne rücken auseinander, bis jeder mit dem Daumen zu treffen ist */
for (let i = 0; i < 120; i++) for (const a of STERNE) for (const b of STERNE) { if (a === b) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, z = a.bild === b.bild ? 96 : 128; if (d < z) { const k = (z - d) / d / 4; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; } }
export const STERN: Record<string, Stern> = Object.fromEntries(STERNE.map((s) => [s.id, s]));
/** Preisreihenfolge über alle Sterne: Rang in dieser Folge bestimmt den Preis, damit immer wieder ein neuer Stern in Reichweite kommt */
const FOLGE = new Map([...STERNE].sort((a, b) => a.lg - b.lg).map((k, i) => [k.id, i]));
/** log10 des Preises. Frühe Sterne sind schnell da, die letzten brauchen Monate. */
export const sternLg = (k: Stern, rang: number): number => { const i = FOLGE.get(k.id)!, l = Math.max(0.3 + 0.12 * i, 230 * Math.pow(i / STERNE.length, 2.4)); return l + rang * (k.max ? k.g * (1 + l * 0.15) : k.g); };
/** Sterne mit einem Schalter: was sie von allein tun, tun sie erst nach dem Einschalten */
export const AUTO: Record<string, 'kauf' | 'weg' | 'nebel' | 'beste' | 'verkauf' | 'krach'> = { b1: 'kauf', b5: 'weg', b2: 'nebel', b3: 'beste', b4: 'verkauf', b7: 'krach' };
