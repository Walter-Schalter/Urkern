import { GEHEIM, type FamDef, type WeltDef } from '../welt';
import { eis } from './eis';
import { wald } from './wald';
import { lava } from './lava';
import { suess } from './suess';
import { pilz } from './pilz';
import { ozean } from './ozean';
import { uhrwerk } from './uhrwerk';
import { kristall } from './kristall';
import { wueste } from './wueste';
import { bluete } from './bluete';
import { sturm } from './sturm';
import { ruinen } from './ruinen';
import { spielzeug } from './spielzeug';
import { papier } from './papier';
import { garn } from './garn';
import { klang } from './klang';
import { stadt } from './stadt';
import { urzeit } from './urzeit';
import { wolken } from './wolken';
import { alchemie } from './alchemie';
import { geist } from './geist';
import { nacht } from './nacht';

/** in der Reihenfolge, in der sie auftauchen */
export const FAMILIEN: FamDef[] = [eis, wald, lava, suess, pilz, ozean, uhrwerk, kristall, wueste, bluete, sturm, ruinen, spielzeug, papier, garn, klang, stadt, urzeit, wolken, alchemie, geist, nacht].filter((f) => f.welten.length > 0);
export const WELTEN: WeltDef[] = FAMILIEN.flatMap((fam) => fam.welten.map(([id, name, text, selten, hinweis]) => ({ id: `${fam.id}.${id}`, fam, name, text, selten, hinweis })));
export const WELT: Record<string, WeltDef> = Object.fromEntries(WELTEN.map((w) => [w.id, w]));
export const OFFENE = WELTEN.filter((w) => w.selten !== GEHEIM);
