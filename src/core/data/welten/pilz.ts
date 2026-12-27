import { GEHEIM, type FamDef } from '../welt';

export const pilz: FamDef = {
  id: 'pilz', name: 'Pilze', col: '#ff8a7a', ab: 3, welten: [
    ['fliegenhut', 'Fliegenhut', 'Steht bei jedem Wetter im Trockenen, weil er selbst der Schirm ist.', 0],
    ['erdstern', 'Erdstern', 'Fällt nie vom Himmel, pustet dafür kleine Wolken hinauf.', 0],
    ['hexenring', 'Hexenring', 'Zwölf Pilze tanzen im Kreis. Wer hinschaut, sieht sie nur wackeln.', 0],
    ['morchelturm', 'Morchelturm', 'In jeder Wabe brennt Licht. Die Klingelschilder füllen ein Buch.', 1],
    ['goldtrichter', 'Goldtrichter', 'Fängt den Regen auf, damit ein Goldfisch das Springen üben kann.', 1],
    ['stufenschwamm', 'Stufenschwamm', 'Elf Stufen in allen Farben, und keine ist je ausgetreten.', 2],
    ['kappendorf', 'Kappendorf', 'Sieben Häuser, sieben Hüte. Zum Grüßen hebt hier niemand das Dach.', 2],
    ['schleierdame', 'Schleierdame', 'Ihr Schleier ist aus Licht gehäkelt und fängt nur gute Nachrichten.', 3],
    ['myzelherz', 'Myzelherz', 'Ein Herz in der Mitte, tausend Fäden, und jeder Pilz hört es schlagen.', 4],
    ['nachtpagode', 'Nachtpagode', 'Unter ihren drei Hüten bewahrt die Nacht ihre schönsten Sterne auf.', 5],
    ['funkhut', 'Funkhut', 'Nachts leihen sie Gartenzwerge aus. Morgens stehen alle wieder da, nur klüger.', GEHEIM, 'Hat da eben etwas geblinkt? In den Vorgärten fehlt morgens manchmal jemand.'],
  ],
};
