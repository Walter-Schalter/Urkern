/** Stellschrauben des Tempo-Modells (siehe PLAN.md §2). Änderungen immer mit `npm run sim` prüfen. */
export const BAL = {
  /** Grundwert wächst mit eigener Masse: v = (1+M)^alpha */
  alpha: 0.25,
  /** Masse je Einheit am Anfang */
  base: 0.75,
  /** Dauerrate ohne Finger, relativ zur aktiven Einsaugrate (ergibt zusammen aktiv : AFK = 3 : 1) */
  passive: 0.5,
  /** aktive Einheiten/s eines ordentlichen Spielers bei Grundwerten (Serie voll) */
  activeUnits: 0.73,
  /** Anteile der Extras am Einsaugen, relativ zum Grundstrom (gemessen) */
  field: { kette: 2.1, puls: 0.03, fern: 0.1, funkel: 0.032, perle: 0.03, perleSchatz: 1.6, bruch: 0.2, flut: 0.26, ring: 0.24, eruption: 0.16, funkenJe: 0.032, klein: 1.32, gross: 0.7 },
  /** Rausch: Sekunden zum Aufladen, Grundlohn der Explosion in Sekunden Grundstrom, netto = Tempo im Ganzen gegenüber einem Spiel ohne Rausch; Goldbrocken je Sekunde, sein Schatz in Sekunden Grundstrom, Anteil der Schauer am Grundstrom (gemessen) */
  rausch: { laden: 70, lohn: 1.5, netto: 0.96, goldTakt: 1 / 170, gold: 14, schauer: 0.015 },
  /** Ertrag je Stärkepunkt einer eingesetzten Welt */
  welt: 0.02,
  /** Nebel je Sekunde: aktiv etwa alle 55 s, in Ruhe etwa alle 15 min; Weltkeime aktiv alle 4 min */
  nebelAktiv: 1 / 60, nebelRuhe: 1 / 900, keim: 1 / 240,
  /** Urknall, siehe urknall.ts. stunde und max = dauerhafter Gewinn (log10) nach einem üblichen Run (lauf Sekunden) und höchstens; a, b, jung, reif = erwartete Masse */
  urknall: { a: 14.7, b: 2.5, jung: 7.5, reif: 0.28, steil: 0.3, stunde: 0.31, max: 0.6, zeit: 5.1, lauf: 1600, nach: 0.5, lohn: 0.9, wuchs: 1.2, widerhall: 0.04, /** ab diesem Faktor möglich, ab diesem empfohlen */ moeglich: 1.3, rat: 2.5, reif1: 4200, reif1Ruhe: 1 / 144, warte: 240, lang: 2400, plaetze: 3 },
  /** Verkaufswert in Sekunden der Ruhe-Rate */
  verkauf: 9,
};
