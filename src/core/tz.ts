// Decides which time zone "today" is computed in. This is deliberately the
// single place that makes the decision: today it reads the `tz` the iOS
// Shortcut sends; later it can read a location service instead.
import type { CivilDate } from './weeks.ts';

export type Zone = { kind: 'iana'; id: string } | { kind: 'offset'; minutes: number };

const OFFSET = /^(?:GMT|UTC)?\s*([+-])(\d{1,2})(?::?(\d{2}))?$/i;

function parseOffset(s: string): number | null {
  if (/^(Z|UTC|GMT)$/i.test(s)) return 0;
  const m = OFFSET.exec(s);
  if (!m) return null;
  const h = Number(m[2]);
  const min = m[3] === undefined ? 0 : Number(m[3]);
  if (h > 14 || min > 59) return null;
  return (m[1] === '-' ? -1 : 1) * (h * 60 + min);
}

function canonicalIana(s: string): string | null {
  if (!/^[A-Za-z][A-Za-z0-9_+\-/]*$/.test(s)) return null;
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone: s }).resolvedOptions().timeZone;
  } catch {
    return null;
  }
}

export function resolveZone(param: string | null | undefined, fallback: string): { zone: Zone; usedFallback: boolean } {
  // An unencoded '+' in a query string decodes to a space ("tz=+08:00" arrives as " 08:00"), so a
  // space directly before the offset digits is read back as '+'.
  const s = (param ?? '').replace(/^(\s*(?:GMT|UTC)?) (?=\d)/i, '$1+').trim();
  if (s !== '') {
    const minutes = parseOffset(s);
    if (minutes !== null) return { zone: { kind: 'offset', minutes }, usedFallback: false };
    const id = canonicalIana(s);
    if (id !== null) return { zone: { kind: 'iana', id }, usedFallback: false };
  }
  return { zone: { kind: 'iana', id: fallback }, usedFallback: true };
}

export function zoneLabel(zone: Zone): string {
  if (zone.kind === 'iana') return zone.id;
  const sign = zone.minutes < 0 ? '-' : '+';
  const a = Math.abs(zone.minutes);
  return `UTC${sign}${String(Math.floor(a / 60)).padStart(2, '0')}:${String(a % 60).padStart(2, '0')}`;
}

export function localToday(now: Date, zone: Zone): CivilDate {
  if (zone.kind === 'offset') {
    const t = new Date(now.getTime() + zone.minutes * 60_000);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
  }
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone.id, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(now);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { y: get('year'), m: get('month'), d: get('day') };
}
