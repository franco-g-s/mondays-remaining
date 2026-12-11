// A course as one line: where you are on it after a share of your life, and what to say about it.
import { geoLength, geoInterpolate } from 'd3-geo';
import type { LonLat } from './flight.ts';

export type { LonLat };
const EARTH_KM = 6371.0088;
const segRad = (a: LonLat, b: LonLat) => geoLength({ type: 'LineString', coordinates: [a, b] });

export function lineKm(c: LonLat[]): number {
  let r = 0;
  for (let i = 1; i < c.length; i++) r += segRad(c[i - 1], c[i]);
  return r * EARTH_KM;
}

/** Splits a line at share `t` (0-1) of its length: the part done, the rest, the point, the segment index. */
export function cutLine(c: LonLat[], t: number): { done: LonLat[]; rest: LonLat[]; at: LonLat; index: number } {
  const total = c.slice(1).reduce((s, p, i) => s + segRad(c[i], p), 0);
  const want = Math.min(1, Math.max(0, t)) * total;
  let d = 0;
  for (let q = 1; q < c.length; q++) {
    const seg = segRad(c[q - 1], c[q]);
    if (d + seg >= want && seg > 0) {
      const at = geoInterpolate(c[q - 1], c[q])((want - d) / seg) as LonLat;
      return { done: [...c.slice(0, q), at], rest: [at, ...c.slice(q)], at, index: q };
    }
    d += seg;
  }
  const last = c[c.length - 1];
  return { done: [...c], rest: [last, last], at: last, index: c.length - 1 };
}

export type CourseKind = 'climb' | 'lap' | 'time' | 'downhill' | 'marathon';
export type Course = {
  /** `caption` ends the line "if <horizonYears> years were …": "a lap of Suzuka". */
  id: string; name: string; caption: string; kind: CourseKind; coords: LonLat[];
  /** Screen rotation in degrees (climbs and downhills), worked out by scripts/data/courses.ts. */
  angle?: number;
  overpass?: boolean;
  officialKm?: number;
  officialM?: number;
  bends?: { at: number[]; official: number };
  /** Named stretches by the km where each ends (marathon: the boroughs). */
  stretches?: [number, string][];
  /** Names set beside the line: [km, text, side (-1 left, 1 right)]. */
  labels?: [number, string, number][];
  /** Mark "start" and "finish" at the line's ends. */
  ends?: boolean;
  source: string; licence: string;
};

const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const tenths = (km: number) => (Math.floor(km * 10 + 1e-9) / 10).toFixed(1);

/** Headline and sub line for a course at share `f` of the way. */
export function courseText(c: Course, f: number): { head: string; sub: string } {
  f = Math.min(1, Math.max(0, f));
  if (c.kind === 'climb') {
    const L = lineKm(c.coords), pos = f * L * 1000;
    const det = c.bends!.at, passed = det.filter((m) => m <= pos).length;
    const left = Math.round(c.bends!.official * (1 - passed / det.length)); // detected bends scaled to the official count
    const toGo = L - pos / 1000;
    return { head: `${left} ${left === 1 ? 'bend' : 'bends'}`, sub: toGo < 0.05 ? 'at the top' : `to the top · ${toGo.toFixed(1)} km to go` };
  }
  if (c.kind === 'lap') {
    const L = c.officialKm ?? lineKm(c.coords), pos = f * L;
    return { head: `km ${tenths(pos)}`, sub: `of ${L.toFixed(1)} · ${Math.max(0, L - pos).toFixed(1)} km to go` };
  }
  if (c.kind === 'time') {
    const done = Math.round(f * 24 * 60), left = 24 * 60 - done;
    const hm = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
    return { head: `hour ${hm(done)}`, sub: `of 24 · ${Math.floor(left / 60)} h ${String(left % 60).padStart(2, '0')} to go` };
  }
  if (c.kind === 'marathon') {
    const L = c.officialKm!, km = f * L;
    const where = (c.stretches ?? []).find(([end]) => km < end)?.[1] ?? c.stretches?.at(-1)?.[1];
    return { head: `km ${tenths(km)}`, sub: `${Math.max(0, L - km).toFixed(1)} km to go${where ? ` · ${where}` : ''}` };
  }
  const L = c.officialM!, pos = Math.round(f * L);
  return { head: `${thousands(pos)} m`, sub: `of ${thousands(L)} · ${thousands(L - pos)} m to go` };
}
