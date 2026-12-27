import { type FamDef, GEHEIM } from '../welt';

export const nacht: FamDef = {
  id: 'nacht', name: 'Nacht', col: '#9a90ff', ab: 14, welten: [
    ['schlafmond', 'Schlafmond', 'Er wollte nur kurz die Mütze anprobieren und ist dabei eingenickt.', 0],
    ['nachtkauz', 'Nachtkauz', 'Hat die ganze Nacht die Augen offen und vergisst morgens, was er gesehen hat.', 0],
    ['glimmerling', 'Glimmerling', 'Macht das Licht an, damit das Gras beim Wachsen etwas sieht.', 0],
    ['traumfaenger', 'Traumfänger', 'Die guten Träume rutschen an den Federn herunter, die schlechten verheddern sich.', 1],
    ['daunenstern', 'Daunenstern', 'Auch Sterne brauchen Schlaf. Dieser hier nimmt ihn sehr ernst.', 1],
    ['wunschritt', 'Wunschritt', 'Auf ihrem bunten Schweif reiten alle Wünsche mit, auch die ganz kleinen.', 2],
    ['mondreigen', 'Mondreigen', 'Acht Monde tanzen im Kreis, und jeder zeigt eine andere Laune.', 2],
    ['himmelsauge', 'Himmelsauge', 'Tagsüber geschlossen. Nachts schaut das Fernrohr so weit, dass etwas zurückschaut.', 3],
    ['sternenfuhre', 'Sternenfuhre', 'Der Große Wagen liefert aus: jede Nacht einmal Himmel, frisch und vollzählig.', 4],
    ['mondfalter', 'Mondfalter', 'Vier Monde auf den Flügeln, und bei jedem Schlag fällt ein wenig Nacht herunter.', 5],
    ['weltenwiege', 'Weltenwiege', 'Sie träumt schon von Meeren und Bergen. Pst, sie ist erst drei Tage alt.', GEHEIM, 'Auch das Allergrößte hat einmal ganz klein geschlafen.'],
  ],
};
