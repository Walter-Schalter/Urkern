import { GEHEIM, type FamDef } from '../welt';

export const lava: FamDef = {
  id: 'lava', name: 'Lava', col: '#ff8a4a', ab: 3, welten: [
    ['schmelztiegel', 'Schmelztiegel', 'Die Suppe ist seit vier Milliarden Jahren noch zu heiß.', 0],
    ['glutwuerfel', 'Glutwürfel', 'Sechsundzwanzig Steine, die nur die Hitze zusammenhält.', 0],
    ['basaltorgel', 'Basaltorgel', 'Jede Säule ein Ton, jeder Ausbruch ein Schlussakkord.', 0],
    ['glutkrone', 'Glutkrone', 'Neun Vulkane, die sich nie einig sind, wer zuerst darf.', 1],
    ['lavalampe', 'Lavalampe', 'Blubbert vor sich hin und hat noch nie jemanden gestresst.', 1],
    ['glutpanzer', 'Glutpanzer', 'Sie trägt ihren Vulkan spazieren und hat es dabei kein bisschen eilig.', 2],
    ['feuerfall', 'Feuerfall', 'Oben läuft die Insel aus, unten sammelt eine andere geduldig auf.', 2],
    ['hammerschlag', 'Hammerschlag', 'Auf diesem Amboss wurden schon Sterne geradegeklopft.', 3],
    ['kernbruch', 'Kernbruch', 'In der Mitte durchgebrochen und trotzdem noch ein Herz und eine Seele.', 4],
    ['aschevogel', 'Aschevogel', 'Verbrennt jeden Abend und kommt jeden Morgen besser gelaunt zurück.', 5],
    ['lindwurm', 'Glutlindwurm', 'Er hat sich um eine kleine Sonne gelegt und gibt sie nicht mehr her.', GEHEIM, 'Etwas mit sehr vielen Schuppen hütet hier seinen wärmsten Schatz.'],
  ],
};
