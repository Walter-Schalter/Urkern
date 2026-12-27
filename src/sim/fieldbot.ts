import { botInput, Field } from '../core/field';
import { GOLD, type Game } from '../core/game';
import { Rng } from '../core/rng';

/** Spielt das echte Feld mit den Werten des Spiels und misst Einheiten/s nach allen Skill-Effekten */
export function measure(g: Game, sec: number, seed = 5): number {
  const f = new Field(new Rng(seed)); const p = g.fieldParams(), t = g.st; let units = 0, inp = { on: true, dx: 1, dy: 0 };
  f.populate(p); f.heat = 40;
  for (let k = 0; k < sec * 40; k++) {
    if (k % 10 === 0) { inp = botInput(f, p); f.erupt(p); }
    for (const e of f.step(1 / 40, inp, p)) if (e.t === 'absorb') units += e.units * (1 + (e.it.sp === 'funkel' ? t.funkelWert : e.it.data === 9 && e.it.sp === '' ? t.brocken : 0)) * (e.it.sp === '' && e.it.data !== 9 ? 1 + (GOLD - 1) * t.gold : 1) + e.schatz * (1 + t.perlenWert); else if (e.t === 'rauschEnde') units += e.units; else if (e.t === 'gold') units += e.n <= 0 ? g.goldUnits() : 0; else if ((e.t === 'bounce' || e.t === 'crack') && e.units) units += e.units;
  }
  return (units / sec) * g.einsaug() * (1 + t.echo);
}
