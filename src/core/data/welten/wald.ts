import { GEHEIM, type FamDef } from '../welt';

export const wald: FamDef = {
  id: 'wald', name: 'Wald', col: '#8af07a', ab: 3, welten: [
    ['eichelhaus', 'Eichelhaus', 'Klein, rund und voll möbliert. Bitte im Herbst nicht schütteln.', 0],
    ['jahresring', 'Jahresring', 'Der Keimling zählt die Ringe nach, die Schnecke läuft sie ab.', 0],
    ['lichtertanne', 'Lichtertanne', 'Sie leuchtet das ganze Jahr, weil niemand den Schalter findet.', 0],
    ['moosherz', 'Moosherz', 'Ein einziger Baum hält die ganze Welt zusammen.', 1],
    ['blattboot', 'Blattboot', 'Ein Marienkäfer steuert sein Herbstblatt über den letzten Tropfen Sommer.', 1],
    ['moosigel', 'Moosigel', 'Trägt eine Wiese auf dem Rücken und tut so, als hätte er nichts bemerkt.', 2],
    ['nestwaerme', 'Nestwärme', 'Zwei schlafen noch. Einer war schon immer neugieriger.', 2],
    ['kronenhirsch', 'Kronenhirsch', 'In seinem Geweih wird es nie dunkel, darum folgt ihm der Wald.', 3],
    ['rankentor', 'Rankentor', 'Drei Stämme halten sich fest, damit das Tor nach nebenan nicht zufällt.', 4],
    ['zwillingsbaum', 'Zwillingsbaum', 'Oben wird es Tag, unten wird es Nacht, und beide teilen sich einen Stamm.', 5],
    ['daemmerfuchs', 'Dämmerfuchs', 'Zusammengerollt ist er eine Welt. Wenn er sich streckt, wird es Winter.', GEHEIM, 'Im Laub atmet etwas ganz leise. Tritt bitte nicht auf die Hügel.'],
  ],
};
