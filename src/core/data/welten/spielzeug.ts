import { type FamDef, GEHEIM } from '../welt';

export const spielzeug: FamDef = {
  id: 'spielzeug', name: 'Spielzeug', col: '#ffe05a', ab: 8, welten: [
    ['kloetzchen', 'Klötzchenburg', 'Steht seit heute früh. Bitte nicht niesen.', 0],
    ['entenruh', 'Entenruh', 'Eine Ente, ein Zuber, und draußen kann die Welt warten.', 0],
    ['murmelglanz', 'Murmelglanz', 'Im Glas dreht sich ein Sturm, den man in die Tasche stecken kann.', 0],
    ['brummkreisel', 'Brummkreisel', 'Solange er brummt, fällt er nicht um.', 1],
    ['kreisbahn', 'Kreisbahn', 'Nächster Halt: wieder hier.', 1],
    ['sechserpasch', 'Sechserpasch', 'Drei Würfel fallen seit Ewigkeiten und zeigen nie, was du brauchst.', 2],
    ['innendrin', 'Innendrin', 'Wer nachschaut, was drin ist, findet immer noch jemanden.', 2],
    ['springinsfeld', 'Springinsfeld', 'Er freut sich jedes Mal, als wäre es das erste Mal.', 3],
    ['blechfreund', 'Blechfreund', 'Jongliert mit vier Planeten und hat noch keinen fallen lassen.', 4],
    ['sternschimmel', 'Sternschimmel', 'Schaukelt auf einem Regenbogen quer durch die Milchstraße.', 5],
    ['pappkapitaen', 'Pappkapitän', 'Ein Karton, vier Pappteller, und schon sind es nur noch drei Lichtjahre.', GEHEIM, 'Das Beste an jedem Geschenk war noch nie das, was drin war.'],
  ],
};
