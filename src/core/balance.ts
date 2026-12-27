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
  field: { kette: 2.1, puls: 0.03, fern: 0.1, funkel: 0.032, perle: 0.03, perleSchatz: 1.6, bruch: 0.2, flut: 0.26, ring: 0.24, eruption: 0.16, klein: 1.32, gross: 0.7 },
  /** Ertrag je Stärkepunkt einer eingesetzten Welt */
  welt: 0.02,
  /** Nebel je Sekunde: aktiv etwa alle 55 s, in Ruhe etwa alle 8 min; Weltkeime aktiv alle 4 min */
  nebelAktiv: 1 / 60, nebelRuhe: 1 / 500, keim: 1 / 240,
  /** Verkaufswert in Sekunden der Ruhe-Rate */
  verkauf: 9,
};
