// The flight view: an orthographic globe with the Zürich -> Shanghai great circle, the plane at the
// fraction of life lived, and the elapsed flight time underneath. Greyscale, on black.
import { createRequire } from 'node:module';
import { geoOrthographic, geoPath, geoGraticule10, type GeoProjection, type GeoPermissibleObjects } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology } from 'topojson-specification';
import { ZRH, PVG, FLIGHT_MINUTES, route, flightAt, formatElapsed, formatPosition, type LonLat } from '../core/flight.ts';
import { FACE_FONT_FAMILY } from './font.ts';
import { captionSvg } from './caption.ts';
import { svgToPng } from './png.ts';
import { escapeXml } from './lock.ts';

// The free area of the home screen at 1179 x 2556 (x 300-880, y 505-1635), as fractions.
const STAGE = { x: 300 / 1179, y: 505 / 2556, w: 580 / 1179, h: 1130 / 2556 };
const C = { bg: '#000', sphere: '#0e0e0e', graticule: '#1d1d1d', land: '#3a3a3a', rim: '#2a2a2a', ahead: '#777', flown: '#fff', plane: '#c4c4c4', head: '#f2f2f2', sub: '#8a8a8a' };
// Plane silhouette pointing along +x, in 1179-wide pixels.
const PLANE = 'M26 0C26 -2 23 -3.2 19 -3.2L5 -3.2L-8 -24L-14 -24L-6 -3.2L-19 -3.2L-25 -11L-29 -11L-25.5 -2L-27 0L-25.5 2L-29 11L-25 11L-19 3.2L-6 3.2L-14 24L-8 24L5 3.2L19 3.2C23 3.2 26 2 26 0Z';

let land: GeoPermissibleObjects | undefined;
function landShape(): GeoPermissibleObjects {
  if (!land) {
    const topo = createRequire(import.meta.url)('world-atlas/land-50m.json') as Topology;
    land = feature(topo, topo.objects.land) as GeoPermissibleObjects;
  }
  return land;
}

type Layout = { k: number; r: number; cx: number; cy: number };

function layout(W: number, H: number): Layout {
  const k = W / 1179;
  const r = 0.475 * STAGE.w * W;
  const block = 2 * r + 0.207 * W; // globe + three text lines
  const cy = STAGE.y * H + (STAGE.h * H - block) / 2 + r;
  return { k, r, cx: (STAGE.x + STAGE.w / 2) * W, cy };
}

/** The globe's projection at this size, centred on the middle of the route. */
export function flightProjection(W: number, H: number): GeoProjection {
  const { r, cx, cy } = layout(W, H);
  const [lon, lat] = route(0.5) as LonLat;
  return geoOrthographic().scale(r).translate([cx, cy]).rotate([-lon, -lat]);
}

const along = (from: number, to: number): LonLat[] => {
  const pts: LonLat[] = [];
  for (let t = from; t < to; t += 0.01) pts.push(route(t) as LonLat);
  pts.push(route(to) as LonLat);
  return pts;
};

function text(s: string, x: number, y: number, size: number, fill: string): string {
  return `<text xml:space="preserve" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-family="${FACE_FONT_FAMILY}" font-size="${size.toFixed(1)}" fill="${fill}">${escapeXml(s)}</text>`;
}

export function renderFlightSvg(o: { width: number; height: number; fraction: number; horizonYears?: number }): string {
  const { width: W, height: H } = o;
  const { k, r, cx, cy } = layout(W, H);
  const proj = flightProjection(W, H);
  const path = geoPath(proj).digits(1);
  const d = (g: GeoPermissibleObjects) => path(g) ?? '';
  const { minutes, position } = flightAt(o.fraction);
  const f = Math.min(1, Math.max(0, o.fraction));
  const [px, py] = proj(position)!;
  const [qx, qy] = f < 1 ? proj(route(Math.min(1, f + 0.01)) as LonLat)! : proj(route(0.99) as LonLat)!.map((v, i) => 2 * [px, py][i] - v);
  const angle = (Math.atan2(qy - py, qx - px) * 180) / Math.PI;
  const out = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`,
    `<rect width="${W}" height="${H}" fill="${C.bg}"/>`,
    `<path d="${d({ type: 'Sphere' })}" fill="${C.sphere}"/>`,
    `<path d="${d(geoGraticule10())}" fill="none" stroke="${C.graticule}" stroke-width="${(1.2 * k).toFixed(2)}"/>`,
    `<path d="${d(landShape())}" fill="${C.land}"/>`,
    `<path d="${d({ type: 'Sphere' })}" fill="none" stroke="${C.rim}" stroke-width="${(2 * k).toFixed(2)}"/>`,
    `<path d="${d({ type: 'LineString', coordinates: along(f, 1) })}" fill="none" stroke="${C.ahead}" stroke-width="${(3 * k).toFixed(2)}" stroke-dasharray="${(10 * k).toFixed(1)} ${(10 * k).toFixed(1)}"/>`,
  ];
  if (f > 0) out.push(`<path d="${d({ type: 'LineString', coordinates: along(0, f) })}" fill="none" stroke="${C.flown}" stroke-width="${(5 * k).toFixed(2)}" stroke-linecap="round"/>`);
  for (const [code, at] of [['ZRH', ZRH], ['PVG', PVG]] as const) {
    const [x, y] = proj(at)!;
    out.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(8 * k).toFixed(1)}" fill="${C.flown}"/>`);
    out.push(text(code, x, y - 30 * k, 30 * k, C.flown));
  }
  out.push(`<g id="plane" transform="translate(${px.toFixed(2)} ${py.toFixed(2)}) rotate(${angle.toFixed(1)})"><path d="${PLANE}" transform="scale(${k.toFixed(4)})" fill="${C.plane}" stroke="#000" stroke-width="1.6" stroke-linejoin="round"/></g>`);
  out.push(text(formatElapsed(minutes), cx, cy + r + 0.10 * W, 0.078 * W, C.head));
  out.push(text(`into an ${formatElapsed(FLIGHT_MINUTES)} flight`, cx, cy + r + 0.155 * W, 0.025 * W, C.sub));
  out.push(text(formatPosition(position), cx, cy + r + 0.192 * W, 0.025 * W, C.sub));
  out.push(captionSvg(`if your ${o.horizonYears ?? 100} years were this flight`, W, H));
  out.push('</svg>');
  return out.join('');
}

export function renderFlightPng(o: { width: number; height: number; fraction: number; horizonYears?: number }): Buffer {
  return svgToPng(renderFlightSvg(o), o.width);
}
