import { type FamDef, GEHEIM } from '../welt';

export const klang: FamDef = {
  id: 'klang', name: 'Klang', col: '#ff9a6a', ab: 10, welten: [
    ['trommelfell', 'Trommelfell', 'Zwei Schlägel, eine Meinung: lauter.', 0],
    ['rillenlauf', 'Rillenlauf', 'Eine einzige Rille, und doch nie zweimal dasselbe Lied.', 0],
    ['morgenglocke', 'Morgenglocke', 'Sie läutet, bis auch der letzte Mond wach ist.', 0],
    ['tastenring', 'Tastenring', 'Ein Lied ohne Anfang und ohne Ende, dafür mit achtundzwanzig Tasten.', 1],
    ['stabspiel', 'Stabspiel', 'Links brummt es, rechts klingelt es, dazwischen liegt der Regenbogen.', 1],
    ['hornruf', 'Hornruf', 'Vorne ein Pusten, zwei Runden im Kreis, hinten ein ganzer Morgen.', 2],
    ['ziehharmonie', 'Ziehharmonie', 'Holt tief Luft und erzählt dann von einem Hafen, den es nie gab.', 2],
    ['mondharfe', 'Mondharfe', 'Nachts streicht der Wind über den Mond, und jemand schläft ein.', 3],
    ['bassbeben', 'Bassbeben', 'Man hört es nicht. Man fühlt es in den Knien.', 4],
    ['sphaerenlied', 'Sphärenlied', 'Fünf Linien um einen Schlüssel, und jeder Planet singt seine Note.', 5],
    ['ohrwurm', 'Ohrwurm', 'Er summt nur diese eine Stelle. Seit drei Milliarden Jahren.', GEHEIM, 'Einmal hereingelassen, geht er so schnell nicht wieder.'],
  ],
};
