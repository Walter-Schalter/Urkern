/** Werte für Welten: Seltenheiten, Größen, Mutationen. Familien liegen in ./welten/ */
export interface Seltenheit { name: string; col: string; staerke: number; w: number }
export const SELTEN: Seltenheit[] = [
  { name: 'Gewöhnlich', col: '#b8c4d8', staerke: 1, w: 52 }, { name: 'Ungewöhnlich', col: '#7ae89a', staerke: 1.5, w: 28 }, { name: 'Selten', col: '#5ab8ff', staerke: 2.3, w: 13 },
  { name: 'Episch', col: '#c07aff', staerke: 3.8, w: 5 }, { name: 'Legendär', col: '#ffb03a', staerke: 7, w: 1.4 }, { name: 'Mythisch', col: '#ff5a9a', staerke: 14, w: 0.3 }, { name: 'Geheim', col: '#ffffff', staerke: 10, w: 0 },
];
export const GEHEIM = 6;
export interface Groesse { name: string; staerke: number; w: number; mass: number }
/** mass = Größe im Bild */
export const GROESSEN: Groesse[] = [
  { name: 'Tiny', staerke: 0.7, w: 14, mass: 0.6 }, { name: 'Normal', staerke: 1, w: 55, mass: 0.85 }, { name: 'Big', staerke: 1.4, w: 21, mass: 1.12 },
  { name: 'Huge', staerke: 2, w: 7.5, mass: 1.45 }, { name: 'Giant', staerke: 3, w: 2.1, mass: 1.85 }, { name: 'Colossal', staerke: 5, w: 0.4, mass: 2.35 },
];
export interface Mutation { id: number; name: string; staerke: number; w: number; col: string; text: string; geheim?: boolean }
/** w = Anteil an allen Mutationen; die Nummer bestimmt das Aussehen im Shader */
export const MUTATIONEN: Mutation[] = [
  { id: 1, name: 'Shiny', staerke: 1.5, w: 36, col: '#fff3b8', text: 'Poliert, bis es blitzt.' }, { id: 6, name: 'Frosted', staerke: 1.7, w: 18, col: '#bdf0ff', text: 'Von Reif und Schnee bedeckt.' }, { id: 2, name: 'Gold', staerke: 2, w: 14, col: '#ffcf4a', text: 'Bis in den Kern vergoldet.' },
  { id: 9, name: 'Blossom', staerke: 2.2, w: 10, col: '#ffa8d4', text: 'Überall blüht es.' }, { id: 7, name: 'Neon', staerke: 2.5, w: 7.5, col: '#3af0ff', text: 'Nur noch leuchtende Linien.' }, { id: 8, name: 'Molten', staerke: 2.8, w: 5.5, col: '#ff8a3a', text: 'Glut bricht durch jede Ritze.' },
  { id: 3, name: 'Diamond', staerke: 3.3, w: 3.6, col: '#d8f4ff', text: 'Zu Diamant gepresst.' }, { id: 10, name: 'Phantom', staerke: 3.8, w: 2.2, col: '#a8f0ff', text: 'Halb hier, halb anderswo.' }, { id: 4, name: 'Rainbow', staerke: 4.5, w: 1.5, col: '#ff8ae0', text: 'Alle Farben auf einmal.' },
  { id: 11, name: 'Glitch', staerke: 5.2, w: 0.9, col: '#2af4c8', text: 'Die Wirklichkeit hakt.' }, { id: 12, name: 'Stellar', staerke: 6, w: 0.5, col: '#8a9aff', text: 'Trägt den Sternenhimmel auf der Haut.' }, { id: 5, name: 'Void', staerke: 9, w: 0.18, col: '#b04aff', text: 'Ein Loch in der Form einer Welt.' },
];
export const MUT: Record<number, Mutation> = Object.fromEntries(MUTATIONEN.map((m) => [m.id, m]));
export interface NebelArt { name: string; col: string; glueck: number; w: number; text: string }
export const NEBEL: NebelArt[] = [
  { name: 'Nebel', col: '#c08aff', glueck: 1, w: 88, text: 'Darin wartet eine Welt.' }, { name: 'Leuchtnebel', col: '#6af0ff', glueck: 2.6, w: 10.5, text: 'Bessere Chancen auf Seltenes.' }, { name: 'Urnebel', col: '#ffd06a', glueck: 7, w: 1.5, text: 'So alt wie das All. Viel bessere Chancen.' },
];

/** Welt einer Familie: Schlüssel, Name, Text, Seltenheit 0–5 oder GEHEIM */
export type WeltZeile = [id: string, name: string, text: string, selten: number, /** nur bei Geheimem: kleiner Hinweis im Album */ hinweis?: string];
export interface FamDef { id: string; name: string; col: string; /** Stufe, ab der ihre Welten auftauchen */ ab: number; welten: WeltZeile[] }
export interface WeltDef { id: string; fam: FamDef; name: string; text: string; selten: number; hinweis?: string }
