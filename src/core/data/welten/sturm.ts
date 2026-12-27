import { GEHEIM, type FamDef } from '../welt';

export const sturm: FamDef = {
  id: 'sturm', name: 'Sturm', col: '#8ab0ff', ab: 7, welten: [
    ['grollkugel', 'Grollkugel', 'Grummelt den ganzen Tag und meint es gar nicht so.', 0],
    ['tornado', 'Drehwurm', 'Sammelt Häuser, Bäume und eine Kuh. Der Kuh gefällt es.', 0],
    ['schirm', 'Schirmherr', 'Oben schüttet es, unten ist Kaffeezeit.', 0],
    ['funkenturm', 'Funkenturm', 'Lädt gern Freunde ein und sich selbst gleich mit auf.', 1],
    ['wetterhahn', 'Krähwind', 'Zeigt immer dorthin, wo es gleich richtig ungemütlich wird.', 1],
    ['ruhepol', 'Ruhepol', 'Außen tobt alles, in der Mitte hängt jemand Wäsche auf.', 2],
    ['trommeln', 'Paukenkranz', 'Hier wird der Donner gemacht, jeden Abend und ohne Noten.', 2],
    ['blitzbaum', 'Blitzeiche', 'Wurzelt im Donner und blüht, sobald es kracht.', 3],
    ['schiff', 'Wolkenbrecher', 'Segelt auf Gewittern und geht nur bei Sonnenschein vor Anker.', 4],
    ['bulle', 'Donnerbulle', 'Scharrt er mit den Hufen, klirren drei Täler weiter die Tassen.', 5],
    ['auge', 'Sturmauge', 'Mitten im Sturm ist es still, und jemand blinzelt zurück.', GEHEIM, 'Wo der Wind plötzlich schweigt, ist man nicht allein.'],
  ],
};
