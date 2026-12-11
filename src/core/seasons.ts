// What is left of each season, counted from per-year tables (data/seasons/tables.json, made by
// scripts/data/seasons.py) and your dates. A season counts while it is not over: a summer until
// 31 August, an April spring until 30 April, a winter until 30 April of its second year.
import { readFileSync } from 'node:fs';
import type { CivilDate } from './weeks.ts';

export type SeasonTables = {
  summer: { threshold: number; p: Record<string, number> };
  spring: { p: Record<string, number>; projection: Record<string, { mid: number; lo: number; hi: number }>; history: [number, number][] };
  glacier: { name: string; goneYear: number };
};

let tables: SeasonTables | null = null;
export function seasonTables(): SeasonTables {
  tables ??= JSON.parse(readFileSync(new URL('../../data/seasons/tables.json', import.meta.url), 'utf8'));
  return tables!;
}

/** The chance for a year; years past the table reuse its last value, years before it its first. */
function chance(p: Record<string, number>, y: number): number {
  const ys = Object.keys(p).map(Number), lo = Math.min(...ys), hi = Math.max(...ys);
  return p[String(Math.min(hi, Math.max(lo, y)))];
}

const after = (t: CivilDate, m: number, d: number) => t.m > m || (t.m === m && t.d > d);

/** The last year a season can fall in: the year of the horizon birthday. */
export const lastYear = (birth: CivilDate, horizonYears: number) => birth.y + horizonYears;

/** Expected number of summers left whose hottest day stays under the threshold (35 °C at Zürich). */
export function summersLeft(birth: CivilDate, horizonYears: number, today: CivilDate, t = seasonTables()): number {
  let sum = 0;
  for (let y = after(today, 8, 31) ? today.y + 1 : today.y; y <= lastYear(birth, horizonYears); y++) sum += chance(t.summer.p, y);
  return sum;
}

/** Expected number of springs left in which Kyoto's cherry trees reach full bloom in April. */
export function springsLeft(birth: CivilDate, horizonYears: number, today: CivilDate, t = seasonTables()): number {
  let sum = 0;
  for (let y = after(today, 4, 30) ? today.y + 1 : today.y; y <= lastYear(birth, horizonYears); y++) sum += chance(t.spring.p, y);
  return sum;
}

/**
 * Weeks of skiing left: `perWinter` weeks in every winter that is not over yet and starts before
 * you turn `untilAge`. Winter Y/Y+1 is over on 30 April of Y+1.
 */
export function skiWeeksLeft(birth: CivilDate, today: CivilDate, untilAge: number, perWinter: number): { weeks: number; winters: number } {
  const first = today.m >= 5 ? today.y : today.y - 1;
  const winters = Math.max(0, birth.y + untilAge - first);
  return { weeks: winters * perWinter, winters };
}

/** Years until the glacier is projected to be gone, and the age you turn that year. */
export function glacierLeft(birth: CivilDate, today: CivilDate, t = seasonTables()): { years: number; goneYear: number; ageThen: number } {
  const goneYear = t.glacier.goneYear;
  return { years: Math.max(0, goneYear - today.y), goneYear, ageThen: goneYear - birth.y };
}
