import type { Game } from './game';
import { fmt, lg } from './num';
import { BAL } from './balance';
import { stage } from './data/stages';

/** Genau ein nächstes Ziel und ein freundlicher Hinweis, was gerade am meisten bringt */
export interface Advice { text: string; panel: 'skills' | 'welten' | 'sterne' | 'urknall' | ''; /** sofort möglich */ now?: boolean }
export const goalText = (g: Game): string => 'Ziel: ' + stage(g.s.stage + 1).name;

export function advice(g: Game): Advice {
  if (g.s.stage < 1) return { text: '', panel: '' };
  if (g.nebelZahl > 0 && g.s.stats.nebel === 0) return { text: 'Deine ersten Nebel warten', panel: 'welten', now: true };
  if (g.urBereit() && g.urFaktor() >= BAL.urknall.rat) return { text: `Urknall: ×${g.urFaktor().toFixed(1).replace('.', ',')} für immer`, panel: 'urknall', now: true };
  if (g.s.urknalle > 0) { const k = g.naechsterStern(); if (k && g.sternState(k) === 'kaufbar') return { text: `Stern ${k.name} ist bezahlbar`, panel: 'sterne', now: true }; }
  if (g.nebelZahl >= 12) return { text: `${g.nebelZahl} Nebel sind bereit`, panel: 'welten', now: true };
  const c = g.cheapest();
  if (c?.weg && g.level(c.id) === 0 && g.skillState(c) === 'kaufbar') return { text: 'Du kannst deinen Weg wählen', panel: 'skills', now: true };
  if (c && g.skillState(c) === 'kaufbar') return { text: `${c.name} ist bezahlbar`, panel: 'skills', now: true };
  if (c) {
    const need = g.skillCost(c).sub(g.s.matter), rate = g.matterPerSec();
    const sec = rate.gt(0) ? 10 ** Math.min(9, lg(need.div(rate))) : 1e9;
    return { text: sec < 90 ? `Gleich reicht es für ${c.name}` : `Noch ${fmt(need)} Materie bis ${c.name}`, panel: 'skills' };
  }
  return { text: '', panel: '' };
}
