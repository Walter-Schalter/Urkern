import { GEHEIM, type FamDef } from '../welt';

export const kristall: FamDef = {
  id: 'kristall', name: 'Kristall', col: '#c89aff', ab: 4, welten: [
    ['geode', 'Innenreich', 'Außen Kartoffel, innen Königssaal.', 0],
    ['brillant', 'Hochkaräter', 'Achtundfünfzig Seiten, und jede hält sich für die schönste.', 0],
    ['bismut', 'Treppenbunt', 'Baut seit Ewigkeiten an derselben Treppe und streicht sie täglich neu.', 0],
    ['ring', 'Goldstück', 'Der passende Finger müsste ungefähr bis zum Mond reichen.', 1],
    ['grube', 'Grubenglück', 'Wer hier den ganzen Tag schürft, findet abends mehr vor als morgens.', 1],
    ['krebs', 'Untermieter', 'Trägt sein ganzes Vermögen auf dem Rücken und läuft trotzdem seitwärts.', 2],
    ['leuchter', 'Kerzenklirr', 'Hängt an nichts und klirrt vornehm, sobald jemand vorbeifliegt.', 2],
    ['schuh', 'Tanzschuh', 'Der andere fehlt, der tanzt noch.', 3],
    ['pfau', 'Juwelenrad', 'Schlägt ein Rad, und drei Dutzend Edelsteine schauen zurück.', 4],
    ['endlos', 'Endlosstein', 'In jeder Spitze steckt noch ein Stein, und in dessen Spitzen auch.', 5],
    ['weste', 'Westentasche', 'Hier liegt alles, was es gibt, und passt in eine Westentasche.', GEHEIM, 'Von außen passt es fast überall hinein, von innen in gar nichts.'],
  ],
};
