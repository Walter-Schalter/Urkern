/** Normaler Skilltree. Werte je Rang; alles startet nach dem Urknall neu. */
export type FxKey =
  // vervielfachen je Rang
  | 'kraft' | 'materie' | 'welt' | 'nebel' | 'glueck' | 'groesse' | 'mutation' | 'verkauf' | 'krachen' | 'ereignis' | 'leben' | 'urkraft'
  // addieren je Rang
  | 'funkelWert' | 'perlenWert' | 'brocken' | 'aktiv' | 'afk' | 'reach' | 'speed' | 'serie' | 'halten' | 'fern' | 'funkel' | 'echo' | 'kette' | 'gold' | 'puls' | 'plaetze' | 'schub' | 'spar' | 'stolz';
export const MUL = new Set<FxKey>(['kraft', 'materie', 'welt', 'nebel', 'glueck', 'groesse', 'mutation', 'verkauf', 'krachen', 'ereignis', 'leben', 'urkraft']);
export const FX_NAME: Record<FxKey, string> = {
  kraft: 'Kraft', materie: 'Materie', aktiv: 'Einsaugen', afk: 'Ruhe-Ertrag', welt: 'Welten-Ertrag', nebel: 'Nebel', glueck: 'Glück', groesse: 'Größen-Glück', mutation: 'Mutations-Glück',
  funkelWert: 'Splitter-Wert', perlenWert: 'Perlen-Schatz', brocken: 'Bruchstücke', verkauf: 'Verkaufswert', krachen: 'Krach-Wachstum', ereignis: 'Ereignisse', leben: 'Bewohner-Tempo', urkraft: 'Urkraft',
  reach: 'Sogring', speed: 'Tempo', serie: 'Serien-Bonus', halten: 'Serien-Dauer', fern: 'Fernsog', funkel: 'Splitter-Häufigkeit', echo: 'Echo-Chance', kette: 'Wellen-Chance', gold: 'Gold-Chance',
  puls: 'Sogpuls', plaetze: 'Umlaufplätze', schub: 'Schub-Dauer', spar: 'Kraft je Stelle deiner Materie', stolz: 'Kraft je Welt',
};

export interface Skill {
  id: string; name: string; text: string; br: number; x: number; y: number; req: string[];
  fx: Partial<Record<FxKey, number>>;
  /** log10 Startpreis und Preisanstieg je Rang */
  lg: number; g: number;
  /** 0 = endlos */
  max: number;
  /** Stufe, ab der er kaufbar ist */
  stage: number;
  /** nur einer dieser Gruppe pro Run */
  weg?: string;
}
export const BRANCHES = [
  { name: 'Sog', col: '#6ff0ff' }, { name: 'Serie', col: '#ffb35c' }, { name: 'Ertrag', col: '#ffe27a' },
  { name: 'Ruhe', col: '#a8b8ff' }, { name: 'Umlauf', col: '#8affb0' }, { name: 'Glück', col: '#ff9ae0' },
] as const;

/** alle 10 Ränge springt ein endloser Knoten: zusätzlich ×1,5 */
export const JUMP = 10, JUMP_LG = Math.log10(1.5);
/**
 * Endlose Knoten nennen statt des Preisanstiegs ihren Anteil am Exponenten (Wirkung ~ Materie^e).
 * Summe Kraft etwa 0,40 und Materie etwa 0,21. Mehr würde das Wachstum explodieren lassen (PLAN.md §2).
 */
const rise = (fx: Partial<Record<FxKey, number>>, e: number): number => (Math.log10(fx.kraft ?? fx.materie ?? 1.1) + JUMP_LG / JUMP) / e;
type Row = [id: string, name: string, text: string, depth: number, side: number, req: string, fx: Partial<Record<FxKey, number>>, lg: number, g: number, max: number, stage: number, weg?: string];
const B: Row[][] = [
  [ // Sog
    ['s1', 'Stärkerer Sog', 'Jedes eingesaugte Ding bringt mehr.', 1, 0, 'ur', { kraft: 1.12 }, 0.8, 0.07, 0, 1],
    ['s2', 'Lange Arme', 'Der Sog reicht weiter.', 2, -1, 's1', { reach: 0.09 }, 1.22, 0.58, 10, 1],
    ['s3', 'Leichtfüßig', 'Du gleitest schneller.', 2, 1, 's1', { speed: 0.05 }, 1.51, 0.62, 8, 1],
    ['s4', 'Dichter Kern', 'Dichter gepackt, mehr wert.', 3, 0, 's1', { kraft: 1.12 }, 2.6, 0.06, 0, 2],
    ['s5', 'Fernwirkung', 'Auch Entferntes kommt näher.', 3, -1.6, 's2', { fern: 0.15 }, 2.45, 0.86, 5, 2],
    ['s6', 'Schwung', 'Der Schub trägt weiter und saugt mit.', 3, 1.6, 's3', { schub: 0.12 }, 4.75, 0.94, 5, 4],
    ['s7', 'Kettenreaktion', 'Manchmal reißt ein Ding alles ringsum mit.', 4, -0.9, 's4', { kette: 0.012 }, 4.03, 0.86, 6, 3],
    ['s8', 'Brecher', 'Zerbrochenes gibt mehr Beute.', 4, 0.9, 's4', { brocken: 0.2 }, 6.05, 0.86, 8, 5],
    ['s9', 'Sogpuls', 'Alle paar Sekunden saugt eine Welle alles Nahe ein.', 5, 0, 's7', { puls: 1 }, 5.47, 1.25, 5, 4],
  ],
  [ // Serie
    ['e1', 'Lauter Rhythmus', 'Die Serie bringt mehr.', 1, 0, 'ur', { serie: 0.1 }, 1.37, 0.55, 20, 1],
    ['e2', 'Langer Atem', 'Die Serie klingt langsamer ab.', 2, -1, 'e1', { halten: 0.2 }, 1.73, 0.62, 8, 1],
    ['e3', 'Echo', 'Manches zählt gleich doppelt.', 2, 1, 'e1', { echo: 0.02 }, 2.16, 0.62, 12, 2],
    ['e4', 'Flinke Finger', 'Übung macht den Kern stark.', 3, 0, 'e1', { kraft: 1.12 }, 3.0, 0.055, 0, 2],
    ['e5', 'Splitterjagd', 'Mehr Funkelsplitter flitzen vorbei.', 3, -1.6, 'e2', { funkel: 0.25 }, 2.88, 0.7, 6, 2],
    ['e6', 'Splitterglanz', 'Splitter sind mehr wert.', 4, -1.3, 'e5', { funkelWert: 0.3 }, 3.53, 0.78, 12, 2],
    ['e7', 'Perlenfischer', 'Ganze Schnüre bringen mehr.', 4, 1.2, 'e3', { perlenWert: 0.3 }, 4.25, 0.78, 12, 3],
    ['e8', 'Goldene Hand', 'Manches wird im Flug zu Gold.', 5, 0, 'e4', { gold: 0.01 }, 5.18, 0.78, 10, 4],
  ],
  [ // Ertrag
    ['m1', 'Reine Materie', 'Aus Masse wird mehr Materie.', 1, 0, 'ur', { materie: 1.15 }, 1.0, 0.05, 0, 1],
    ['m2', 'Verdichtung', 'Alles, was du einsaugst, wiegt mehr.', 2, -1, 'm1', { kraft: 1.12 }, 1.9, 0.065, 0, 1],
    ['m3', 'Feiner Filter', 'Nichts geht verloren.', 2, 1, 'm1', { materie: 1.15 }, 2.2, 0.045, 0, 2],
    ['m4', 'Zinsen', 'Gesparte Materie macht dich stärker.', 3, 0, 'm1', { spar: 0.01 }, 3.74, 0.94, 8, 3],
    ['m5', 'Schmelzofen', 'Hitze löst den letzten Rest.', 3, -1.6, 'm2', { materie: 1.15 }, 4.2, 0.04, 0, 4],
    ['m6', 'Kernfusion', 'Druck wird Kraft.', 4, 0.9, 'm3', { kraft: 1.12 }, 4.6, 0.05, 0, 4],
    ['m7', 'Goldader', 'Goldenes ist nun häufiger.', 4, -0.9, 'm5', { gold: 0.004, materie: 1.05 }, 6.77, 1.01, 10, 6],
    ['m8', 'Umwandlung', 'Kraft und Materie zugleich.', 5, 0, 'm6', { kraft: 1.08, materie: 1.07 }, 6.6, 0.03, 0, 6],
  ],
  [ // Ruhe
    ['r1', 'Sanftes Treiben', 'Auch ohne Finger kommt mehr herein.', 1, 0, 'ur', { afk: 0.01 }, 1.58, 0.7, 10, 1],
    ['r2', 'Traumsog', 'Im Schlaf wächst es sich gut.', 2, -1, 'r1', { materie: 1.05 }, 2.81, 0.78, 10, 2],
    ['r3', 'Innere Ruhe', 'Stille stärkt den Kern.', 2, 1, 'r1', { kraft: 1.1 }, 3.3, 0.04, 0, 2],
    ['r4', 'Nachtwind', 'Sternenstaub weht von allein heran.', 3, 0, 'r1', { afk: 0.01, kraft: 1.05 }, 4.97, 0.86, 10, 4],
    ['r5', 'Tiefschlaf', 'Lange Pausen lohnen sich.', 4, 0, 'r4', { materie: 1.12 }, 7.0, 0.025, 0, 6],
  ],
  [], [],
];
const WEGE: Skill[] = [
  { id: 'w1', name: 'Weg des Jägers', text: 'Für fleißige Finger: Einsaugen bringt viel mehr. Pro Run geht nur ein Weg.', br: 1, x: 0, y: 0, req: ['e4'], fx: { aktiv: 0.25, kraft: 1.2 }, lg: 5.69, g: 0.0, max: 1, stage: 4, weg: 'weg' },
  { id: 'w1a', name: 'Raubtier', text: 'Tempo und Serie des Jägers.', br: 1, x: 0, y: 0, req: ['w1'], fx: { serie: 0.12, speed: 0.03 }, lg: 6.34, g: 0.78, max: 8, stage: 5 },
  { id: 'w1b', name: 'Jagdfieber', text: 'Die Jagd wird immer besser.', br: 1, x: 0, y: 0, req: ['w1a'], fx: { kraft: 1.1 }, lg: 6.8, g: 0.03, max: 0, stage: 6 },
  { id: 'w2', name: 'Weg des Träumers', text: 'Für ruhige Tage: mehr Ertrag, auch wenn das Spiel zu ist. Pro Run geht nur ein Weg.', br: 3, x: 0, y: 0, req: ['r2'], fx: { afk: 0.15, materie: 1.3 }, lg: 5.69, g: 0.0, max: 1, stage: 4, weg: 'weg' },
  { id: 'w2a', name: 'Klarer Traum', text: 'Träume werden greifbar.', br: 3, x: 0, y: 0, req: ['w2'], fx: { materie: 1.05 }, lg: 6.34, g: 0.78, max: 8, stage: 5 },
  { id: 'w2b', name: 'Traumreich', text: 'Im Traum wächst auch die Kraft.', br: 3, x: 0, y: 0, req: ['w2a'], fx: { materie: 1.12 }, lg: 6.8, g: 0.03, max: 0, stage: 6 },
];
/** Zweige strahlenförmig um den Urfunken */
function build(): Skill[] {
  const out: Skill[] = [{ id: 'ur', name: 'Urfunke', text: 'Der Anfang von allem.', br: 2, x: 0, y: 0, req: [], fx: { kraft: 1.5 }, lg: 0.72, g: 0.0, max: 1, stage: 1 }];
  const place = (br: number, d: number, s: number): [number, number] => { const a = (br * 60 - 90 - 60) * Math.PI / 180, r = 40 + d * 104; return [Math.cos(a) * r - Math.sin(a) * s * 78, Math.sin(a) * r + Math.cos(a) * s * 78]; };
  B.forEach((rows, br) => { for (const [id, name, text, d, s, req, fx, lg, g, max, stage, weg] of rows) { const [x, y] = place(br, d, s); out.push({ id, name, text, br, x, y, req: req.split(' '), fx, lg, g: max === 0 ? rise(fx, g) : g, max, stage, ...(weg ? { weg } : {}) }); } });
  WEGE.forEach((w) => { const i = Number(w.id[1]), sub = w.id.length === 2 ? 0 : w.id[2] === 'a' ? 1 : 2; const [x, y] = place(w.br, [4, 5, 6][sub]!, i === 1 ? 2.6 : i === 2 ? 1.5 : -1.5); out.push({ ...w, x, y, g: w.max === 0 ? rise(w.fx, w.g) : w.g }); });
  return out;
}
export const SKILLS: Skill[] = build();
export const SKILL: Record<string, Skill> = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
