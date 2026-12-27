import { Rng, hash } from '../rng';

export type Geo = 'ball' | 'blob' | 'shard' | 'crystal' | 'ring' | 'atom' | 'molekel' | 'flake' | 'pebble' | 'rock' | 'metal'
  | 'moon' | 'planet' | 'ringed' | 'star' | 'system' | 'cluster' | 'cloud' | 'spiral' | 'web' | 'bubble'
  | 'krater' | 'eis' | 'tropfen' | 'erz' | 'insel' | 'schale' | 'huelle';
/** Oberflächenmuster der Dinge */
export type Pat = 'glatt' | 'wirbel' | 'band' | 'fleck' | 'riss' | 'krater' | 'facette' | 'land' | 'plasma' | 'punkte'
  | 'mond' | 'eis' | 'wasser' | 'metall' | 'insel' | 'schale' | 'gelaende';

export interface KindDef { name: string; geo: Geo; pat: Pat; a: string; b: string; glow: number;
  /** Zweite Sorte derselben Größe, damit nicht alles gleich aussieht */
  auch?: KindDef }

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
  /** Krümel; ohne Angabe die Riesen der vorigen Stufe */
  krumen?: KindDef;
  rules: Rule[];
  neu: string; neuText: string;
  /** Grundton der Musik in Halbtönen relativ zu A2, Skala */
  key: number; scale: number;
}

const k = (name: string, geo: Geo, pat: Pat, a: string, b: string, glow = 0.5): KindDef => ({ name, geo, pat, a, b, glow });

export const STAGES: StageDef[] = [
  {
    id: 0, name: 'Atom', art: 'ein', lg: 0, sky: ['#04121f', '#0a3a4e', '#1fb5a8', '#8dfff0'], style: 0,
    core: 'atom', coreA: '#ff7bd0', coreB: '#58f0ff', coreC: '#fff2a8',
    kinds: [k('Quark', 'ball', 'wirbel', '#ff8fd8', '#7a2cff', 0.9), k('Elektron', 'ring', 'plasma', '#7ffcff', '#1c6dff', 1), k('Photonenknäuel', 'blob', 'wirbel', '#fff3a0', '#ff8a3c', 0.9)],
    giant: k('Wasserstoffatom', 'atom', 'wirbel', '#4fe0d8', '#17509a', 0.4),
    rules: ['sog'], neu: 'Sog', neuText: 'Zieh mit dem Finger. Kleines gehört dir.', key: 0, scale: 0,
  },
  {
    id: 1, name: 'Molekül', art: 'ein', lg: 2.73, sky: ['#120626', '#3a1266', '#8a3fd1', '#ffb3f5'], style: 1,
    core: 'molekuel', coreA: '#ff9a5c', coreB: '#a06bff', coreC: '#6fffd0',
    kinds: [k('Ion', 'ball', 'punkte', '#ffb86b', '#e0387a', 0.8), k('Doppelbindung', 'molekel', 'band', '#9dffcf', '#2a8fd6', 0.6), k('Kohlenstoffring', 'ring', 'facette', '#d9b3ff', '#5b2bd9', 0.7)],
    giant: k('Riesenmolekül', 'molekel', 'fleck', '#8a62e8', '#35187a', 0.25),
    rules: ['serie'], neu: 'Serie', neuText: 'Schnelles Einsaugen baut eine Serie auf und bringt mehr.', key: 3, scale: 0,
  },
  {
    id: 2, name: 'Staubkorn', art: 'ein', lg: 3.82, sky: ['#1a0f08', '#5a3416', '#d08a34', '#ffe9b0'], style: 2,
    core: 'staub', coreA: '#ffd98a', coreB: '#b8481c', coreC: '#fff0c0',
    kinds: [k('Rußflocke', 'flake', 'fleck', '#b98cff', '#4a2a6a', 0.35), k('Eisnadel', 'shard', 'facette', '#d6fbff', '#58a6ff', 0.8), k('Goldstaub', 'crystal', 'facette', '#ffe27a', '#ff8a2a', 0.8)],
    giant: k('Staubballen', 'blob', 'fleck', '#a8703a', '#3c2110', 0.2),
    rules: ['funkel'], neu: 'Funkelsplitter', neuText: 'Sie flitzen davon, werden aber müde. Fang sie!', key: 5, scale: 1,
  },
  {
    id: 3, name: 'Kiesel', art: 'ein', lg: 4.52, sky: ['#1c0716', '#5e1a45', '#e0608a', '#ffd9c9'], style: 3,
    core: 'kiesel', coreA: '#ffb3a1', coreB: '#c25a9a', coreC: '#fff0dc',
    kinds: [k('Sandperle', 'pebble', 'band', '#ffd0a8', '#d8577f', 0.4), k('Glasscherbe', 'shard', 'facette', '#a8ffe9', '#3a9bd8', 0.8), k('Bernstein', 'pebble', 'wirbel', '#ffc14d', '#b8431c', 0.6)],
    giant: k('Findling', 'rock', 'band', '#8d4a70', '#33122e', 0.15),
    rules: ['welten'], neu: 'Perlenschnüre', neuText: 'Folge der Schnur. Wer alle Perlen erwischt, bekommt einen Schatz.', key: -2, scale: 0,
  },
  {
    id: 4, name: 'Meteorit', art: 'ein', lg: 5.08, sky: ['#170405', '#5c1410', '#e8511e', '#ffd07a'], style: 4,
    core: 'meteorit', coreA: '#6b3a34', coreB: '#ff6a1e', coreC: '#ffe27a',
    kinds: [k('Glutfunke', 'ball', 'plasma', '#ffe08a', '#ff4a1a', 1), k('Eisenkorn', 'metal', 'facette', '#d3dbe6', '#6a5a8a', 0.4), k('Schlackebrocken', 'rock', 'riss', '#7a4a42', '#ff7a2a', 0.5)],
    giant: k('Glutklotz', 'rock', 'riss', '#4a1c1c', '#c2401a', 0.25),
    rules: ['schub'], neu: 'Schub', neuText: 'Tipp doppelt und schieß nach vorn.', key: 2, scale: 2,
  },
  {
    id: 5, name: 'Asteroid', art: 'ein', lg: 5.54, sky: ['#0d0b12', '#3b2a2a', '#b5764a', '#ffe0b8'], style: 5,
    core: 'asteroid', coreA: '#b08a6a', coreB: '#5a3f4f', coreC: '#6ff5e0',
    kinds: [k('Erzkugel', 'metal', 'fleck', '#ffb47a', '#7a4632', 0.4), k('Eisbrocken', 'crystal', 'facette', '#c8f4ff', '#4a86d8', 0.7), k('Kupferklumpen', 'rock', 'krater', '#e08a5a', '#5a2c2a', 0.35)],
    giant: k('Felsriese', 'rock', 'krater', '#6d5148', '#241a22', 0.12),
    rules: ['bruch'], neu: 'Zerbrechen', neuText: 'Stups Größeres mehrmals an, dann zerfällt es in Beute.', key: -4, scale: 1,
  },
  {
    id: 6, name: 'Mond', art: 'ein', lg: 6.02, sky: ['#070a18', '#1d2850', '#7f93d8', '#f2f4ff'], style: 6,
    core: 'mond', coreA: '#e8ecff', coreB: '#8b93c8', coreC: '#cfe8ff',
    kinds: [k('Kometenkern', 'crystal', 'facette', '#e8fbff', '#6fa8ff', 0.9), k('Mondstein', 'pebble', 'krater', '#d5d9f0', '#6a70a8', 0.35), k('Asteroid', 'rock', 'krater', '#a89cb8', '#3f3a5c', 0.25)],
    giant: k('Zwergmond', 'moon', 'krater', '#6f78ab', '#1f2447', 0.18),
    rules: ['flut'], neu: 'Gezeiten', neuText: 'Beim Spielen rollt immer wieder eine Flut heran und trägt alles zu dir.', key: 0, scale: 0,
  },
  {
    id: 7, name: 'Gesteinsplanet', art: 'ein', lg: 6.52, sky: ['#03101f', '#0b3f5e', '#2fc79a', '#c6fff0'], style: 7,
    core: 'planet', coreA: '#3fd07a', coreB: '#1f6fe0', coreC: '#fff3d0',
    kinds: [
      { ...k('Mond', 'krater', 'mond', '#ffd9bd', '#8a6fa8', 0.05), auch: k('Eisbrocken', 'eis', 'eis', '#e6fdff', '#4aa8f0', 0.25) },
      { ...k('Wassertropfen', 'tropfen', 'wasser', '#8ff4ff', '#1556d8', 0.2), auch: k('Erzbrocken', 'erz', 'metall', '#ffd9a8', '#7a4a3c', 0.05) },
      { ...k('Schwebeinsel', 'insel', 'insel', '#8fe85a', '#8a5a48', 0.05), auch: k('Zerbrochener Mond', 'schale', 'schale', '#e6b094', '#73486e', 0.05) },
    ],
    giant: { ...k('Zwergplanet', 'krater', 'mond', '#c98f74', '#4d2f52', 0), auch: k('Wüstenplanet', 'huelle', 'gelaende', '#e8b06a', '#27507a', 0) },
    krumen: { ...k('Mondsplitter', 'rock', 'krater', '#ffc9a0', '#7a5a92', 0.1), auch: k('Eissplitter', 'shard', 'eis', '#e6fdff', '#4aa8f0', 0.5) },
    rules: ['luft'], neu: 'Lufthülle', neuText: 'Doppelt tippen: Was du im Schub fängst, verglüht zur Sternschnuppe und zählt mehr.', key: 5, scale: 0,
  },
  {
    id: 8, name: 'Riesenplanet', art: 'ein', lg: 8, sky: ['#1a0a1e', '#6a2a4a', '#f0a05a', '#fff0c4'], style: 8,
    core: 'riese', coreA: '#ffcf8a', coreB: '#d8627a', coreC: '#fff4da',
    kinds: [k('Planetenkeim', 'planet', 'land', '#6fe0a0', '#2456b8', 0.4), k('Eiswelt', 'planet', 'wirbel', '#dff8ff', '#6a9cf0', 0.5), k('Glutwelt', 'planet', 'riss', '#5a2a2a', '#ff7a30', 0.6)],
    giant: k('Gasriese', 'ringed', 'band', '#a85a5c', '#3c1a3c', 0.2),
    rules: ['ring'], neu: 'Eigener Ring', neuText: 'Dein Ring fängt ein, was ihn berührt.', key: -2, scale: 1,
  },
  {
    id: 9, name: 'Stern', art: 'ein', lg: 12, sky: ['#1a0600', '#7a2400', '#ff9a1e', '#fff6c8'], style: 9,
    core: 'stern', coreA: '#fff3b0', coreB: '#ff7a1a', coreC: '#ffffff',
    kinds: [k('Ringwelt', 'ringed', 'band', '#ffd79a', '#c0507a', 0.4), k('Brauner Zwerg', 'star', 'plasma', '#c26a3a', '#4a1430', 0.5), k('Gasball', 'ball', 'band', '#9fe8ff', '#3a5fd8', 0.5)],
    giant: k('Roter Zwerg', 'star', 'plasma', '#c0361e', '#4a0a18', 0.35),
    rules: ['eruption'], neu: 'Eruption', neuText: 'Deine Serie lädt dich auf. Leuchtet der Knopf rechts, lass es strahlen. Er wartet auf dich.', key: 7, scale: 0,
  },
  {
    id: 10, name: 'Sonnensystem', art: 'ein', lg: 24, sky: ['#050818', '#1a2468', '#5a6cf0', '#ffe2a0'], style: 10,
    core: 'system', coreA: '#ffe28a', coreB: '#ff9440', coreC: '#7fd0ff',
    kinds: [k('Weißer Zwerg', 'star', 'plasma', '#ffffff', '#8ab8ff', 1), k('Roter Stern', 'star', 'plasma', '#ffb07a', '#e0301a', 0.9), k('Blauer Stern', 'star', 'plasma', '#c8f0ff', '#2a6aff', 1)],
    giant: k('Fremdes System', 'system', 'plasma', '#8a6a2a', '#2a2a6a', 0.35),
    rules: ['helfer'], neu: 'Eigene Planeten', neuText: 'Deine Planeten sammeln mit.', key: 3, scale: 2,
  },
  {
    id: 11, name: 'Sternhaufen', art: 'ein', lg: 34, sky: ['#02061a', '#0c2a6e', '#38b6ff', '#ffffff'], style: 11,
    core: 'haufen', coreA: '#ffffff', coreB: '#5ac8ff', coreC: '#ffd88a',
    kinds: [k('Doppelstern', 'molekel', 'plasma', '#fff0b0', '#ff8a4a', 1), k('Sternsystem', 'system', 'plasma', '#ffe08a', '#6a8aff', 0.8), k('Pulsar', 'crystal', 'plasma', '#d0f4ff', '#4a6aff', 1)],
    giant: k('Kugelhaufen', 'cluster', 'punkte', '#3a5aa8', '#101c4a', 0.4),
    rules: ['kette'], neu: 'Farbketten', neuText: 'Viermal dieselbe Farbe, und alles Gleichfarbige folgt.', key: -5, scale: 0,
  },
  {
    id: 12, name: 'Nebel', art: 'ein', lg: 48, sky: ['#14021e', '#5a0f6e', '#ff4fa8', '#7fffe6'], style: 12,
    core: 'nebel', coreA: '#ff7ac8', coreB: '#6a4bff', coreC: '#8affea',
    kinds: [k('Sternenschar', 'cluster', 'punkte', '#fff4c0', '#ff9a5a', 1), k('Gaswolke', 'cloud', 'wirbel', '#8affea', '#3a6af0', 0.7), k('Farbschleier', 'cloud', 'wirbel', '#ff9ae0', '#8a2be0', 0.7)],
    giant: k('Dunkelwolke', 'cloud', 'wirbel', '#5a2a7a', '#1a0a3a', 0.25),
    rules: ['geburt'], neu: 'Sterngeburten', neuText: 'Hinter dir entstehen neue Sterne.', key: 1, scale: 1,
  },
  {
    id: 13, name: 'Galaxie', art: 'eine', lg: 66, sky: ['#03030f', '#1e1454', '#7a5cff', '#ffd9f0'], style: 13,
    core: 'galaxie', coreA: '#fff0d0', coreB: '#8a6aff', coreC: '#6fe0ff',
    kinds: [k('Leuchtnebel', 'cloud', 'wirbel', '#ffa0d0', '#6a3aff', 0.8), k('Zwerggalaxie', 'spiral', 'punkte', '#ffe8c0', '#7a7aff', 0.9), k('Ringnebel', 'ring', 'wirbel', '#8affd8', '#3a7aff', 0.9)],
    giant: k('Balkengalaxie', 'spiral', 'punkte', '#5a4aa0', '#1a1440', 0.4),
    rules: ['strom'], neu: 'Spiralströmung', neuText: 'Die Arme tragen dich. Schwimm mit.', key: -3, scale: 0,
  },
  {
    id: 14, name: 'Galaxienhaufen', art: 'ein', lg: 88, sky: ['#02080a', '#06403c', '#1fe0a8', '#e8ffb0'], style: 14,
    core: 'netz', coreA: '#eaffc0', coreB: '#1fd8a0', coreC: '#ff9ad8',
    kinds: [k('Spiralgalaxie', 'spiral', 'punkte', '#fff4d0', '#6a8aff', 1), k('Ellipse', 'cluster', 'punkte', '#ffd8a0', '#ff7a6a', 0.9), k('Quasar', 'star', 'plasma', '#ffffff', '#a05aff', 1)],
    giant: k('Galaxiengruppe', 'web', 'punkte', '#2a7a6a', '#0a2a30', 0.35),
    rules: ['linse'], neu: 'Gravitationslinsen', neuText: 'Was durch sie hindurch leuchtet, zählt doppelt.', key: 4, scale: 2,
  },
  {
    id: 15, name: 'Multigalaxie', art: 'eine', lg: 115, sky: ['#0a0214', '#3a0a5a', '#c04aff', '#fff0a8'], style: 15,
    core: 'multi', coreA: '#ffffff', coreB: '#d06aff', coreC: '#6affea',
    kinds: [k('Galaxienfaden', 'web', 'punkte', '#c0ffe8', '#2a9ad0', 0.9), k('Haufenkern', 'cluster', 'punkte', '#fff0c0', '#ff6ad0', 1), k('Taschenuniversum', 'bubble', 'wirbel', '#e0c0ff', '#5a3aff', 0.9)],
    giant: k('Fremdes Universum', 'bubble', 'wirbel', '#6a3a9a', '#1a0a3a', 0.4),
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
export const ENDLESS_STEP = 30;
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
  const geos: Geo[] = ['bubble', 'spiral', 'web', 'cluster', 'crystal', 'cloud', 'star', 'ringed', 'system', 'atom', 'flake'];
  const pats: Pat[] = ['wirbel', 'punkte', 'facette', 'plasma', 'band', 'fleck'];
  const mk = (nm: string, i: number): KindDef => k(nm, geos[(j * 3 + i * 4) % geos.length]!, g.pick(pats), hsl(h2 + i * 50, 0.9, 0.78), hsl(h + i * 40, 0.8, 0.5), 0.9);
  const r1 = RULE_POOL[(j * 3) % 8]!, r2 = RULE_POOL[(j * 3 + 1 + (Math.floor(j / 8) % 6)) % 8]!;
  const prev = stage(n - 1);
  const s: StageDef = {
    id: n, name: w1 + w2 + (cyc ? ' ' + (cyc + 1) : ''), art: ART[w2]!, lg: last.lg + (j + 1) * ENDLESS_STEP,
    sky: [hsl(h, 0.7, 0.05), hsl(h + 15, 0.65, 0.22), hsl(h2, 0.8, 0.58), hsl(h2 + 40, 1, 0.86)], style: (j * 5 + 3) % 16,
    core: 'endlos', coreA: hsl(h2, 0.95, 0.82), coreB: hsl(h, 0.85, 0.6), coreC: hsl(h2 + 120, 0.95, 0.8),
    kinds: [mk(w1 + 'splitter', 0), mk(w1 + 'knospe', 1), mk(w1 + 'kugel', 2)],
    giant: { ...prev.giant, name: w1 + 'riese', geo: geos[(j * 3 + 5) % geos.length]!, a: hsl(h2, 0.5, 0.42), b: hsl(h, 0.6, 0.16), glow: 0.3 },
    rules: [r1, r2], neu: RULE_NAME[r1] + ' + ' + RULE_NAME[r2], neuText: 'Hier gelten zwei Regeln zugleich und doppelt so stark.', key: g.int(12) - 6, scale: g.int(3),
  };
  cache.set(n, s);
  return s;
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
