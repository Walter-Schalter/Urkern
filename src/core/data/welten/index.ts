import { GEHEIM, type FamDef, type WeltDef } from '../welt';
import { eis } from './eis'; import { wald } from './wald'; import { lava } from './lava'; import { uhrwerk } from './uhrwerk'; import { suess } from './suess';

export const FAMILIEN: FamDef[] = [eis, wald, lava, suess, uhrwerk];
export const WELTEN: WeltDef[] = FAMILIEN.flatMap((fam) => fam.welten.map(([id, name, text, selten]) => ({ id: `${fam.id}.${id}`, fam, name, text, selten })));
export const WELT: Record<string, WeltDef> = Object.fromEntries(WELTEN.map((w) => [w.id, w]));
export const OFFENE = WELTEN.filter((w) => w.selten !== GEHEIM);
