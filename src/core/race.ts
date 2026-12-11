// The race analogy: your years as one race, by race time. Legs are drawn from GPX tracks;
// transitions only take time. Within a segment the pace is even.
import { geoLength, geoInterpolate } from 'd3-geo';
import type { LonLat } from './flight.ts';

export type { LonLat };
export type RaceLeg = { kind: 'leg'; name: string; km: number; minutes: number; track: LonLat[] };
export type RaceTransition = { kind: 'transition'; name: string; minutes: number };
export type RaceSegment = RaceLeg | RaceTransition;
export type RacePosition = {
  km: number;             // overall km covered
  totalKm: number;
  index: number;          // segment index; segments.length when finished
  legFraction: number;    // 0-1 within the current leg (1 in a transition or when finished)
  markerLeg: number;      // index of the most recent leg started (it gets the dot)
  markerFraction: number; // that leg's fraction (1 once it is behind us)
};

const EARTH_KM = 6371.0088;
const EPS = 1e-9; // float error must never drop a km

/** Track points from GPX `<trkpt>` elements, as [lon, lat], whatever the attribute order or quotes. */
export function readGpx(xml: string): LonLat[] {
  const pts: LonLat[] = [];
  for (const [, attrs] of xml.matchAll(/<trkpt\b([^>]*)>/g)) {
    const lat = /\blat\s*=\s*["']([-\d.eE+]+)["']/.exec(attrs);
    const lon = /\blon\s*=\s*["']([-\d.eE+]+)["']/.exec(attrs);
    if (lat && lon) pts.push([Number(lon[1]), Number(lat[1])]);
  }
  return pts;
}

const segKm = (a: LonLat, b: LonLat) => geoLength({ type: 'LineString', coordinates: [a, b] }) * EARTH_KM;

export function trackKm(track: LonLat[]): number {
  let km = 0;
  for (let i = 1; i < track.length; i++) km += segKm(track[i - 1], track[i]);
  return km;
}

/** The track up to fraction `t` (clamped to 0-1) of its drawn length. */
export function cutAt(track: LonLat[], t: number): LonLat[] {
  const f = Math.min(1, Math.max(0, t));
  if (f >= 1) return track.slice();
  let want = f * trackKm(track);
  const out: LonLat[] = [track[0]];
  for (let i = 1; i < track.length; i++) {
    const d = segKm(track[i - 1], track[i]);
    if (want <= d) {
      if (want > 0) out.push(geoInterpolate(track[i - 1], track[i])(d > 0 ? want / d : 0) as LonLat);
      return out;
    }
    want -= d;
    out.push(track[i]);
  }
  return out;
}

export function raceAt(segments: RaceSegment[], fraction: number): RacePosition {
  const f = Math.min(1, Math.max(0, fraction));
  const totalKm = segments.reduce((a, s) => a + (s.kind === 'leg' ? s.km : 0), 0);
  const totalMin = segments.reduce((a, s) => a + s.minutes, 0);
  const elapsed = f * totalMin;
  let start = 0, km = 0, markerLeg = segments.findIndex((s) => s.kind === 'leg');
  let markerFraction = 0;
  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    if (f < 1 && elapsed < start + s.minutes) {
      if (s.kind === 'leg') {
        const legFraction = (elapsed - start) / s.minutes;
        return { km: km + legFraction * s.km, totalKm, index: i, legFraction, markerLeg: i, markerFraction: legFraction };
      }
      return { km, totalKm, index: i, legFraction: 1, markerLeg, markerFraction };
    }
    start += s.minutes;
    if (s.kind === 'leg') {
      km += s.km;
      markerLeg = i;
      markerFraction = 1;
    }
  }
  return { km: totalKm, totalKm, index: segments.length, legFraction: 1, markerLeg, markerFraction };
}

/** 113 -> "113", 1.9 -> "1.9". */
export function formatKm(km: number): string {
  return String(Number(km.toFixed(1)));
}

export function raceText(segments: RaceSegment[], pos: RacePosition): { headline: string; sub: string } {
  const headline = `km ${Math.floor(pos.km + EPS)}`;
  const of = `of ${formatKm(pos.totalKm)} · `;
  const s = segments[pos.index];
  if (!s) return { headline, sub: `${of}finished` };
  if (s.kind === 'transition') return { headline, sub: `${of}in ${s.name}` };
  const into = pos.legFraction * s.km;
  const shown = s.km < 10 ? (Math.floor(into * 10 + EPS) / 10).toFixed(1) : String(Math.floor(into + EPS));
  return { headline, sub: `${of}${shown} km into the ${s.name}` };
}
