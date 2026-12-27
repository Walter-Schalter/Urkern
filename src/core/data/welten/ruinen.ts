import { GEHEIM, type FamDef } from '../welt';

export const ruinen: FamDef = {
  id: 'ruinen', name: 'Ruinen', col: '#d8c49a', ab: 6, welten: [
    ['saeulenrund', 'Säulenrund', 'Das Dach ist weg, dafür schaut jetzt der Himmel persönlich vorbei.', 0],
    ['stufentempel', 'Stufentempel', 'Vierhundert Stufen bis zum Licht. Der Efeu hat es schon geschafft.', 0],
    ['steinkreis', 'Steinkreis', 'Niemand weiß, wozu er gut war. Die Steine tuscheln noch darüber.', 0],
    ['runennadel', 'Runennadel', 'In vier Stücke zerbrochen und trotzdem zu stolz zum Umfallen.', 1],
    ['scherbenkrug', 'Scherbenkrug', 'Mit Gold geflickt ist er schöner als am ersten Tag.', 1],
    ['irrgarten', 'Irrgarten', 'Sechs Seiten, ein Ausgang, und der zieht gelegentlich um.', 2],
    ['aquaedukt', 'Aquädukt', 'Das Wasser läuft im Kreis und findet jede Lücke einen guten Witz.', 2],
    ['steinhand', 'Steinhand', 'Vom Riesen blieb nur die Hand. Loslassen kam nie in Frage.', 3],
    ['weltentor', 'Weltentor', 'Auf der anderen Seite ist gerade Frühling, wenn man genau hinhört.', 4],
    ['himmelsturm', 'Himmelsturm', 'Der Bau dauert noch an, seit die Baumeister oben ohne Leiter stehen.', 5],
    ['moosriese', 'Moosriese', 'Er hält seit tausend Jahren ganz still, damit der kleine Vogel nicht erschrickt.', GEHEIM, 'Hier wartet jemand seit tausend Jahren auf ein Hallo.'],
  ],
};
