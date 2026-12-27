import { D, D0, d } from './num';
import type { AlbumE, Welt } from './welten';

export const SAVE_VERSION = 7;

export interface Settings {
  sound: number; music: number; vibe: boolean; shake: boolean; flash: boolean; short: boolean;
  gfx: 'auto' | 'niedrig' | 'mittel' | 'hoch' | 'akku';
}
export interface State {
  v: number;
  created: number;
  /** Wanduhr des letzten Stands (ms) */
  seen: number;
  rng: number;
  /** Sekunden */
  tActive: number; tTotal: number;
  mass: D; matter: D;
  /** bei geschlossenem Spiel angestaute Masse: fließt nach der Rückkehr ein, damit kein neuer Aufstieg verpasst wird */
  stau: D;
  /** offen gespielte Sekunden in der neuesten Stufe: So weit darf Abwesenheit den Balken füllen */
  stufeT: number;
  /** in diesem Run verdiente Materie */
  runMatter: D;
  allMatter: D;
  stage: number;
  bestStage: number;
  bestMass: D;
  run: { n: number; t: number; active: number; /** dauerhafte Stärke (log10) am Anfang des Runs */ p: number; /** wirksame Sekunden: aktiv voll, Ruhe ein Drittel */ e: number };
  stats: { eaten: number; bounces: number; bestSerie: number; funkel: number; skills: number; nebel: number; verkauft: number; gekracht: number };
  skills: Record<string, number>;
  /** gesammelte Welten, eingesetzte (Nummern), ungeöffnete Nebel je Art, Fortschritt bis zum nächsten Nebel und Weltkeim */
  welten: Welt[]; umlauf: number[]; wid: number; nebel: number[]; nebelT: number; keimT: number;
  /** noch im Feld treibende Nebel je Art und Weltkeime; gehen nie verloren */
  treib: number[];
  /** Pechschutz: Züge seit dem letzten Fund je Seltenheit, [6] seit der letzten Mutation */
  pech: number[];
  album: Record<string, AlbumE>;
  /** Urknall: Rang je Stern, Urkraft zum Ausgeben, dauerhafte Stärke als log10, Zahl der Urknalle */
  sterne: Record<string, number>; urkraft: D; dauer: number; urknalle: number;
  /** Fähigkeiten, die von allein laufen; urknall = Faktor, ab dem gezündet wird (0 = aus) */
  auto: { kauf: boolean; nebel: boolean; beste: boolean; verkauf: boolean; krach: boolean; weg: boolean; urknall: number };
  /** Wege des letzten Runs, je gekaufte Knoten, restliche Sekunden Morgenlicht */
  wege: string[]; kennt: string[]; morgen: number;
  /** größte Masse bei einem Urknall, als log10 */
  rekord: number;
  /** Selbsteichung der Run-Länge, siehe urknall.ts */
  eich: number;
  /** Rausch: Ladung 0..1, Zahl der Rausche und zerplatzten Goldbrocken */
  /** brocken: Goldbrocken im Feld, 0 = keiner, sonst 1 + Treffer */ rausch: { lad: number; n: number; gold: number; brocken: number };
  /** schon gezeigte Hinweise */
  tips: string[];
  set: Settings;
}

export function newState(now: number, seed: number): State {
  return {
    v: SAVE_VERSION, created: now, seen: now, rng: seed >>> 0, tActive: 0, tTotal: 0,
    mass: d(D0), matter: d(D0), stau: d(D0), stufeT: 0, runMatter: d(D0), allMatter: d(D0),
    stage: 0, bestStage: 0, bestMass: d(D0),
    run: { n: 1, t: 0, active: 0, p: 0, e: 0 },
    stats: { eaten: 0, bounces: 0, bestSerie: 0, funkel: 0, skills: 0, nebel: 0, verkauft: 0, gekracht: 0 },
    skills: {}, welten: [], umlauf: [], wid: 1, nebel: [0, 0, 0], nebelT: 0, keimT: 0, treib: [0, 0, 0, 0], pech: [0, 0, 0, 0, 0, 0, 0], album: {},
    sterne: {}, urkraft: d(D0), dauer: 0, urknalle: 0, auto: { kauf: false, nebel: false, beste: false, verkauf: false, krach: false, weg: false, urknall: 0 }, wege: [], kennt: [], morgen: 0, rekord: 0, eich: 0, rausch: { lad: 0, n: 0, gold: 0, brocken: 0 },
    tips: [],
    set: { sound: 0.8, music: 0.6, vibe: true, shake: true, flash: true, short: false, gfx: 'auto' },
  };
}
