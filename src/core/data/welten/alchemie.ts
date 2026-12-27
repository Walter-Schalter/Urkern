import { type FamDef, GEHEIM } from '../welt';

export const alchemie: FamDef = {
  id: 'alchemie', name: 'Alchemie', col: '#8affb0', ab: 12, welten: [
    ['blubberkolben', 'Blubberkolben', 'Auf dem Zettel lächelt jemand. Drinnen weiß keiner, warum es grün geworden ist.', 0],
    ['brodelkessel', 'Brodelkessel', 'Das Rezept sagt: umrühren, bis es überläuft. Dann noch einmal.', 0],
    ['alraune', 'Alraune', 'Wer an ihrem Schopf zieht, wird laut ausgeschimpft. Sie meint es lieb.', 0],
    ['sternmoerser', 'Sternmörser', 'Drei Sterne, fein zerstoßen, ergeben eine Prise Morgenlicht.', 1],
    ['quecksprung', 'Quecksprung', 'Ein Tropfen fiel hinein, und das Silber hat vergessen, wieder herunterzukommen.', 1],
    ['elementarium', 'Elementarium', 'Feuer, Wasser, Erde und Luft teilen sich eine Kugel und halten höflich Abstand.', 2],
    ['troepfelwerk', 'Tröpfelwerk', 'Ein Tag Arbeit, sieben Windungen Kupfer, ein einziger goldener Tropfen.', 2],
    ['bannkreis', 'Bannkreis', 'Zwei Reife bewachen den roten Stein. Bitte nicht auf die Linien treten.', 3],
    ['ewigschlange', 'Ewigschlange', 'Zwischen Sonne und Mond jagt sie seit Anbeginn den eigenen Schwanz und gewinnt.', 4],
    ['sonnenwaage', 'Sonnenwaage', 'Links eine ganze Sonne, rechts eine Handvoll Sternenstaub. Es steht unentschieden.', 5],
    ['weltenkeim', 'Weltenkeim', 'Unter dem Sternenglas wohnt eine ganze Welt. In ihrem Häuschen brennt noch Licht.', GEHEIM, 'Jemand hat lange die Luft angehalten und dann ganz sacht den Deckel aufgesetzt.'],
  ],
};
