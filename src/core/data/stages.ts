import { Rng, hash } from '../rng';

export type Geo = 'ball' | 'blob' | 'shard' | 'crystal' | 'ring' | 'atom' | 'molekel' | 'flake' | 'pebble' | 'rock' | 'metal'
  | 'moon' | 'planet' | 'ringed' | 'star' | 'system' | 'cluster' | 'cloud' | 'spiral' | 'web' | 'bubble'
  | 'krater' | 'eis' | 'tropfen' | 'erz' | 'insel' | 'schale' | 'huelle'
  | 'welle' | 'knoten' | 'helix' | 'gitter' | 'sechseck' | 'faser' | 'pollen' | 'ammonit' | 'turm' | 'geode' | 'doppel' | 'scheibe' | 'puls' | 'loch' | 'saeule' | 'sanduhr' | 'tesserakt';
/** Oberflächenmuster der Dinge */
export type Pat = 'glatt' | 'wirbel' | 'band' | 'fleck' | 'riss' | 'krater' | 'facette' | 'land' | 'plasma' | 'punkte'
  | 'mond' | 'eis' | 'wasser' | 'metall' | 'insel' | 'schale' | 'gelaende'
  | 'quark' | 'hof' | 'geode' | 'stern' | 'strahl' | 'nebel' | 'galaxie' | 'staubring' | 'loch' | 'kosmos';

/** Sorten aus echtem Gestein, siehe src/render/fels.ts */
export type Fels = 'splitt' | 'chondrit' | 'basalt' | 'eisen' | 'kruste' | 'schlacke' | 'riese' | 'gold' | 'nugget' | 'eis' | 'perle';
export interface KindDef { name: string; geo: Geo; pat: Pat; a: string; b: string; glow: number;
  /** Zweite Sorte derselben Größe, damit nicht alles gleich aussieht */
  auch?: KindDef;
  /** gezeichnet als echtes Gestein statt mit geo und pat; a und b färben dann nur noch Funken */
  fels?: Fels }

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
  /** Realistischer Ort: echtes Gestein, hartes Licht, Bewegung mit Gewicht statt Gummi */
  echt?: boolean;
  /** Krümel; ohne Angabe die Riesen der vorigen Stufe */
  krumen?: KindDef;
  rules: Rule[];
  neu: string; neuText: string;
  /** Grundton der Musik in Halbtönen relativ zu A2, Skala */
  key: number; scale: number;
}

const k = (name: string, geo: Geo, pat: Pat, a: string, b: string, glow = 0.5): KindDef => ({ name, geo, pat, a, b, glow });
const f = (name: string, fels: Fels, a: string, b: string, geo: Geo = 'rock'): KindDef => ({ name, geo, pat: 'krater', a, b, glow: 0, fels });
/** zwei Sorten derselben Größe */
const z = (x: KindDef, auch: KindDef): KindDef => ({ ...x, auch });

export const STAGES: StageDef[] = [
  {
    id: 0, name: 'Atom', art: 'ein', lg: 0, sky: ['#04121f', '#0a3a4e', '#1fb5a8', '#8dfff0'], style: 0,
    core: 'atom', coreA: '#ff7bd0', coreB: '#58f0ff', coreC: '#fff2a8',
    kinds: [
      z(k('Quark', 'ball', 'quark', '#ff8fd8', '#6a24d8', 0.1), k('Gluon', 'knoten', 'plasma', '#a8ffc8', '#0f9a7a', 0.2)),
      z(k('Elektron', 'ring', 'plasma', '#8ff4ff', '#1c5cf0', 0.4), k('Photon', 'welle', 'plasma', '#fff0a0', '#ff8a3c', 0.4)),
      z(k('Quarktrio', 'molekel', 'quark', '#ffb07a', '#c02a7a', 0.1), k('Photonenknäuel', 'blob', 'hof', '#fff0a0', '#e0702a', 0.2)),
    ],
    giant: z(k('Wasserstoffatom', 'atom', 'hof', '#58d8d8', '#17509a', 0.05), k('Heliumatom', 'atom', 'quark', '#b08af0', '#3a2090', 0.05)),
    krumen: z(k('Flackern', 'ball', 'plasma', '#b8fff0', '#2a9ad0', 0.5), k('Kleine Welle', 'welle', 'plasma', '#ffd0f0', '#c04ad0', 0.5)),
    rules: ['sog'], neu: 'Sog', neuText: 'Zieh mit dem Finger. Kleines gehört dir.', key: 0, scale: 0,
  },
  {
    id: 1, name: 'Molekül', art: 'ein', lg: 2.73, sky: ['#120626', '#3a1266', '#8a3fd1', '#ffb3f5'], style: 1,
    core: 'molekuel', coreA: '#ff9a5c', coreB: '#a06bff', coreC: '#6fffd0',
    kinds: [
      z(k('Ion', 'ball', 'hof', '#ffb86b', '#d0307a', 0.1), k('Salzgitter', 'gitter', 'hof', '#d8f4ff', '#5a7af0', 0.1)),
      z(k('Doppelbindung', 'molekel', 'hof', '#9dffcf', '#2a7fd6', 0.1), k('Kettenstück', 'helix', 'band', '#ffd08a', '#e0508a', 0.15)),
      z(k('Kohlenstoffring', 'sechseck', 'hof', '#d9b3ff', '#5b2bd9', 0.1), k('Fettbläschen', 'bubble', 'wasser', '#ffe0a0', '#d8703a', 0.1)),
    ],
    giant: z(k('Riesenmolekül', 'helix', 'hof', '#8a62e8', '#35187a', 0), k('Käfigmolekül', 'gitter', 'hof', '#c0608a', '#4a1a5a', 0)),
    rules: ['serie'], neu: 'Serie', neuText: 'Schnelles Einsaugen baut eine Serie auf und bringt mehr.', key: 3, scale: 0,
  },
  {
    id: 2, name: 'Staubkorn', art: 'ein', lg: 3.73, sky: ['#1a0f08', '#5a3416', '#d08a34', '#ffe9b0'], style: 2,
    core: 'staub', coreA: '#ffd98a', coreB: '#b8481c', coreC: '#fff0c0',
    kinds: [
      z(k('Rußflocke', 'flake', 'fleck', '#a884f0', '#3e2466', 0.1), k('Faser', 'faser', 'band', '#ff9a8a', '#8a2a5a', 0.1)),
      z(k('Eisnadel', 'shard', 'eis', '#e6fbff', '#58a6ff', 0.2), k('Pollenkorn', 'pollen', 'punkte', '#ffe070', '#d8782a', 0.1)),
      z(k('Goldstaub', 'crystal', 'metall', '#ffd76a', '#b8641a', 0.05), k('Salzkorn', 'erz', 'eis', '#fff0f6', '#d88ab0', 0.1)),
    ],
    giant: z(k('Staubballen', 'blob', 'fleck', '#a8703a', '#3c2110', 0), k('Faserknäuel', 'faser', 'band', '#7a5a6a', '#2c1a28', 0)),
    rules: ['funkel'], neu: 'Funkelsplitter', neuText: 'Sie flitzen davon, werden aber müde. Fang sie!', key: 5, scale: 1,
  },
  {
    id: 3, name: 'Kiesel', art: 'ein', lg: 4.35, sky: ['#1c0716', '#5e1a45', '#e0608a', '#ffd9c9'], style: 3,
    core: 'kiesel', coreA: '#ffb3a1', coreB: '#c25a9a', coreC: '#fff0dc',
    kinds: [
      z(k('Sandperle', 'pebble', 'band', '#ffd0a8', '#d8577f', 0.05), k('Schneckenhaus', 'ammonit', 'band', '#fff0d8', '#c8784a', 0.05)),
      z(k('Glasscherbe', 'shard', 'eis', '#a8ffe9', '#3a9bd8', 0.15), k('Seeglas', 'pebble', 'wasser', '#9af0c8', '#1f8a8a', 0.1)),
      z(k('Bernstein', 'pebble', 'wasser', '#ffc14d', '#b8431c', 0.12), k('Geode', 'geode', 'geode', '#d8a0ff', '#6a4a5a', 0.05)),
    ],
    giant: z(k('Findling', 'rock', 'band', '#8d4a70', '#33122e', 0), k('Kieselturm', 'turm', 'band', '#9a6a7a', '#40203a', 0)),
    rules: ['welten'], neu: 'Perlenschnüre', neuText: 'Folge der Schnur. Wer alle Perlen erwischt, bekommt einen Schatz.', key: -2, scale: 0,
  },
  {
    id: 4, name: 'Meteorit', art: 'ein', lg: 4.83, sky: ['#07080b', '#2a1a14', '#a8603a', '#ffd9a8'], style: 4,
    echt: true, core: 'meteorit', coreA: '#6b3a34', coreB: '#ff6a1e', coreC: '#ffe27a',
    kinds: [
      z(f('Glutsplitter', 'schlacke', '#ffb060', '#c05a20'), f('Steinsplitter', 'chondrit', '#d8b890', '#8a6a4a')),
      z(f('Eisenkorn', 'eisen', '#e8dccc', '#8a6a50'), f('Lavabrocken', 'basalt', '#c8a890', '#6a5a50')),
      z(f('Schlackebrocken', 'schlacke', '#ff9a4a', '#a04a20'), f('Urgestein', 'chondrit', '#d8bc98', '#8a6a4a')),
    ],
    giant: z(f('Gesteinsriese', 'riese', '#c8a888', '#6a5a50'), f('Verkrusteter Riese', 'kruste', '#c89a80', '#5a4438')),
    krumen: f('Splitt', 'splitt', '#c8b098', '#7a6858'),
    rules: ['schub'], neu: 'Schub', neuText: 'Tipp doppelt und schieß nach vorn.', key: 2, scale: 2,
  },
  {
    id: 5, name: 'Asteroid', art: 'ein', lg: 5.31, sky: ['#0d0b12', '#3b2a2a', '#b5764a', '#ffe0b8'], style: 5,
    core: 'asteroid', coreA: '#b08a6a', coreB: '#5a3f4f', coreC: '#6ff5e0',
    kinds: [
      z(k('Erzbrocken', 'erz', 'metall', '#ffc48a', '#6a3c30', 0), k('Goldklumpen', 'blob', 'metall', '#ffd460', '#8a4a1a', 0.05)),
      z(k('Eisbrocken', 'eis', 'eis', '#d8f6ff', '#4a86d8', 0.15), k('Kristallknolle', 'geode', 'geode', '#7af0dc', '#5a4038', 0.05)),
      z(k('Kupferklumpen', 'krater', 'mond', '#e8925e', '#5a2c3a', 0), k('Doppelbrocken', 'doppel', 'mond', '#c8a08a', '#4a3448', 0)),
    ],
    giant: z(k('Felsriese', 'krater', 'mond', '#8a6656', '#2c1f2a', 0), k('Zusammengeklebte Riesen', 'doppel', 'krater', '#7a5a5e', '#261c2a', 0)),
    rules: ['bruch'], neu: 'Zerbrechen', neuText: 'Stups Größeres mehrmals an, dann zerfällt es in Beute.', key: -4, scale: 1,
  },
  {
    id: 6, name: 'Mond', art: 'ein', lg: 5.89, sky: ['#070a18', '#1d2850', '#7f93d8', '#f2f4ff'], style: 6,
    core: 'mond', coreA: '#e8ecff', coreB: '#8b93c8', coreC: '#cfe8ff',
    kinds: [
      z(k('Kometenkern', 'eis', 'eis', '#eefcff', '#6fa8ff', 0.2), k('Silbertropfen', 'tropfen', 'wasser', '#f0f4ff', '#5a6ad0', 0.1)),
      z(k('Mondstein', 'krater', 'mond', '#f0ecff', '#7a78b8', 0), k('Silbererz', 'erz', 'metall', '#e8f0ff', '#5a5a80', 0)),
      z(k('Asteroid', 'doppel', 'mond', '#c8b0c8', '#4a4068', 0), k('Mondgeode', 'geode', 'geode', '#a8c8ff', '#5a5a78', 0.05)),
    ],
    giant: z(k('Zwergmond', 'krater', 'mond', '#8a92c8', '#252a54', 0), k('Zerbrochener Mond', 'schale', 'schale', '#9aa0d0', '#2e3060', 0)),
    rules: ['flut'], neu: 'Gezeiten', neuText: 'Beim Spielen rollt immer wieder eine Flut heran und trägt alles zu dir.', key: 0, scale: 0,
  },
  {
    id: 7, name: 'Gesteinsplanet', art: 'ein', lg: 6.79, sky: ['#03101f', '#0b3f5e', '#2fc79a', '#c6fff0'], style: 7,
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
    id: 8, name: 'Riesenplanet', art: 'ein', lg: 18, sky: ['#1a0a1e', '#6a2a4a', '#f0a05a', '#fff0c4'], style: 8,
    core: 'riese', coreA: '#ffcf8a', coreB: '#d8627a', coreC: '#fff4da',
    kinds: [
      z(k('Planetenkeim', 'huelle', 'gelaende', '#7ae88a', '#2456c8', 0), k('Kleiner Ringplanet', 'ringed', 'band', '#ffe0a0', '#d0607a', 0.05)),
      z(k('Eiswelt', 'krater', 'eis', '#e8faff', '#5a90e8', 0.05), k('Ozeanwelt', 'huelle', 'wasser', '#7af0f0', '#1a4ac0', 0.05)),
      z(k('Glutwelt', 'huelle', 'riss', '#ff8a30', '#4a1f2a', 0.05), k('Zerbrochene Welt', 'schale', 'schale', '#e8a080', '#6a3050', 0)),
    ],
    giant: z(k('Gasriese', 'ringed', 'band', '#c07a6a', '#4a2244', 0), k('Sturmriese', 'huelle', 'band', '#b0607a', '#3a1a48', 0)),
    rules: ['ring'], neu: 'Eigener Ring', neuText: 'Dein Ring fängt ein, was ihn berührt.', key: -2, scale: 1,
  },
  {
    id: 9, name: 'Stern', art: 'ein', lg: 40, sky: ['#1a0600', '#7a2400', '#ff9a1e', '#fff6c8'], style: 9,
    core: 'stern', coreA: '#fff3b0', coreB: '#ff7a1a', coreC: '#ffffff',
    kinds: [
      z(k('Ringwelt', 'ringed', 'band', '#ffd79a', '#c0507a', 0.05), k('Wüstenwelt', 'huelle', 'gelaende', '#f0b070', '#3a5a9a', 0)),
      z(k('Brauner Zwerg', 'star', 'stern', '#e08a4a', '#6a1a34', 0), k('Staubscheibe', 'scheibe', 'staubring', '#ffd08a', '#b8407a', 0)),
      z(k('Gasball', 'huelle', 'band', '#9fe8ff', '#3a5fd8', 0.05), k('Glutwelt', 'huelle', 'riss', '#ff9a3a', '#4a1a2a', 0.05)),
    ],
    giant: z(k('Roter Zwerg', 'star', 'stern', '#e0502a', '#5a0a20', 0), k('Riese mit Ringen', 'ringed', 'band', '#7a5aa0', '#2a1444', 0)),
    rules: ['eruption'], neu: 'Eruption', neuText: 'Deine Serie lädt dich auf. Leuchtet der Knopf rechts, lass es strahlen. Er wartet auf dich.', key: 7, scale: 0,
  },
  {
    id: 10, name: 'Sonnensystem', art: 'ein', lg: 98, sky: ['#050818', '#1a2468', '#5a6cf0', '#ffe2a0'], style: 10,
    core: 'system', coreA: '#ffe28a', coreB: '#ff9440', coreC: '#7fd0ff',
    kinds: [
      z(k('Weißer Zwerg', 'star', 'stern', '#f0f6ff', '#7aa8ff', 0), k('Neutronenstern', 'puls', 'strahl', '#a8f0ff', '#3a5af0', 0)),
      z(k('Roter Stern', 'star', 'stern', '#ffb07a', '#d82a1a', 0), k('Staubscheibe', 'scheibe', 'staubring', '#ffd8a0', '#c04a8a', 0)),
      z(k('Blauer Stern', 'star', 'stern', '#a8e4ff', '#1f56f0', 0), k('Doppelstern', 'molekel', 'stern', '#ffe8a0', '#f0702a', 0)),
    ],
    giant: z(k('Fremdes System', 'system', 'stern', '#c89a3a', '#3a3a8a', 0), k('Roter Riese', 'star', 'stern', '#c8402a', '#4a0a2a', 0)),
    rules: ['helfer'], neu: 'Eigene Planeten', neuText: 'Deine Planeten sammeln mit.', key: 3, scale: 2,
  },
  {
    id: 11, name: 'Sternhaufen', art: 'ein', lg: 175, sky: ['#02061a', '#0c2a6e', '#38b6ff', '#ffffff'], style: 11,
    core: 'haufen', coreA: '#ffffff', coreB: '#5ac8ff', coreC: '#ffd88a',
    kinds: [
      z(k('Doppelstern', 'molekel', 'stern', '#fff0b0', '#ff8a4a', 0), k('Einzelstern', 'star', 'stern', '#fff0b0', '#ff8a4a', 0)),
      z(k('Sternsystem', 'system', 'stern', '#ffe08a', '#6a8aff', 0), k('Staubscheibe', 'scheibe', 'staubring', '#ffe08a', '#6a8aff', 0)),
      z(k('Pulsar', 'puls', 'strahl', '#d0f4ff', '#4a6aff', 0), k('Schwarzes Loch', 'loch', 'loch', '#d0f4ff', '#4a6aff', 0)),
    ],
    giant: z(k('Kugelhaufen', 'cluster', 'stern', '#4a70c8', '#16245a', 0), k('Dunkler Riese', 'star', 'stern', '#3a5ab0', '#101c4a', 0)),
    rules: ['kette'], neu: 'Farbketten', neuText: 'Viermal dieselbe Farbe, und alles Gleichfarbige folgt.', key: -5, scale: 0,
  },
  {
    id: 12, name: 'Nebel', art: 'ein', lg: 300, sky: ['#14021e', '#5a0f6e', '#ff4fa8', '#7fffe6'], style: 12,
    core: 'nebel', coreA: '#ff7ac8', coreB: '#6a4bff', coreC: '#8affea',
    kinds: [
      z(k('Sternenschar', 'cluster', 'stern', '#fff0b8', '#ff9a5a', 0), k('Junger Stern', 'star', 'stern', '#e0f8ff', '#5a9aff', 0)),
      z(k('Gaswolke', 'cloud', 'nebel', '#7af0e0', '#2a50c8', 0), k('Gassäule', 'saeule', 'nebel', '#ffb07a', '#8a2a6a', 0)),
      z(k('Stundenglasnebel', 'sanduhr', 'nebel', '#ff9ae0', '#6a2ac8', 0), k('Ringnebel', 'ring', 'nebel', '#8affc8', '#2a7ad0', 0)),
    ],
    giant: z(k('Dunkelwolke', 'cloud', 'nebel', '#7a3a98', '#1e0c42', 0), k('Dunkle Säule', 'saeule', 'nebel', '#8a4a7a', '#260c3a', 0)),
    rules: ['geburt'], neu: 'Sterngeburten', neuText: 'Hinter dir entstehen neue Sterne.', key: 1, scale: 1,
  },
  {
    id: 13, name: 'Galaxie', art: 'eine', lg: 560, sky: ['#03030f', '#1e1454', '#7a5cff', '#ffd9f0'], style: 13,
    core: 'galaxie', coreA: '#fff0d0', coreB: '#8a6aff', coreC: '#6fe0ff',
    kinds: [
      z(k('Leuchtnebel', 'cloud', 'nebel', '#ffa0d0', '#6a3ae0', 0), k('Stundenglasnebel', 'sanduhr', 'nebel', '#8affe0', '#2a6ad8', 0)),
      z(k('Zwerggalaxie', 'scheibe', 'galaxie', '#ffe8c0', '#7a7aff', 0), k('Kugelhaufen', 'cluster', 'stern', '#ffe0a0', '#ff8a6a', 0)),
      z(k('Ringnebel', 'ring', 'nebel', '#8affd8', '#3a6aff', 0), k('Schwarzes Loch', 'loch', 'loch', '#ffc880', '#d0406a', 0)),
    ],
    giant: z(k('Balkengalaxie', 'scheibe', 'galaxie', '#a08ae0', '#3a2a8a', 0), k('Alter Haufen', 'cluster', 'stern', '#8a6ab0', '#2a1a50', 0)),
    rules: ['strom'], neu: 'Spiralströmung', neuText: 'Die Arme tragen dich. Schwimm mit.', key: -3, scale: 0,
  },
  {
    id: 14, name: 'Galaxienhaufen', art: 'ein', lg: 950, sky: ['#02080a', '#06403c', '#1fe0a8', '#e8ffb0'], style: 14,
    core: 'netz', coreA: '#eaffc0', coreB: '#1fd8a0', coreC: '#ff9ad8',
    kinds: [
      z(k('Spiralgalaxie', 'scheibe', 'galaxie', '#fff0d0', '#5a8aff', 0), k('Ringgalaxie', 'scheibe', 'staubring', '#c0ffe0', '#2a8ac0', 0)),
      z(k('Ellipse', 'cluster', 'stern', '#ffd8a0', '#ff7a6a', 0), k('Verschmelzung', 'sanduhr', 'nebel', '#ffb0c8', '#a03ac0', 0)),
      z(k('Quasar', 'puls', 'strahl', '#f0e0ff', '#a05aff', 0), k('Riesiges Loch', 'loch', 'loch', '#ffe0a0', '#ff6a4a', 0)),
    ],
    giant: z(k('Galaxiengruppe', 'web', 'stern', '#3a9a84', '#0e3a44', 0), k('Alte Riesengalaxie', 'scheibe', 'galaxie', '#6ac0a0', '#1a5a6a', 0)),
    rules: ['linse'], neu: 'Gravitationslinsen', neuText: 'Was durch sie hindurch leuchtet, zählt doppelt.', key: 4, scale: 2,
  },
  {
    id: 15, name: 'Multigalaxie', art: 'eine', lg: 1700, sky: ['#0a0214', '#3a0a5a', '#c04aff', '#fff0a8'], style: 15,
    core: 'multi', coreA: '#ffffff', coreB: '#d06aff', coreC: '#6affea',
    kinds: [
      z(k('Galaxienfaden', 'web', 'stern', '#c0ffe8', '#2a9ad0', 0), k('Galaxie', 'scheibe', 'galaxie', '#ffe8d0', '#c05aff', 0)),
      z(k('Haufenkern', 'cluster', 'stern', '#fff0c0', '#ff6ad0', 0), k('Gefaltete Zeit', 'tesserakt', 'plasma', '#a0f8ff', '#5a4aff', 0.3)),
      z(k('Taschenuniversum', 'bubble', 'kosmos', '#e0c0ff', '#5a3aff', 0), k('Tor im Nichts', 'loch', 'loch', '#a0ffe8', '#8a3aff', 0)),
    ],
    giant: z(k('Fremdes Universum', 'bubble', 'kosmos', '#a070d0', '#2a1060', 0), k('Riesenknoten', 'tesserakt', 'plasma', '#8a4ab8', '#2a1458', 0)),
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
  // Form und Muster gehören zusammen
  const paar: [Geo, Pat][] = [['bubble', 'kosmos'], ['scheibe', 'galaxie'], ['web', 'stern'], ['cluster', 'stern'], ['tesserakt', 'plasma'], ['loch', 'loch'], ['star', 'stern'], ['ringed', 'band'], ['system', 'stern'], ['knoten', 'plasma'], ['puls', 'strahl'], ['sanduhr', 'nebel'], ['geode', 'geode'], ['scheibe', 'staubring'], ['helix', 'hof'], ['eis', 'eis'], ['cloud', 'nebel']];
  const form = (i: number): [Geo, Pat] => paar[(j * 3 + i * 5) % paar.length]!;
  const mk1 = (nm: string, i: number): KindDef => k(nm, ...form(i), hsl(h2 + i * 50, 0.9, 0.78), hsl(h + i * 40, 0.8, 0.5), 0.1);
  const mk = (nm: string, i: number): KindDef => z(mk1(nm, i), { ...mk1(nm, i + 3), a: hsl(h2 + i * 50 + 60, 0.9, 0.78) });
  const r1 = RULE_POOL[(j * 3) % 8]!, r2 = RULE_POOL[(j * 3 + 1 + (Math.floor(j / 8) % 6)) % 8]!;
  const s: StageDef = {
    id: n, name: w1 + w2 + (cyc ? ' ' + (cyc + 1) : ''), art: ART[w2]!, lg: last.lg + (j + 1) * ENDLESS_STEP,
    sky: [hsl(h, 0.7, 0.05), hsl(h + 15, 0.65, 0.22), hsl(h2, 0.8, 0.58), hsl(h2 + 40, 1, 0.86)], style: (j * 5 + 3) % 16,
    core: 'endlos', coreA: hsl(h2, 0.95, 0.82), coreB: hsl(h, 0.85, 0.6), coreC: hsl(h2 + 120, 0.95, 0.8),
    kinds: [mk(w1 + 'splitter', 0), mk(w1 + 'knospe', 1), mk(w1 + 'kugel', 2)],
    giant: k(w1 + 'riese', ...form(6), hsl(h2, 0.5, 0.42), hsl(h, 0.6, 0.16), 0),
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
