import { GEHEIM, type FamDef } from '../welt';

export const wolken: FamDef = {
  id: 'wolken', name: 'Wolken', col: '#d8e8ff', ab: 11, welten: [
    ['waesche', 'Waschtag', 'Frisch gewaschene Wolken, bitte erst morgen wieder regnen.', 0],
    ['regenbogen', 'Brückentag', 'Zwei Wolken, eine bunte Brücke, und niemand muss heute arbeiten.', 0],
    ['ballon', 'Gondelglück', 'Fährt, wohin der Wind will, und findet das genau richtig.', 0],
    ['gipfel', 'Gipfelmeer', 'Unten Watte, oben Aussicht, dazwischen ein paar Kraniche.', 1],
    ['regenwolke', 'Tröpfelchen', 'Weint vor Glück, sobald unten etwas blüht.', 1],
    ['bett', 'Daunenreich', 'Nur noch fünf Minuten, sagt das Kissen seit tausend Jahren.', 2],
    ['treppe', 'Himmelstreppe', 'Die letzte Stufe ist die schönste, und danach kommt eine Tür.', 2],
    ['schwan', 'Schwanenflaum', 'Zieht so leise vorbei, dass sogar der Wind die Schuhe auszieht.', 3],
    ['schloss', 'Luftschloss', 'Gebaut nach Plänen, die nie jemand zu Ende gezeichnet hat.', 4],
    ['sieben', 'Wolke Sieben', 'Sechs Wolken waren schön zum Üben, auf dieser bleibt man.', 5],
    ['naht', 'Himmelsnaht', 'Jemand hat den Himmel aufgezogen, und dahinter ist noch einer.', GEHEIM, 'Wenn es an einem stillen Tag leise ratscht, schau ganz genau hin.'],
  ],
};
