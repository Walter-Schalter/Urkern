import { type FamDef, GEHEIM } from '../welt';

export const papier: FamDef = {
  id: 'papier', name: 'Papier', col: '#f4ecd8', ab: 9, welten: [
    ['knuellball', 'Knüllball', 'Die Idee war gut, nur der dritte Satz nicht.', 0],
    ['faltboot', 'Faltboot', 'Gefaltet aus der Zeitung von gestern, unterwegs nach morgen.', 0],
    ['buecherturm', 'Bücherturm', 'Unten wohnt ein Krimi, oben wird schon seit Stunden vorgelesen.', 0],
    ['windrad', 'Windrad', 'Vier Ecken, eine Nadel, und jeder Luftzug wird zum Fest.', 1],
    ['faltkarte', 'Faltkarte', 'Den Schatz findet jeder. Nur wieder zusammenfalten kann sie keiner.', 1],
    ['gleitflug', 'Gleitflug', 'Gestartet in der letzten Reihe, gelandet ist er bis heute nicht.', 2],
    ['aufklappland', 'Aufklappland', 'Seite zwölf: Es war einmal, und zwar genau hier.', 2],
    ['lampionfest', 'Lampionfest', 'Ein Licht hat angefangen zu tanzen, da kamen die anderen auch.', 3],
    ['bildrolle', 'Bildrolle', 'Wer der Tusche lange genug folgt, spaziert irgendwann selbst im Nebel.', 4],
    ['kranichtanz', 'Kranichtanz', 'Beim tausendsten Falten hat einer mit den Flügeln geschlagen.', 5],
    ['urtinte', 'Urtinte', 'Aus diesem Fass wurden alle anderen Welten geschrieben.', GEHEIM, 'Irgendjemand muss sich das alles hier doch ausgedacht haben.'],
  ],
};
