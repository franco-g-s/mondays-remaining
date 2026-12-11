// The flight analogy: your 100 years as one Zürich -> Shanghai flight, flown along the great circle.
import { geoInterpolate } from 'd3-geo';

export type LonLat = [number, number];

export const ZRH: LonLat = [8.5492, 47.4581];   // Zürich airport
export const PVG: LonLat = [121.8052, 31.1443]; // Shanghai Pudong
export const FLIGHT_MINUTES = 11 * 60 + 50;

export const route = geoInterpolate(ZRH, PVG);

/** Where the plane is after `fraction` (0-1, clamped) of the flight. */
export function flightAt(fraction: number): { minutes: number; position: LonLat } {
  const f = Math.min(1, Math.max(0, fraction));
  return { minutes: f * FLIGHT_MINUTES, position: route(f) as LonLat };
}

/** Whole minutes elapsed: 144.9 -> "2 h 24". */
export function formatElapsed(minutes: number): string {
  const m = Math.floor(minutes);
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
}

export function formatPosition([lon, lat]: LonLat): string {
  return `${Math.abs(lat).toFixed(1)}° ${lat < 0 ? 'S' : 'N'}  ${Math.abs(lon).toFixed(1)}° ${lon < 0 ? 'W' : 'E'}`;
}
