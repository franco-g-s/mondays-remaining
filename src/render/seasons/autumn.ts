// Autumn: the Rhône Glacier on real terrain, its outline in 1850, today, and the approximate
// 2050 and 2070 rings. The map is precomputed by scripts/data/rhone-map.ts into design pixels.
import { readFileSync } from 'node:fs';
import { glacierLeft } from '../../core/seasons.ts';
import { stage, page, textBlock, text, f1 } from '../stage.ts';
import { svgToPng } from '../png.ts';
import { scene, count, type SeasonInput } from './common.ts';

const Y0 = 1330;

export type RhoneMap = {
  center: [number, number]; radius: number;
  terrain: { m: number; d: string }[];
  outlines: Record<'1850' | '2023' | '2050' | '2070', string>;
  labels: Record<'1850' | '2023' | '2050' | '2070', [number, number]>;
};
let map: RhoneMap | null = null;
export function rhoneMap(): RhoneMap {
  map ??= JSON.parse(readFileSync(new URL('../../../data/seasons/rhone-map.json', import.meta.url), 'utf8'));
  return map!;
}

export function autumnText(o: SeasonInput): { head: string; sub: string; last: string } {
  const { years, goneYear, ageThen } = glacierLeft(o.cfg.birthDate, o.today);
  return { head: count(years, 'year'), sub: 'of Rhône Glacier left', last: years > 0 ? `gone around ${goneYear}, when you are ${ageThen}` : `projected gone around ${goneYear}` };
}

function glacier(m: RhoneMap): string {
  const [cx, cy] = m.center, o = m.outlines;
  const index = (c: { m: number }) => c.m % 500 === 0;
  let s = `<g clip-path="url(#stage)">`;
  for (const c of m.terrain) s += `<path d="${c.d}" fill="none" stroke="${index(c) ? '#4a4a4a' : '#262626'}" stroke-width="${index(c) ? 1.6 : 1}"/>`;
  s += `<path d="${o['2023']}" fill="#141414"/><g clip-path="url(#icenow)">`;
  for (const c of m.terrain) s += `<path d="${c.d}" fill="none" stroke="${index(c) ? '#9a9a9a' : '#5e5e5e'}" stroke-width="${index(c) ? 1.5 : 1}"/>`;
  s += `</g>`;
  s += `<path d="${o['1850']}" fill="none" stroke="#8a8a8a" stroke-width="1.6" stroke-dasharray="7 6"/>`;
  s += `<path d="${o['2023']}" fill="none" stroke="#f2f2f2" stroke-width="2.6"/>`;
  s += `<path d="${o['2050']}" fill="none" stroke="#c4c4c4" stroke-width="1.6" stroke-dasharray="2 5" stroke-linecap="round"/>`;
  s += `<path d="${o['2070']}" fill="none" stroke="#8a8a8a" stroke-width="1.6" stroke-dasharray="1 6" stroke-linecap="round"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${m.radius}" fill="url(#vig)"/></g>`;
  for (const [key, label, col] of [['1850', '1850', '#8a8a8a'], ['2023', 'today', '#f2f2f2'], ['2050', '2050', '#8a8a8a'], ['2070', '2070', '#8a8a8a']] as const) {
    const [x, y] = m.labels[key];
    s += `<line x1="${f1(x + 6)}" y1="${f1(y)}" x2="${f1(x + 40)}" y2="${f1(y)}" stroke="#5f5f5f" stroke-width="1"/>` + text(label, x + 48, y, 24, col, 'start');
  }
  return s;
}

export function renderAutumnSvg(o: SeasonInput): string {
  const st = stage(o.width, o.height), m = rhoneMap();
  const [cx, cy] = m.center;
  const defs = `<clipPath id="stage"><circle cx="${cx}" cy="${cy}" r="${m.radius}"/></clipPath><clipPath id="icenow"><path d="${m.outlines['2023']}"/></clipPath>
    <radialGradient id="vig" cx="0.5" cy="0.5" r="0.5"><stop offset="0.72" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="1"/></radialGradient>`;
  const { head, sub, last } = autumnText(o);
  return page(st, scene(st, Y0, glacier(m)) + textBlock(st, head, sub, last, Y0), 'if your autumns were a glacier', defs);
}

export function renderAutumnPng(o: SeasonInput): Buffer {
  return svgToPng(renderAutumnSvg(o), o.width);
}
