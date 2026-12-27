import { type FamDef, GEHEIM } from '../welt';

export const geist: FamDef = {
  id: 'geist', name: 'Geister', col: '#a8ffe8', ab: 10, welten: [
    ['zungenlaterne', 'Zungenlaterne', 'Streckt jedem die Zunge heraus und leuchtet ihm danach trotzdem heim.', 0],
    ['huschhusch', 'Huschhusch', 'Sagt erst „Buh“ und entschuldigt sich dann. Der Hut ist nur geliehen.', 0],
    ['tropfwachs', 'Tropfwachs', 'Sieben Kerzen auf einem Teller. Die in der Mitte träumt schon.', 0],
    ['bimmelgeist', 'Bimmelgeist', 'Klingelt immer genau dann, wenn niemand im Raum ist.', 1],
    ['knarzebaum', 'Knarzebaum', 'Er knarzt nur, weil er lachen muss. Die Laternen kitzeln.', 1],
    ['fuchsmaske', 'Fuchsmaske', 'Wer sie trägt, hört sieben blaue Feuer flüstern. Eines davon schwindelt.', 2],
    ['kuerbisgrinsen', 'Kürbisgrinsen', 'Innen wohnt eine Kerze, die viel zu gute Laune hat.', 2],
    ['nebelkutter', 'Nebelkutter', 'Der Kapitän hat den Hafen nie gefunden und inzwischen aufgehört zu suchen.', 3],
    ['zwischentor', 'Zwischentor', 'Hinter dem Mondtor ist es gleich spät und doch ganz anders.', 4],
    ['lichterhirtin', 'Lichterhirtin', 'Sie zählt ihre kleinen Geister jeden Abend. Es ist immer einer mehr.', 5],
    ['laternenwal', 'Laternenwal', 'Er trägt einen Garten aus Lampen durch die Tiefe, damit dort unten keiner allein ist.', GEHEIM, 'Es singt so tief, dass nur die Kerzen es hören.'],
  ],
};
