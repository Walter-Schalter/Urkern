import { type Familie, WeltView } from './kit';
import eis from './eis';
import wald from './wald';
import lava from './lava';
import suess from './suess';
import pilz from './pilz';
import ozean from './ozean';
import uhrwerk from './uhrwerk';
import kristall from './kristall';
import wueste from './wueste';
import bluete from './bluete';
import sturm from './sturm';
import ruinen from './ruinen';
import spielzeug from './spielzeug';
import papier from './papier';
import garn from './garn';
import klang from './klang';
import stadt from './stadt';
import urzeit from './urzeit';
import wolken from './wolken';
import alchemie from './alchemie';
import geist from './geist';
import nacht from './nacht';

export const FAM: Record<string, Familie> = { eis, wald, lava, suess, pilz, ozean, uhrwerk, kristall, wueste, bluete, sturm, ruinen, spielzeug, papier, garn, klang, stadt, urzeit, wolken, alchemie, geist, nacht };
/** Schlüssel „familie.welt" */
export const zeigbar = (id: string): boolean => { const [f, w] = id.split('.'); return !!FAM[f!]?.welten[w!]; };
export const weltView = (id: string, fein: number, neutral: boolean, muts: number[] = []): WeltView => { const [f, w] = id.split('.'); return new WeltView(id, FAM[f!]!, w!, fein, neutral, muts); };
