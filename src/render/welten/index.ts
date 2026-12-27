import { type Familie, WeltView } from './kit';
import eis from './eis'; import wald from './wald'; import lava from './lava'; import uhrwerk from './uhrwerk'; import suess from './suess';

export const FAM: Record<string, Familie> = { eis, wald, lava, uhrwerk, suess };
/** Schlüssel „familie.welt" */
export const zeigbar = (id: string): boolean => { const [f, w] = id.split('.'); return !!FAM[f!]?.welten[w!]; };
export const weltView = (id: string, fein: number, neutral: boolean, muts: number[] = []): WeltView => { const [f, w] = id.split('.'); return new WeltView(id, FAM[f!]!, w!, fein, neutral, muts); };
