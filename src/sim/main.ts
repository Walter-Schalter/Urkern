import { stage } from '../core/data/stages';
import { firstRun } from './sim';
const { log } = firstRun(90);
console.log('Erster Run, aktiv (Minuten bis zur Stufe):'); console.log(log.stage.map((s) => `${stage(s.n).name} ${(s.active / 60).toFixed(1)}`).join(' · '));
console.log(`Käufe: ${log.buys}, längste Pause ohne Kauf: ${log.maxGap} s`);
if (log.maxGap > 300) { console.error('Ziel verletzt: Kaufpause über 5 Minuten'); process.exit(1); }
