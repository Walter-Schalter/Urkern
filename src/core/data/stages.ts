import { Rng, hash } from '../rng';

/** Sorten aus echtem Gestein, siehe src/render/fels.ts */
export type Fels = 'splitt' | 'chondrit' | 'basalt' | 'eisen' | 'kruste' | 'schlacke' | 'riese' | 'gold' | 'nugget' | 'eis' | 'perle'
  | 'russ' | 'faser' | 'eisnadel' | 'pollen' | 'salz' | 'balle' | 'kiesel' | 'glas' | 'bernstein' | 'druse' | 'findling' | 'erz' | 'silber' | 'tuerkis' | 'regolith' | 'mondstein' | 'grauriese';
/** Himmelskörper, Gas und Galaxien, siehe src/render/schild.ts */
export type Schild = 'mond' | 'wueste' | 'erde' | 'ozean' | 'eiswelt' | 'glutwelt' | 'gasriese' | 'ringplanet' | 'zwergstern' | 'sonne' | 'rotstern' | 'blaustern'
  | 'scheibe' | 'puls' | 'loch' | 'haufen' | 'altgalaxie' | 'gaswolke' | 'saeule' | 'ringnebel' | 'sanduhr' | 'dunkelwolke' | 'galaxie' | 'ringgalaxie' | 'paar' | 'quasar' | 'netz' | 'blase' | 'falte' | 'linse' | 'tor' | 'nebel0' | 'nebel1' | 'nebel2' | 'keim'
  | 'orbital' | 'elektron' | 'helium' | 'photon' | 'quark' | 'trio' | 'gluon';
/** Moleküle aus einzelnen Atomen, siehe src/render/molekuel.ts */
export type Molekuel = 'ion' | 'salz' | 'klein' | 'kette' | 'ring' | 'fett' | 'dna' | 'kaefig';
/** Woraus ein Ding gezeichnet wird, genau eines von dreien */
export interface Stoff { fels?: Fels; schild?: Schild; mol?: Molekuel; /** eigene Farben für Schilde, sonst die der Sorte */ a?: string; b?: string }
export interface KindDef extends Stoff { name: string; /** Zweite Sorte derselben Größe, damit nicht alles gleich aussieht */ auch?: KindDef }

export type Rule = 'sog' | 'serie' | 'funkel' | 'welten' | 'schub' | 'bruch' | 'flut' | 'luft' | 'ereignis' | 'leben' | 'ring' | 'eruption' | 'helfer'
  | 'kette' | 'geburt' | 'strom' | 'linse' | 'portal';

export interface StageDef {
  id: number; name: string;
  /** Artikel für Texte: „ein Atom“ */
  art: string;
  /** log10 der nötigen Masse */
  lg: number;
  /** Hintergrund: tief, mittel, hell, Akzent */
  sky: [string, string, string, string];
  style: number;
  core: string; coreA: string; coreB: string; coreC: string;
  kinds: [KindDef, KindDef, KindDef];
  giant: KindDef;
  /** Farben für Einschlag, Rausch und Explosion: Staub oder Gas, Glut, hellster Punkt */
  wucht: [string, string, string];
  /** Krümel; ohne Angabe die Riesen der vorigen Stufe */
  krumen?: KindDef;
  rules: Rule[];
  neu: string; neuText: string;
  /** Grundton der Musik in Halbtönen relativ zu A2, Skala */
  key: number; scale: number;
}

const f = (name: string, fels: Fels): KindDef => ({ name, fels });
const s = (name: string, schild: Schild): KindDef => ({ name, schild });
const m = (name: string, mol: Molekuel): KindDef => ({ name, mol });
/** zwei Sorten derselben Größe */
const z = (x: KindDef, auch: KindDef): KindDef => ({ ...x, auch });

export const STAGES: StageDef[] = [
  {
    id: 0, name: 'Atom', art: 'ein', lg: 0, sky: ['#04121f', '#0a3a4e', '#1fb5a8', '#8dfff0'], style: 0,
    core: 'atom', coreA: '#c8d8dc', coreB: '#4f9aa8', coreC: '#bfe8f0', wucht: ['#3c5c68', '#48b4d4', '#dcf6ff'],
    kinds: [
      z(s('Quark', 'quark'), s('Gluon', 'gluon')),
      z(s('Elektron', 'elektron'), s('Photon', 'photon')),
      z(s('Quarktrio', 'trio'), s('Photonenblitz', 'photon')),
    ],
    giant: z(s('Wasserstoffatom', 'orbital'), s('Heliumatom', 'helium')),
    krumen: z(s('Kleine Welle', 'photon'), s('Flackern', 'gluon')),
    rules: ['sog'], neu: 'Sog', neuText: 'Zieh mit dem Finger. Kleines gehört dir.', key: 0, scale: 0,
  },
  {
    id: 1, name: 'Molekül', art: 'ein', lg: 2.73, sky: ['#120626', '#3a1266', '#8a3fd1', '#ffb3f5'], style: 1,
    core: 'molekuel', coreA: '#d8c8d8', coreB: '#7a5a90', coreC: '#d8c0e8', wucht: ['#54465e', '#a878d0', '#f2e2ff'],
    kinds: [
      z(m('Ion', 'ion'), m('Kochsalz', 'salz')),
      z(m('Kleines Molekül', 'klein'), m('Kettenstück', 'kette')),
      z(m('Kohlenstoffring', 'ring'), m('Fettbläschen', 'fett')),
    ],
    giant: z(m('Riesenmolekül', 'dna'), m('Käfigmolekül', 'kaefig')),
    rules: ['serie'], neu: 'Serie', neuText: 'Schnelles Einsaugen baut eine Serie auf und bringt mehr.', key: 3, scale: 0,
  },
  {
    id: 2, name: 'Staubkorn', art: 'ein', lg: 3.73, sky: ['#1a0f08', '#5a3416', '#d08a34', '#ffe9b0'], style: 2,
    core: 'staub', coreA: '#e0c8a0', coreB: '#8a5c38', coreC: '#f0dcb4', wucht: ['#6a5644', '#e08c40', '#ffe2b4'],
    kinds: [
      z(f('Rußflocke', 'russ'), f('Faser', 'faser')),
      z(f('Eisnadel', 'eisnadel'), f('Pollenkorn', 'pollen')),
      z(f('Goldstaub', 'nugget'), f('Salzkorn', 'salz')),
    ],
    giant: z(f('Staubballen', 'balle'), f('Rußballen', 'russ')),
    rules: ['funkel'], neu: 'Funkelsplitter', neuText: 'Sie flitzen davon, werden aber müde. Fang sie!', key: 5, scale: 1,
  },
  {
    id: 3, name: 'Kiesel', art: 'ein', lg: 4.35, sky: ['#1c0716', '#5e1a45', '#e0608a', '#ffd9c9'], style: 3,
    core: 'kiesel', coreA: '#e0c8bc', coreB: '#8a5c58', coreC: '#f4dccc', wucht: ['#76605a', '#e08858', '#ffe0cc'],
    kinds: [
      z(f('Sandkorn', 'kiesel'), f('Flusskiesel', 'findling')),
      z(f('Glasscherbe', 'glas'), f('Bergkristall', 'druse')),
      z(f('Bernstein', 'bernstein'), f('Geode', 'druse')),
    ],
    giant: z(f('Findling', 'findling'), f('Dunkler Findling', 'grauriese')),
    rules: ['welten'], neu: 'Perlenschnüre', neuText: 'Folge der Schnur. Wer alle Perlen erwischt, bekommt einen Schatz.', key: -2, scale: 0,
  },
  {
    id: 4, name: 'Meteorit', art: 'ein', lg: 4.83, sky: ['#07080b', '#2a1a14', '#a8603a', '#ffd9a8'], style: 4,
    core: 'meteorit', coreA: '#6b3a34', coreB: '#ff6a1e', coreC: '#ffe27a', wucht: ['#5c5048', '#ff8a38', '#ffd9a8'],
    kinds: [
      z(f('Glutsplitter', 'schlacke'), f('Steinsplitter', 'chondrit')),
      z(f('Eisenkorn', 'eisen'), f('Lavabrocken', 'basalt')),
      z(f('Schlackebrocken', 'schlacke'), f('Urgestein', 'chondrit')),
    ],
    giant: z(f('Gesteinsriese', 'riese'), f('Verkrusteter Riese', 'kruste')),
    krumen: f('Splitt', 'splitt'),
    rules: ['schub'], neu: 'Schub', neuText: 'Tipp doppelt und schieß nach vorn.', key: 2, scale: 2,
  },
  {
    id: 5, name: 'Asteroid', art: 'ein', lg: 5.31, sky: ['#0d0b12', '#3b2a2a', '#b5764a', '#ffe0b8'], style: 5,
    core: 'asteroid', coreA: '#c0a488', coreB: '#6a5648', coreC: '#e8d4bc', wucht: ['#6a6058', '#ff9048', '#ffdcb0'],
    kinds: [
      z(f('Erzbrocken', 'erz'), f('Goldklumpen', 'nugget')),
      z(f('Eisbrocken', 'eis'), f('Türkisknolle', 'tuerkis')),
      z(f('Kupferklumpen', 'erz'), f('Doppelbrocken', 'regolith')),
    ],
    giant: z(f('Felsriese', 'grauriese'), f('Zusammengeklebte Riesen', 'riese')),
    rules: ['bruch'], neu: 'Zerbrechen', neuText: 'Stups Größeres mehrmals an, dann zerfällt es in Beute.', key: -4, scale: 1,
  },
  {
    id: 6, name: 'Mond', art: 'ein', lg: 5.89, sky: ['#070a18', '#1d2850', '#7f93d8', '#f2f4ff'], style: 6,
    core: 'mond', coreA: '#d8dae0', coreB: '#6c7080', coreC: '#e4eaf4', wucht: ['#74747a', '#f09a60', '#f0f2ff'],
    kinds: [
      z(f('Kometenkern', 'eis'), f('Silberklumpen', 'silber')),
      z(f('Mondstein', 'mondstein'), f('Silbererz', 'silber')),
      z(f('Asteroid', 'regolith'), f('Mondgeode', 'druse')),
    ],
    giant: z(s('Zwergmond', 'mond'), f('Schutthaufen', 'grauriese')),
    rules: ['flut'], neu: 'Gezeiten', neuText: 'Beim Spielen rollt immer wieder eine Flut heran und trägt alles zu dir.', key: 0, scale: 0,
  },
  {
    id: 7, name: 'Gesteinsplanet', art: 'ein', lg: 6.79, sky: ['#03101f', '#0b3f5e', '#2fc79a', '#c6fff0'], style: 7,
    core: 'planet', coreA: '#a8c4d8', coreB: '#2f6a9c', coreC: '#d8ecf4', wucht: ['#6c7478', '#ff9450', '#ffe8cc'],
    kinds: [
      z(s('Mond', 'mond'), f('Eisbrocken', 'eis')),
      z(s('Wasserwelt', 'ozean'), f('Erzbrocken', 'erz')),
      z(s('Wüstenwelt', 'wueste'), s('Eismond', 'eiswelt')),
    ],
    giant: z(s('Zwergplanet', 'mond'), s('Wüstenplanet', 'wueste')),
    krumen: z(f('Mondsplitter', 'mondstein'), f('Eissplitter', 'eis')),
    rules: ['luft'], neu: 'Lufthülle', neuText: 'Doppelt tippen: Was du im Schub fängst, verglüht zur Sternschnuppe und zählt mehr.', key: 5, scale: 0,
  },
  {
    id: 8, name: 'Riesenplanet', art: 'ein', lg: 18, sky: ['#1a0a1e', '#6a2a4a', '#f0a05a', '#fff0c4'], style: 8,
    core: 'riese', coreA: '#e4c8a0', coreB: '#a06c48', coreC: '#f0e0c8', wucht: ['#86705c', '#ff9c58', '#ffecd0'],
    kinds: [
      z(s('Gesteinsplanet', 'erde'), s('Kleiner Ringplanet', 'ringplanet')),
      z(s('Eiswelt', 'eiswelt'), s('Ozeanwelt', 'ozean')),
      z(s('Glutwelt', 'glutwelt'), s('Sandwelt', 'wueste')),
    ],
    giant: z(s('Gasriese', 'gasriese'), s('Riese mit Ringen', 'ringplanet')),
    rules: ['ring'], neu: 'Eigener Ring', neuText: 'Dein Ring fängt ein, was ihn berührt.', key: -2, scale: 1,
  },
  {
    id: 9, name: 'Stern', art: 'ein', lg: 40, sky: ['#1a0600', '#7a2400', '#ff9a1e', '#fff6c8'], style: 9,
    core: 'stern', coreA: '#ffe0a0', coreB: '#f08030', coreC: '#fff0d0', wucht: ['#7c4826', '#ff8428', '#fff2c8'],
    kinds: [
      z(s('Ringwelt', 'ringplanet'), s('Wüstenwelt', 'wueste')),
      z(s('Brauner Zwerg', 'zwergstern'), s('Staubscheibe', 'scheibe')),
      z(s('Gasplanet', 'gasriese'), s('Glutwelt', 'glutwelt')),
    ],
    giant: z(s('Roter Zwerg', 'rotstern'), s('Riese mit Ringen', 'ringplanet')),
    rules: ['eruption'], neu: 'Eruption', neuText: 'Deine Serie lädt dich auf. Leuchtet der Knopf rechts, lass es strahlen. Er wartet auf dich.', key: 7, scale: 0,
  },
  {
    id: 10, name: 'Sonnensystem', art: 'ein', lg: 98, sky: ['#050818', '#1a2468', '#5a6cf0', '#ffe2a0'], style: 10,
    core: 'system', coreA: '#ffe4b0', coreB: '#e09048', coreC: '#fff0d8', wucht: ['#645e70', '#ffa058', '#fff2d8'],
    kinds: [
      z(s('Weißer Zwerg', 'blaustern'), s('Neutronenstern', 'puls')),
      z(s('Roter Stern', 'rotstern'), s('Staubscheibe', 'scheibe')),
      z(s('Blauer Stern', 'blaustern'), s('Gelber Stern', 'sonne')),
    ],
    giant: z(s('Roter Riese', 'rotstern'), s('Blauer Riese', 'blaustern')),
    rules: ['helfer'], neu: 'Eigene Planeten', neuText: 'Deine Planeten sammeln mit.', key: 3, scale: 2,
  },
  {
    id: 11, name: 'Sternhaufen', art: 'ein', lg: 175, sky: ['#02061a', '#0c2a6e', '#38b6ff', '#ffffff'], style: 11,
    core: 'haufen', coreA: '#e8f0ff', coreB: '#6488c8', coreC: '#ffe4bc', wucht: ['#44547a', '#7aa4f4', '#f4f8ff'],
    kinds: [
      z(s('Gelber Stern', 'sonne'), s('Einzelstern', 'blaustern')),
      z(s('Sternsystem', 'scheibe'), s('Kleiner Haufen', 'haufen')),
      z(s('Pulsar', 'puls'), s('Schwarzes Loch', 'loch')),
    ],
    giant: z(s('Kugelhaufen', 'haufen'), s('Roter Überriese', 'rotstern')),
    rules: ['kette'], neu: 'Farbketten', neuText: 'Viermal dieselbe Farbe, und alles Gleichfarbige folgt.', key: -5, scale: 0,
  },
  {
    id: 12, name: 'Nebel', art: 'ein', lg: 300, sky: ['#14021e', '#5a0f6e', '#ff4fa8', '#7fffe6'], style: 12,
    core: 'nebel', coreA: '#f0b8a8', coreB: '#8a4458', coreC: '#b8dcd8', wucht: ['#6c4852', '#e87880', '#ffe8e0'],
    kinds: [
      z(s('Sternenschar', 'haufen'), s('Junger Stern', 'blaustern')),
      z(s('Gaswolke', 'gaswolke'), s('Gassäule', 'saeule')),
      z(s('Stundenglasnebel', 'sanduhr'), s('Ringnebel', 'ringnebel')),
    ],
    giant: z(s('Dunkelwolke', 'dunkelwolke'), s('Dunkle Säule', 'saeule')),
    rules: ['geburt'], neu: 'Sterngeburten', neuText: 'Hinter dir entstehen neue Sterne.', key: 1, scale: 1,
  },
  {
    id: 13, name: 'Galaxie', art: 'eine', lg: 560, sky: ['#03030f', '#1e1454', '#7a5cff', '#ffd9f0'], style: 13,
    core: 'galaxie', coreA: '#ffe4c4', coreB: '#7c8cd0', coreC: '#d8e0ff', wucht: ['#504e74', '#9490ec', '#fff0e0'],
    kinds: [
      z(s('Leuchtnebel', 'gaswolke'), s('Stundenglasnebel', 'sanduhr')),
      z(s('Zwerggalaxie', 'galaxie'), s('Kugelhaufen', 'haufen')),
      z(s('Ringnebel', 'ringnebel'), s('Schwarzes Loch', 'loch')),
    ],
    giant: z(s('Balkengalaxie', 'galaxie'), s('Alte Galaxie', 'altgalaxie')),
    rules: ['strom'], neu: 'Spiralströmung', neuText: 'Die Arme tragen dich. Schwimm mit.', key: -3, scale: 0,
  },
  {
    id: 14, name: 'Galaxienhaufen', art: 'ein', lg: 950, sky: ['#02080a', '#06403c', '#1fe0a8', '#e8ffb0'], style: 14,
    core: 'netz', coreA: '#f0e0c8', coreB: '#4c8488', coreC: '#cce4e0', wucht: ['#3c585e', '#68b4ac', '#fff2dc'],
    kinds: [
      z(s('Spiralgalaxie', 'galaxie'), s('Ringgalaxie', 'ringgalaxie')),
      z(s('Alte Galaxie', 'altgalaxie'), s('Verschmelzung', 'paar')),
      z(s('Quasar', 'quasar'), s('Riesiges Loch', 'loch')),
    ],
    giant: z(s('Galaxiengruppe', 'netz'), s('Riesengalaxie', 'galaxie')),
    rules: ['linse'], neu: 'Gravitationslinsen', neuText: 'Was durch sie hindurch leuchtet, zählt doppelt.', key: 4, scale: 2,
  },
  {
    id: 15, name: 'Multigalaxie', art: 'eine', lg: 1700, sky: ['#0a0214', '#3a0a5a', '#c04aff', '#fff0a8'], style: 15,
    core: 'multi', coreA: '#f0e4f4', coreB: '#7c5ca0', coreC: '#e0d4f0', wucht: ['#544468', '#a880dc', '#faeeff'],
    kinds: [
      z(s('Galaxienfaden', 'netz'), s('Galaxie', 'galaxie')),
      z(s('Haufenkern', 'altgalaxie'), s('Gefaltete Zeit', 'falte')),
      z(s('Taschenuniversum', 'blase'), s('Tor im Nichts', 'tor')),
    ],
    giant: z(s('Fremdes Universum', 'blase'), s('Riesenfalte', 'falte')),
    rules: ['portal'], neu: 'Portale', neuText: 'Jedes Portal führt kurz an einen Ort mit eigenen Regeln.', key: 0, scale: 0,
  },
];

const A1 = ['Über', 'Traum', 'Spiegel', 'Klang', 'Licht', 'Schatten', 'Zeit', 'Kristall', 'Ur', 'Ewig', 'Glut', 'Tiefen', 'Farb', 'Wunder', 'Schwebe', 'Silber'];
const A2 = ['kosmos', 'schaum', 'geflecht', 'garten', 'ozean', 'krone', 'spirale', 'archipel', 'kathedrale', 'blüte', 'labyrinth', 'gewölbe'];
const ART: Record<string, string> = { kosmos: 'ein', schaum: 'ein', geflecht: 'ein', garten: 'ein', ozean: 'ein', krone: 'eine', spirale: 'eine', archipel: 'ein', kathedrale: 'eine', 'blüte': 'eine', labyrinth: 'ein', 'gewölbe': 'ein' };
export const RULE_POOL: Rule[] = ['ring', 'eruption', 'helfer', 'kette', 'geburt', 'strom', 'linse', 'portal'];
export const RULE_NAME: Record<Rule, string> = {
  sog: 'Sog', serie: 'Serie', funkel: 'Splitterregen', welten: 'Weltkeime', schub: 'Schub', bruch: 'Zerbrechen', flut: 'Gezeiten', luft: 'Lufthülle', ereignis: 'Ereignisse', leben: 'Bewohner',
  ring: 'Doppelring', eruption: 'Daueraufladung', helfer: 'Begleiter', kette: 'Farbketten', geburt: 'Geburtenflut', strom: 'Strömung', linse: 'Linsenfeld', portal: 'Portale',
};

const hsl = (h: number, s: number, l: number): string => {
  h = ((h % 360) + 360) % 360; const a = s * Math.min(l, 1 - l);
  const f = (n: number) => { const q = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(q - 3, 9 - q, 1)))).toString(16).padStart(2, '0'); };
  return `#${f(0)}${f(8)}${f(4)}`;
};

/** Abstand der endlosen Stufen in log10 Masse */
export const ENDLESS_STEP = 60;
const cache = new Map<number, StageDef>();
/** Stufe nach Nummer; ab 16 endlos erzeugt */
export function stage(n: number): StageDef {
  if (n < STAGES.length) return STAGES[Math.max(0, n)]!;
  const c = cache.get(n);
  if (c) return c;
  const last = STAGES[STAGES.length - 1]!;
  const j = n - STAGES.length;
  const g = new Rng(hash('stufe' + n));
  // teilerfremde Schritte: Namen wiederholen sich erst nach 192 Stufen
  const w2 = A2[(j * 5) % 12]!;
  const w1 = A1[(j * 7 + Math.floor(j / 48) * 3) % 16]!;
  const cyc = Math.floor(j / 192);
  const h = (j * 137.5 + 200) % 360;
  const h2 = h + g.range(70, 170);
  const paar: Schild[] = ['blase', 'galaxie', 'netz', 'haufen', 'falte', 'loch', 'blaustern', 'gasriese', 'saeule', 'ringnebel', 'puls', 'sanduhr', 'quasar', 'ringgalaxie', 'altgalaxie', 'dunkelwolke', 'gaswolke'];
  // gedämpft und nah beieinander: jede endlose Stufe hat ihren eigenen Farbton, keine ist grell
  const mk1 = (name: string, i: number, d = 0): KindDef => ({ name, schild: paar[(j * 3 + i * 5) % paar.length]!, a: hsl(h2 + i * 22 + d, 0.62, 0.78), b: hsl(h + i * 18 + d, 0.42, 0.42) });
  const mk = (nm: string, i: number): KindDef => z(mk1(nm, i), mk1(nm, i + 3, 40));
  const r1 = RULE_POOL[(j * 3) % 8]!, r2 = RULE_POOL[(j * 3 + 1 + (Math.floor(j / 8) % 6)) % 8]!;
  const st: StageDef = {
    id: n, name: w1 + w2 + (cyc ? ' ' + (cyc + 1) : ''), art: ART[w2]!, lg: last.lg + (j + 1) * ENDLESS_STEP,
    sky: [hsl(h, 0.7, 0.05), hsl(h + 15, 0.65, 0.22), hsl(h2, 0.8, 0.58), hsl(h2 + 40, 1, 0.86)], style: (j * 5 + 3) % 16,
    core: 'endlos', coreA: hsl(h2, 0.6, 0.84), coreB: hsl(h, 0.45, 0.52), coreC: hsl(h2 + 40, 0.55, 0.86), wucht: [hsl(h, 0.25, 0.34), hsl(h2, 0.7, 0.64), hsl(h2, 0.7, 0.93)],
    kinds: [mk(w1 + 'splitter', 0), mk(w1 + 'knospe', 1), mk(w1 + 'kugel', 2)],
    giant: mk1(w1 + 'riese', 6),
    rules: [r1, r2], neu: RULE_NAME[r1] + ' + ' + RULE_NAME[r2], neuText: 'Hier gelten zwei Regeln zugleich und doppelt so stark.', key: g.int(12) - 6, scale: g.int(3),
  };
  cache.set(n, st);
  return st;
}
/** Stufe zur Masse (log10) */
export function stageAt(lgMass: number): number {
  const last = STAGES[STAGES.length - 1]!;
  if (lgMass >= last.lg) return STAGES.length - 1 + Math.floor((lgMass - last.lg) / ENDLESS_STEP + 1e-9);
  let s = 0;
  while (s + 1 < STAGES.length && STAGES[s + 1]!.lg <= lgMass) s++;
  return s;
}
/** Fortschritt innerhalb der Stufe 0..1 */
export function stageProgress(lgMass: number, s: number): number {
  const a = stage(s).lg, b = stage(s + 1).lg;
  return Math.max(0, Math.min(1, (lgMass - a) / (b - a)));
}
