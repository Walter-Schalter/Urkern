import { D, D0, d } from './num';
import type { AlbumE, Welt } from './welten';

export const SAVE_VERSION = 4;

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
  run: { n: number; t: number; active: number };
  stats: { eaten: number; bounces: number; bestSerie: number; funkel: number; skills: number; nebel: number; verkauft: number; gekracht: number };
  skills: Record<string, number>;
  /** gesammelte Welten, eingesetzte (Nummern), ungeöffnete Nebel je Art, Fortschritt bis zum nächsten Nebel und Weltkeim */
  welten: Welt[]; umlauf: number[]; wid: number; nebel: number[]; nebelT: number; keimT: number;
  /** noch im Feld treibende Nebel je Art und Weltkeime; gehen nie verloren */
  treib: number[];
  /** Pechschutz: Züge seit dem letzten Fund je Seltenheit, [6] seit der letzten Mutation */
  pech: number[];
  album: Record<string, AlbumE>;
  /** schon gezeigte Hinweise */
  tips: string[];
  set: Settings;
}

export function newState(now: number, seed: number): State {
  return {
    v: SAVE_VERSION, created: now, seen: now, rng: seed >>> 0, tActive: 0, tTotal: 0,
    mass: d(D0), matter: d(D0), stau: d(D0), stufeT: 0, runMatter: d(D0), allMatter: d(D0),
    stage: 0, bestStage: 0, bestMass: d(D0),
    run: { n: 1, t: 0, active: 0 },
    stats: { eaten: 0, bounces: 0, bestSerie: 0, funkel: 0, skills: 0, nebel: 0, verkauft: 0, gekracht: 0 },
    skills: {}, welten: [], umlauf: [], wid: 1, nebel: [0, 0, 0], nebelT: 0, keimT: 0, treib: [0, 0, 0, 0], pech: [0, 0, 0, 0, 0, 0, 0], album: {},
    tips: [],
    set: { sound: 0.8, music: 0.6, vibe: true, shake: true, flash: true, short: false, gfx: 'auto' },
  };
}
