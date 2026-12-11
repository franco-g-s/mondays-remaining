// The race view: each leg's course line filled up to where you would be after the fraction of
// life lived, measured in race time. The longest leg is drawn large on top, the others side by
// side below, each fitted to its own panel. Greyscale, on black.
import { geoMercator, geoPath, type GeoProjection } from 'd3-geo';
import { raceAt, raceText, cutAt, formatKm, type LonLat, type RaceLeg } from '../core/race.ts';
import type { RaceConfig } from '../config.ts';
import { FACE_FONT_FAMILY } from './font.ts';
import { captionSvg } from './caption.ts';
import { svgToPng } from './png.ts';
import { escapeXml } from './lock.ts';

// The free area of the home screen at 1179 x 2556 (x 300-880, y 505-1635), as in the flight.
const STAGE = { x: 300 / 1179, y: 505 / 2556, w: 580 / 1179, h: 1130 / 2556 };
const C = { bg: '#000', ahead: '#3a3a3a', done: '#fff', label: '#6a6a6a', head: '#f2f2f2', sub: '#8a8a8a' };
// In 1179-wide pixels: room for a label above a panel, gaps, the largest panels, the text below.
const L = { label: 40, rowGap: 40, cellGap: 60, topMax: 490, lowMax: 200, head: 110, sub: 62, tail: 20, inset: 17 };

export type RacePanel = { leg: number; x0: number; y0: number; x1: number; y1: number; proj: GeoProjection; project: (p: LonLat) => [number, number] };

/** Height of a track fitted into a box `w` wide and at most `maxH` tall. */
function fittedHeight(track: LonLat[], w: number, maxH: number): number {
  const line = { type: 'LineString' as const, coordinates: track };
  const [[, y0], [, y1]] = geoPath(geoMercator().fitExtent([[0, 0], [w, maxH]], line)).bounds(line);
  return y1 - y0;
}

/**
 * Where each leg is drawn: the longest on top, the others side by side below in config order.
 * Each panel hugs its course, so a label sits just above its line, and the whole block (panels and
 * text) is centred in the stage.
 */
export function raceLayout(W: number, H: number, race: RaceConfig): { k: number; headY: number; subY: number; panels: RacePanel[] } {
  const k = W / 1179;
  const x0 = STAGE.x * W, w = STAGE.w * W;
  const inset = L.inset * k; // the marker's radius plus its outline stays inside the panel
  const legs = race.segments.map((s, i) => [s, i] as const).filter(([s]) => s.kind === 'leg') as (readonly [RaceLeg, number])[];
  const longest = legs.reduce((a, b) => (b[0].km > a[0].km ? b : a));
  const others = legs.filter((l) => l !== longest);
  const gap = L.cellGap * k;
  const cell = others.length ? (w - gap * (others.length - 1)) / others.length : 0;
  const topH = fittedHeight(longest[0].track, w - 2 * inset, L.topMax * k - 2 * inset) + 2 * inset;
  const lowHs = others.map(([leg]) => fittedHeight(leg.track, cell - 2 * inset, L.lowMax * k - 2 * inset) + 2 * inset);
  const rowH = others.length ? L.rowGap * k + L.label * k + Math.max(...lowHs) : 0;
  const block = L.label * k + topH + rowH + (L.head + L.sub + L.tail) * k;
  const y0 = STAGE.y * H + (STAGE.h * H - block) / 2 + L.label * k;
  const lowY = y0 + topH + (L.rowGap + L.label) * k;
  const boxes: [number, number, number, number, number][] = [
    [longest[1], x0, y0, x0 + w, y0 + topH],
    ...others.map(([, i], n): [number, number, number, number, number] => [i, x0 + n * (cell + gap), lowY, x0 + n * (cell + gap) + cell, lowY + lowHs[n]]),
  ];
  const panels = boxes.map(([leg, bx0, by0, bx1, by1]) => {
    const track = (race.segments[leg] as RaceLeg).track;
    const proj = geoMercator().fitExtent([[bx0 + inset, by0 + inset], [bx1 - inset, by1 - inset]], { type: 'LineString', coordinates: track });
    return { leg, x0: bx0, y0: by0, x1: bx1, y1: by1, proj, project: (p: LonLat) => proj(p) as [number, number] };
  });
  const headY = y0 + topH + rowH + L.head * k;
  return { k, headY, subY: headY + L.sub * k, panels };
}

function text(s: string, x: number, y: number, size: number, fill: string, anchor = 'middle'): string {
  return `<text xml:space="preserve" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" dominant-baseline="central" font-family="${FACE_FONT_FAMILY}" font-size="${size.toFixed(1)}" fill="${fill}">${escapeXml(s)}</text>`;
}

export function renderRaceSvg(o: { width: number; height: number; fraction: number; race: RaceConfig }): string {
  const { width: W, height: H, race } = o;
  const { k, headY, subY, panels } = raceLayout(W, H, race);
  const pos = raceAt(race.segments, o.fraction);
  const { headline, sub } = raceText(race.segments, pos);
  const stroke = `stroke-width="${(5 * k).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round" fill="none"`;
  const out = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`,
    `<rect width="${W}" height="${H}" fill="${C.bg}"/>`,
  ];
  let marker = '';
  for (const p of panels) {
    const leg = race.segments[p.leg] as RaceLeg;
    const path = geoPath(p.proj).digits(1);
    const d = (c: LonLat[]) => path({ type: 'LineString', coordinates: c }) ?? '';
    const t = p.leg < pos.index ? 1 : p.leg === pos.index ? pos.legFraction : 0;
    out.push(`<path d="${d(leg.track)}" stroke="${C.ahead}" ${stroke}/>`);
    if (t > 0) out.push(`<path d="${d(cutAt(leg.track, t))}" stroke="${C.done}" ${stroke}/>`);
    out.push(text(`${leg.name.toUpperCase()} ${formatKm(leg.km)} km`, p.x0, p.y0 - 20 * k, 24 * k, C.label, 'start'));
    if (p.leg === pos.markerLeg) {
      const c = cutAt(leg.track, pos.markerFraction);
      const [x, y] = p.project(c[c.length - 1]);
      marker = `<circle id="marker" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${(13 * k).toFixed(1)}" fill="${C.done}" stroke="#000" stroke-width="${(4 * k).toFixed(1)}"/>`;
    }
  }
  out.push(marker);
  const cx = (STAGE.x + STAGE.w / 2) * W;
  out.push(text(headline, cx, headY, 0.078 * W, C.head));
  out.push(text(sub, cx, subY, 0.025 * W, C.sub));
  out.push(captionSvg(race.caption, W, H));
  out.push('</svg>');
  return out.join('');
}

export function renderRacePng(o: { width: number; height: number; fraction: number; race: RaceConfig }): Buffer {
  return svgToPng(renderRaceSvg(o), o.width);
}
