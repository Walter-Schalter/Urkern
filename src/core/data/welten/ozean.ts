import { GEHEIM, type FamDef } from '../welt';

export const ozean: FamDef = {
  id: 'ozean', name: 'Ozean', col: '#4ac8ff', ab: 5, welten: [
    ['riff', 'Rifftrubel', 'Hier hat jede Koralle fünf Nachbarn und keine Geheimnisse.', 0],
    ['kugelfisch', 'Stachelrund', 'Bitte nicht erschrecken, sonst wird er noch größer.', 0],
    ['flasche', 'Flaschenpost', 'Jemand hat das halbe Meer verkorkt, damit es nicht ausläuft.', 0],
    ['muschel', 'Perlmund', 'Klappert im Schlaf und hütet dabei einen kleinen Mond.', 1],
    ['leuchtturm', 'Wellenwacht', 'Das Licht dreht seine Runden, seit es Schiffe und Nebel gibt.', 1],
    ['schildkroete', 'Inselträger', 'Zieht alle hundert Jahre um und nimmt die Palmen einfach mit.', 2],
    ['qualle', 'Glimmerglocke', 'Tanzt ohne Musik und bleibt trotzdem im Takt.', 2],
    ['krake', 'Achtsam', 'Acht Arme halten ein kleines Meer fest, und keiner lässt los.', 3],
    ['strudel', 'Mahlstrom', 'Drei Schiffe fahren im Kreis und behaupten, das sei Absicht.', 4],
    ['wal', 'Tiefensänger', 'Auf seinem Rücken schläft eine Stadt, und er singt ihr leise vor.', 5],
    ['angler', 'Abgrundlicht', 'Das kleine Licht ist eine Welt. Das große Maul hat sehr viel Geduld.', GEHEIM, 'Ganz unten, wo nichts mehr leuchten dürfte, brennt eine Lampe.'],
  ],
};
