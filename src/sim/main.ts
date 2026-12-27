import { fork } from 'node:child_process';
import { fmtTime } from '../core/num';
import { stage } from '../core/data/stages';
import { firstRun, PLAYERS, Sim } from './sim';

/** 90 Tage je Spielertyp, jeder in einem eigenen Prozess. `npm run sim 30` rechnet kürzer. */
const TAGE = Number(process.argv[2] ?? 90), wer = process.argv[3], TAG = 86400;
const tage = (sec: number): string => (sec / TAG).toFixed(1).replace('.', ',');
function lauf(nr: number): { text: string; bad: string[] } {
  const p = PLAYERS[nr]!, s = new Sim(), bad: string[] = [], L = s.log; s.days(p, TAGE, 5); const U = L.urknalle, am = (n: number): number => L.stage.find((x) => x.n === n)?.total ?? Infinity;
  // Wirklich Neues: neue Stufe, neuer Stern, neue Welt oder Urknall
  const neu = [...L.neues, ...U.map((u) => u.total), s.total].sort((a, b) => a - b); let luecke = 0, bei = 0; for (let i = 1; i < neu.length; i++) if (neu[i]! - neu[i - 1]! > luecke) { luecke = neu[i]! - neu[i - 1]!; bei = neu[i]!; }
  const d = U.map((u) => u.dauer / 60).sort((a, b) => a - b), q = (x: number): string => (d[Math.floor(x * (d.length - 1))] ?? 0).toFixed(0);
  const text = `${p.name}, ${TAGE} Tage (${fmtTime(s.active)} aktiv)\n  Tag je Stufe: ${L.stage.map((x) => `${stage(x.n).name} ${tage(x.total)}`).join(' · ')}\n  Erster Urknall nach ${U[0] ? fmtTime(U[0].active) : '–'} aktivem Spiel, danach ${U.length} Urknalle, Run aktiv ${q(0.1)} bis ${q(0.9)} min (Mitte ${q(0.5)}), Sterne ${L.sterne}, Rausche ${L.rausch}\n  Käufe ${L.buys}, längste aktive Kaufpause ${fmtTime(L.maxGap)} (über 5 Minuten: ${L.lang.length}-mal), längste aktive Zeit ohne Neues ${fmtTime(L.maxNew)}, längste Zeit ohne wirklich Neues ${tage(luecke)} Tage (Tag ${tage(bei)}), Weltarten ${L.arten}`;
  if (L.maxGap > 300) bad.push(`${p.name}: ${L.lang.length} Kaufpausen über 5 Minuten, längste ${fmtTime(L.maxGap)}, bei ${L.lang.slice(0, 6).map((x) => `${(x.bei / 3600).toFixed(1)} h (${x.sek} s, Run ${(x.run / 60).toFixed(0)} min, ×${x.f.toFixed(2)})`).join(' ')}`);
  if (L.maxNew > 3600) bad.push(`${p.name}: über eine Stunde aktives Spiel ohne Neues, bei ${(L.maxNewAt / 3600).toFixed(1)} h`);
  if (luecke > (nr ? 1.2 : 2) * TAG) bad.push(`${p.name}: ${tage(luecke)} Tage ohne wirklich Neues`);
  const ziel = [[14, 25], [10, 16], [4, 5.5]][nr]!, sonne = am(10) / TAG; if (TAGE > ziel[1]! && !(sonne >= ziel[0]! && sonne <= ziel[1]!)) bad.push(`${p.name}: Sonnensystem an Tag ${sonne.toFixed(1)}, Ziel ${ziel.join(' bis ')}`);
  if (nr && U[0] && !(U[0].active >= 3500 && U[0].active <= 5400)) bad.push(`${p.name}: erster Urknall nach ${fmtTime(U[0].active)}, Ziel 60 bis 90 Minuten`);
  if ((U[2]?.stufe ?? 0) >= 10 || am(15) < 55 * TAG) bad.push(`${p.name}: Fernziele kommen zu früh`);
  return { text, bad };
}
if (wer !== undefined) process.send!(lauf(Number(wer)));
else {
  const bad: string[] = [], first = firstRun(90);
  console.log('Erster Run, durchgehend aktiv (Minuten bis zur Stufe):'); console.log('  ' + first.log.stage.map((s) => `${stage(s.n).name} ${(s.active / 60).toFixed(1)}`).join(' · '));
  console.log(`  Käufe ${first.log.buys}, längste Pause ohne Kauf ${first.log.maxGap} s, ohne Neues ${(first.log.maxNew / 60).toFixed(1)} min\n  Welten ${first.log.funde}, Arten ${first.log.arten}, Welten-Ertrag ×${(1 + first.g.welt).toFixed(2)}`);
  if (first.log.maxGap > 300) bad.push('Kaufpause über 5 Minuten im ersten Run'); if (first.log.maxNew > 1800) bad.push('Über 30 Minuten ohne Neues im ersten Run');
  const erg = await Promise.all(PLAYERS.map((_, i) => new Promise<{ text: string; bad: string[] }>((ok, nein) => { let da = false; const c = fork(process.argv[1]!, [String(TAGE), String(i)], { execArgv: process.execArgv }); c.on('message', (m) => { da = true; ok(m as never); }); c.on('exit', (x) => { if (!da) nein(new Error('Lauf abgebrochen: ' + x)); }); })));
  for (const e of erg) { console.log('\n' + e.text); bad.push(...e.bad); }
  if (bad.length) { console.error('\nZIEL VERLETZT:\n- ' + bad.join('\n- ')); process.exit(1); }
  console.log('\nAlle Ziele eingehalten.');
}
