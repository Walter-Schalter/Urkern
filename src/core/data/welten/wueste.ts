import { GEHEIM, type FamDef } from '../welt';

export const wueste: FamDef = {
  id: 'wueste', name: 'Wüste', col: '#ffc87a', ab: 5, welten: [
    ['kaktuskugel', 'Kaktuskugel', 'Wer sie umarmt, tut es nur einmal. Die Blüten entschuldigen sich dafür.', 0],
    ['palmenteller', 'Palmenteller', 'Ein Schluck Wasser, drei Palmen und sehr viel Aussicht auf Sand.', 0],
    ['felsentor', 'Felsentor', 'Der Wind hat ewig gefeilt, damit die Sonne genau hindurchpasst.', 0],
    ['karawane', 'Karawane', 'Sie zieht immer geradeaus und kommt immer wieder bei sich selbst an.', 1],
    ['salzspiegel', 'Salzspiegel', 'Hier stehen die Flamingos auf dem Himmel und finden das ganz normal.', 1],
    ['skorpion', 'Nachtstachel', 'Im Dunkeln leuchtet er. Freundlicher macht ihn das nicht.', 2],
    ['wuestenrose', 'Wüstenrose', 'Blüht seit tausend Jahren, braucht kein Wasser und wird nie welk.', 2],
    ['wunschlampe', 'Wunschlampe', 'Drei Wünsche waren drin. Einer ging leider schon fürs Abstauben drauf.', 3],
    ['fatamorgana', 'Fata Morgana', 'Zwei Städte, Dach an Dach. Nur eine davon hat Türen.', 4],
    ['sonnenkaefer', 'Sonnenkäfer', 'Rollt jeden Morgen die Sonne über den Rand der Welt, ganz ohne Pause.', 5],
    ['sternmaus', 'Sternenmaus', 'Sie hat sich den Mond nur geborgt und lauscht, ob ihn schon jemand vermisst.', GEHEIM, 'Manche Dünen spitzen die Ohren, wenn niemand hinsieht.'],
  ],
};
