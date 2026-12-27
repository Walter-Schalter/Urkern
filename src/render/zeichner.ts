import * as THREE from 'three';
import type { Stoff } from '../core/data/stages';
import { FelsMesh, felsGlut, felsStaub } from './fels';
import { MolekuelMesh } from './molekuel';
import { SCHILDE, SchildMesh, farbe } from './schild';

/** Was beim Einschlag fliegt: Staubfarbe, Funkenfarbe und ob es feste Bruchstücke gibt */
export interface Bruch { staub: string; glut: string; fest: Stoff | null }
export function bruch(s: Stoff): Bruch {
  if (s.fels) return { staub: felsStaub(s.fels), glut: felsGlut(s.fels), fest: { fels: s.fels } };
  if (s.mol) return { staub: '#52485e', glut: '#d8b8ff', fest: { mol: 'klein' } };
  const S = SCHILDE[s.schild!]; return { staub: s.b ?? S.staub, glut: s.a ?? S.glut, fest: S.stein ? { fels: S.stein } : null };
}
/** Alle Arten von Dingen in höchstens fünf Zeichenaufrufen: Gestein klein und fein, Himmelskörper, Gas, Moleküle */
export class Zeichner extends THREE.Group {
  readonly f: [FelsMesh, FelsMesh]; readonly k: [SchildMesh, SchildMesh]; readonly m: MolekuelMesh; private M = new THREE.Matrix4(); private p = new THREE.Vector3(); private g = new THREE.Vector3(); private st = new THREE.Vector3();
  constructor(klein = 260, fein = 100, schild = 170, atome = 3000, ordnung?: number) {
    super(); this.f = [new FelsMesh(0, klein), new FelsMesh(1, fein)]; this.k = [new SchildMesh(0, schild), new SchildMesh(1, schild)]; this.m = new MolekuelMesh(atome); const L = [...this.f, ...this.k, this.m]; if (ordnung !== undefined) for (const x of L) x.renderOrder = ordnung; this.add(...L);
  }
  begin(): void { this.f[0].begin(); this.f[1].begin(); this.k[0].begin(); this.k[1].begin(); this.m.begin(); }
  /** s = Zufallszahl des Stücks, sog 0..1 = wird eingesaugt, hitze 0..2, ess 1 = passt in den Kern, dehn = Streckung nach wohin (nur Gas und Moleküle) */
  put(x: Stoff, fein: 0 | 1, X: number, Y: number, Z: number, r: number, q: THREE.Quaternion, dreh: number, s: number, t: number, sog: number, hitze: number, ess: number, dehn = 0, wohin = 0, blitz = 0, A?: string, B?: string): void {
    if (x.fels) this.f[fein].put(this.M.compose(this.p.set(X, Y, Z), q, this.g.set(r, r, r)), x.fels, s, hitze, ess, blitz);
    else if (x.mol) this.m.put(x.mol, X, Y, Z, r * 1.08, q, t, s, hitze * 0.35, ess, dehn > 0.01 ? this.st.set(Math.cos(wohin), Math.sin(wohin), dehn) : undefined);
    else { const S = x.schild!, art = SCHILDE[S].art, a = A ?? x.a, b = B ?? x.b; this.k[art].put(X, Y, Z, art ? r * 1.22 : r, S, s, dreh, sog, ess, art ? dehn : 0, wohin, undefined, a ? farbe(a, art) : undefined, b ? farbe(b, art) : undefined, art ? 0 : hitze); }
  }
  end(): void { this.f[0].end(); this.f[1].end(); this.k[0].end(); this.k[1].end(); this.m.end(); }
  get voll(): boolean { return this.f[0].n + this.f[1].n + this.k[0].n + this.k[1].n + this.m.n > 0; }
  free(): void { for (const x of [...this.f, ...this.k, this.m]) x.free(); }
}
