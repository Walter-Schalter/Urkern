import { type FamDef, GEHEIM } from '../welt';

export const stadt: FamDef = {
  id: 'stadt', name: 'Städte', col: '#7ad8ff', ab: 8, welten: [
    ['lichtermeer', 'Lichtermeer', 'Hier macht nie jemand als Letzter das Licht aus.', 0],
    ['leuchtfeuer', 'Leuchtfeuer', 'Ein Turm, ein Haus und genug Meer für alle Boote.', 0],
    ['budenzauber', 'Budenzauber', 'Sieben Buden, tausend Lichter und nie passendes Kleingeld.', 0],
    ['brueckenschlag', 'Brückenschlag', 'Zwei kleine Welten, die sich nicht länger nur zuwinken wollten.', 1],
    ['hafenring', 'Hafenring', 'Das Schiff fährt im Kreis und kommt trotzdem immer an.', 1],
    ['wendelhoch', 'Wendelhoch', 'Wer oben ankommt, hat unten den Schlüssel vergessen.', 2],
    ['wuerfelstadt', 'Würfelstadt', 'Sechs Viertel, sechs Farben, und jedes hält sich für oben.', 2],
    ['schneckengasse', 'Schneckengasse', 'Wer hier wohnt, zieht jeden Tag um, aber sehr gemütlich.', 3],
    ['spiegelkai', 'Spiegelkai', 'Oben ist Feierabend, unten fängt die Nacht gerade erst an.', 4],
    ['lotosstadt', 'Lotosstadt', 'Einmal in tausend Jahren blüht sie auf, mit allen Türmen darin.', 5],
    ['schuppengasse', 'Schuppengasse', 'Die Häuser stehen auf warmem Rücken und wiegen sich im Schlaf.', GEHEIM, 'Nachts hebt und senkt sich dort das Pflaster.'],
  ],
};
