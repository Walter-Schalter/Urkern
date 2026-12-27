import Decimal from 'break_infinity.js';
export { Decimal };
export type D = Decimal;
export type Num = Decimal | number;

export const D0 = new Decimal(0);
export const D1 = new Decimal(1);
export const d = (x: Num | string): D => new Decimal(x);
export const pow10 = (x: number): D => Decimal.pow(10, x);
/** log10, für 0 und Negatives -Infinity-frei */
export const lg = (x: D): number => (x.lte(0) ? -99 : x.log10());

const NAMES = ['', ' Tsd', ' Mio', ' Mrd', ' Bio', ' Brd', ' Trio', ' Trd', ' Qio', ' Qrd', ' Qui', ' Qud'];

/** Kurze, deutsche Zahlenanzeige */
export function fmt(x: Num, small = 1): string {
  const v = typeof x === 'number' ? x : x;
  const D_ = typeof v === 'number' ? new Decimal(v) : v;
  if (D_.lt(0)) return '-' + fmt(D_.neg(), small);
  if (D_.lt(1000)) {
    const n = D_.toNumber();
    const s = n < 10 && n !== Math.floor(n) ? n.toFixed(small) : String(Math.floor(n + 1e-9));
    return s.replace('.', ',');
  }
  let e = D_.exponent;
  let m = D_.mantissa;
  const g = Math.floor(e / 3);
  if (g < NAMES.length) {
    let val = m * 10 ** (e - g * 3);
    const digits = val >= 100 ? 0 : val >= 10 ? 1 : 2;
    // Abrunden, damit nie „1000 Tsd“ entsteht
    const f = 10 ** digits;
    val = Math.floor(val * f + 1e-7) / f;
    return val.toFixed(digits).replace('.', ',') + NAMES[g];
  }
  if (m >= 9.995) { m = 1; e += 1; }
  if (e >= 1e6) return 'e' + fmt(e);
  return m.toFixed(2).replace('.', ',') + 'e' + e;
}

export const fmtMult = (x: Num): string => '×' + fmt(x, 2);
export const fmtPct = (x: number): string => {
  const p = x * 100;
  return (p >= 10 || p === Math.round(p) ? Math.round(p).toString() : p >= 0.1 ? p.toFixed(1) : p.toFixed(3)).replace('.', ',') + ' %';
};

export function fmtTime(sec: number): string {
  if (sec < 60) return Math.max(1, Math.round(sec)) + ' s';
  if (sec < 3600) return Math.round(sec / 60) + ' min';
  if (sec < 86400) {
    const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
    return m ? `${h} h ${m} min` : `${h} h`;
  }
  const t = Math.floor(sec / 86400), h = Math.round((sec % 86400) / 3600);
  return (t === 1 ? '1 Tag' : t + ' Tage') + (h ? ` ${h} h` : '');
}
