// Optional average sleep for the waking-weeks saying, written by a job outside this repo
// (for example from a fitness tracker export). Anything doubtful reads as "unknown", and the saying then
// assumes 8 h and says so.
import { readFileSync } from 'node:fs';
import { dayNumber, civilFromDayNumber, type CivilDate } from './core/weeks.ts';

const MAX_AGE_DAYS = 21;
const MIN_NIGHTS = 14;

function parseIso(s: unknown): number | null {
  const m = typeof s === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(s) : null;
  if (!m) return null;
  const c = { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
  const n = dayNumber(c);
  const back = civilFromDayNumber(n);
  return back.y === c.y && back.m === c.m && back.d === c.d ? n : null;
}

export function readSleepHours(path: string | undefined, today: CivilDate): number | null {
  if (!path) return null;
  try {
    const raw = JSON.parse(readFileSync(path, 'utf8'));
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const { avgSleepHours: h, nights, asOf } = raw as Record<string, unknown>;
    if (typeof h !== 'number' || !Number.isFinite(h) || h < 3 || h > 14) return null;
    if (typeof nights !== 'number' || nights < MIN_NIGHTS) return null;
    const asOfDay = parseIso(asOf);
    const age = asOfDay === null ? -1 : dayNumber(today) - asOfDay;
    if (age < 0 || age > MAX_AGE_DAYS) return null;
    return h;
  } catch {
    return null;
  }
}
