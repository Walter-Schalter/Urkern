import { GEHEIM, type FamDef } from '../welt';

export const eis: FamDef = {
  id: 'eis', name: 'Eis', col: '#a8ecff', ab: 3, welten: [
    ['frostauge', 'Frostauge', 'Unter der Eisdecke schlägt ein warmes Licht.', 0],
    ['iglu', 'Iglunest', 'Drinnen brennt Licht, draußen beißt gleich ein Fisch an.', 0],
    ['wuerfel', 'Fischwürfel', 'Der Fisch wollte nur kurz abkühlen und wartet jetzt auf den Frühling.', 0],
    ['pinguin', 'Frackträger', 'Selbst bei minus vierzig Grad immer passend angezogen.', 1],
    ['eisberg', 'Tiefstapler', 'Zeigt eine kleine Spitze und verschweigt höflich den Rest.', 1],
    ['schneekugel', 'Schüttelwelt', 'Einmal schütteln, und der Winter fängt von vorn an.', 2],
    ['flocke', 'Sechsstern', 'Keine zweite ist wie diese. Wir haben nachgezählt.', 2],
    ['fuchs', 'Schneeschlaf', 'Träumt von Spuren im Schnee und zuckt dabei mit der Pfote.', 3],
    ['herz', 'Eisherz', 'Taut nur für die auf, die lange genug bleiben.', 4],
    ['nordschein', 'Nordschein', 'Hier hängt der Himmel seine schönsten Vorhänge zum Lüften auf.', 5],
    ['yeti', 'Schneeschrat', 'Hat den Polarstern gepflückt und hängt ihn morgen früh wieder auf.', GEHEIM, 'Die Spuren hat jeder schon gesehen, nur nie den, der sie macht.'],
  ],
};
