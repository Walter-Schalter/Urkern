import { type FamDef, GEHEIM } from '../welt';

export const uhrwerk: FamDef = {
  id: 'uhrwerk', name: 'Uhrwerk', col: '#ffd07a', ab: 5, welten: [
    ['raederturm', 'Räderturm', 'Jedes Rad hält sich für das, was alle anderen antreibt.', 0],
    ['weckruf', 'Weckruf', 'Zwei Gesichter, zwei Glocken und keinerlei Mitleid.', 0],
    ['kesselruh', 'Kesselruh', 'Dampft aus vier Schloten und nennt das Feierabend.', 0],
    ['kuckuck', 'Kuckuckseck', 'Der Vogel schaut nur nach, ob du noch da bist.', 1],
    ['rieselzeit', 'Rieselzeit', 'Oben ist noch Morgen, unten liegt schon gestern.', 1],
    ['schattenuhr', 'Schattenuhr', 'Eine kleine Sonne läuft im Kreis, damit es nie zu spät wird.', 2],
    ['zahnwal', 'Zahnwal', 'Einmal aufgezogen, taucht er dreihundert Jahre.', 2],
    ['taktgeber', 'Taktgeber', 'Wer den Schlüssel dreht, hat keiner je gesehen.', 3],
    ['himmelsuhr', 'Himmelsuhr', 'Vier Reifen, vier Planeten und eine Sonne, die den Takt vorgibt.', 4],
    ['herzwerk', 'Herzwerk', 'Zwischen zwei Hälften aus Email schlägt es, Zahn um Zahn.', 5],
    ['dreizehn', 'Dreizehn', 'Nach der Zwölf geht es einfach weiter, immer tiefer hinein.', GEHEIM, 'Manche Stunde steht auf keinem Blatt.'],
  ],
};
