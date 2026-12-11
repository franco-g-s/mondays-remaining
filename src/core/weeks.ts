// Week maths on civil (calendar) dates. Pure and import-free on purpose:
// scripts/build-scriptable.ts inlines this file into the Scriptable widget,
// so it must stay self-contained and use only erasable TypeScript syntax.
//
// Weeks run Monday to Sunday. A life is counted from the Monday of the birth
// week to the Monday of the week containing the horizon birthday.

export type CivilDate = { y: number; m: number; d: number };

export const MONTHS: readonly string[] = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const COLS = 52;
const ROWS = 100;

/** Days since 1970-01-01 in the proleptic Gregorian calendar (Hinnant's days_from_civil). */
export function dayNumber(c: CivilDate): number {
  const y = c.m <= 2 ? c.y - 1 : c.y;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (c.m + (c.m > 2 ? -3 : 9)) + 2) / 5) + c.d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

/** Inverse of dayNumber (Hinnant's civil_from_days). */
export function civilFromDayNumber(n: number): CivilDate {
  const z = n + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  return { y: yoe + era * 400 + (m <= 2 ? 1 : 0), m, d };
}

/** Day number of the Monday on or before day n (1970-01-01 was a Thursday). */
export function mondayOf(n: number): number {
  return n - ((((n % 7) + 7) + 3) % 7);
}

function isLeap(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

/** The birthday in a given year; 29 February falls back to 28 February in common years. */
export function birthdayIn(birth: CivilDate, year: number): CivilDate {
  if (birth.m === 2 && birth.d === 29 && !isLeap(year)) return { y: year, m: 2, d: 28 };
  return { y: year, m: birth.m, d: birth.d };
}

/** Day number of the Monday that starts grid row `row` (the week holding that year's birthday). */
export function rowStart(birth: CivilDate, row: number): number {
  return mondayOf(dayNumber(birthdayIn(birth, birth.y + row)));
}

export function lifeStats(birth: CivilDate, horizonYears: number, today: CivilDate): {
  totalWeeks: number; weeksLived: number; weekNumber: number; weeksLeft: number; fraction: number;
} {
  const start = mondayOf(dayNumber(birth));
  const end = mondayOf(dayNumber(birthdayIn(birth, birth.y + horizonYears)));
  const totalWeeks = (end - start) / 7;
  const raw = (mondayOf(dayNumber(today)) - start) / 7;
  const weeksLived = Math.min(totalWeeks, Math.max(0, raw));
  return { totalWeeks, weeksLived, weekNumber: weeksLived + 1, weeksLeft: totalWeeks - weeksLived, fraction: weeksLived / totalWeeks };
}

/** Row = year of life, col = week within it. A 53rd week folds into the last column. */
export function gridPosition(birth: CivilDate, today: CivilDate): { row: number; col: number } {
  const t = dayNumber(today);
  if (t < rowStart(birth, 0)) return { row: 0, col: 0 };
  if (t >= rowStart(birth, ROWS)) return { row: ROWS - 1, col: COLS - 1 };
  // Start one row ahead: for early-January birthdays the next row already begins in late December.
  let row = Math.min(ROWS - 1, today.y - birth.y + 1);
  while (row > 0 && t < rowStart(birth, row)) row--;
  return { row, col: Math.min(COLS - 1, Math.floor((t - rowStart(birth, row)) / 7)) };
}

/** Column of the week holding the first 1 January inside row `row`. */
export function newYearCol(birth: CivilDate, row: number): number {
  const start = rowStart(birth, row);
  const next = rowStart(birth, row + 1);
  for (const y of [birth.y + row, birth.y + row + 1]) {
    const w = mondayOf(dayNumber({ y, m: 1, d: 1 }));
    if (w >= start && w < next) return Math.min(COLS - 1, (w - start) / 7);
  }
  return -1;
}

/**
 * The single column the lock screen marks as New Year. Because rows start on the Monday of the
 * birthday week, 1 January lands in one of two adjacent columns depending on the birthday's
 * weekday that year; a jittering marker reads as a bug, so the most common column is used for
 * every row (at most one week off in the other years).
 */
export function newYearMarkerCol(birth: CivilDate): number {
  const counts = new Map<number, number>();
  for (let r = 0; r < ROWS; r++) {
    const c = newYearCol(birth, r);
    if (c >= 0) counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  let best = -1;
  let bestN = 0;
  for (const [c, n] of counts) if (n > bestN || (n === bestN && c < best)) [best, bestN] = [c, n];
  return best;
}

/** 3769 -> "3,769". */
export function formatThousands(n: number): string {
  return String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
