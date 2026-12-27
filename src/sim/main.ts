import { fmtTime } from '../core/num';
import { stage } from '../core/data/stages';
import { firstRun, PLAYERS, Sim } from './sim';

const bad: string[] = [];
const first = firstRun(90);
console.log('Erster Run, durchgehend aktiv (Minuten bis zur Stufe):'); console.log('  ' + first.log.stage.map((s) => `${stage(s.n).name} ${(s.active / 60).toFixed(1)}`).join(' · '));
console.log(`  Käufe ${first.log.buys}, längste Pause ohne Kauf ${first.log.maxGap} s, ohne Neues ${(first.log.maxNew / 60).toFixed(1)} min\n  Welten ${first.log.funde}, Arten ${first.log.arten}, Welten-Ertrag ×${(1 + first.g.welt).toFixed(2)}`);
if (first.log.maxGap > 300) bad.push('Kaufpause über 5 Minuten im ersten Run');
if (first.log.maxNew > 1800) bad.push('Über 30 Minuten ohne Neues im ersten Run');
// Ohne Urknall (Phase 4) endet jeder Run in einer Sättigung, deshalb hier nur die ersten 3 Tage
for (const p of PLAYERS) {
  const s = new Sim(); s.days(p, 1); const tag1 = s.log.maxGap; s.days(p, 2);
  console.log(`\n${p.name}, 3 Tage ohne Urknall:\n  ` + s.log.stage.map((x) => `${stage(x.n).name} ${fmtTime(x.total)}`).join(' · '));
  console.log(`  Käufe ${s.log.buys}, aktiv ${fmtTime(s.active)}, längste aktive Pause ohne Kauf ${s.log.maxGap} s (nach ${fmtTime(s.log.maxGapAt)} aktivem Spiel), am ersten Tag ${tag1} s, längste aktive Zeit ohne Neues ${fmtTime(s.log.maxNew)}`);
}
if (bad.length) { console.error('\nZIEL VERLETZT:\n- ' + bad.join('\n- ')); process.exit(1); }
