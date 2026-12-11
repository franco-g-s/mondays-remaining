// Spring: Kyoto's cherry-blossom full-bloom dates since 812 (dots and a smoothed trend) above
// "now", and below it the projected bloom day for each of your springs with its range, crossing
// into March. Drawn in design pixels (1179 x 2556) and scaled as one group.
import { springsLeft, lastYear, seasonTables } from '../../core/seasons.ts';
import { stage, page, textBlock, text, f1 } from '../stage.ts';
import { svgToPng } from '../png.ts';
import { scene, count, type SeasonInput } from './common.ts';

const Y0 = 1330;
// The chart box in design pixels, and its day-of-year range: 21 Mar to 5 May.
const CX0 = 370, CX1 = 860, CY0 = 590, CY1 = 1160, D0 = 80, D1 = 125;
const YN = CY0 + 0.8 * (CY1 - CY0); // the "now" line: history above, your springs below
/** Bloom on day 90.5 or earlier is March (day 91 is 1 April). */
const APRIL = 90.5;

export function springText(o: SeasonInput): { head: string; sub: string; last: string } {
  const { cfg, today } = o;
  const n = Math.round(springsLeft(cfg.birthDate, cfg.horizonYears, today));
  return { head: count(n, 'spring'), sub: 'left with April blossom', last: `Kyoto cherry trees · your last spring: ${lastYear(cfg.birthDate, cfg.horizonYears)}` };
}

type Proj = { mid: number; lo: number; hi: number };

/** The first projected year whose mean bloom day is in March. */
export function marchYear(projection: Record<string, Proj>): number | undefined {
  return Object.keys(projection).map(Number).sort((a, b) => a - b).find((y) => projection[y].mid < APRIL);
}

function chart(now: number, L: number): string {
  const t = seasonTables().spring;
  const K = t.history.filter(([y]) => y <= now);
  const first = t.history[0][0], histEnd = t.history[t.history.length - 1][0];
  const pys = Object.keys(t.projection).map(Number), pLo = Math.min(...pys), pHi = Math.max(...pys);
  const P = (y: number) => t.projection[String(Math.min(pHi, Math.max(pLo, y)))];
  const future = L > now;
  const dx = (dd: number) => CX0 + ((dd - D0) / (D1 - D0)) * (CX1 - CX0);
  const yearY = (y: number) => (y <= now ? CY0 + ((y - first) / Math.max(1, now - first)) * (YN - CY0) : YN + ((y - now) / Math.max(1, L - now)) * (CY1 - YN));

  let s = '';
  for (const [lab, dd] of [['21 Mar', 80], ['1 Apr', 91], ['15 Apr', 105], ['1 May', 121]] as const) {
    s += `<line x1="${f1(dx(dd))}" y1="${CY0 - 10}" x2="${f1(dx(dd))}" y2="${CY1 + 10}" stroke="#1c1c1c" stroke-width="1.2"/>` + text(lab, dx(dd), CY1 + 40, 22, '#5f5f5f');
  }
  const ticks = [900, 1100, 1300, 1500, 1700, 1900].filter((y) => yearY(y) < YN - 30);
  if (future) ticks.push(L);
  for (const yy of ticks) s += `<line x1="${CX0 - 8}" y1="${f1(yearY(yy))}" x2="${CX0}" y2="${f1(yearY(yy))}" stroke="#3a3a3a" stroke-width="1.2"/>` + text(String(yy), CX0 - 16, yearY(yy), 21, '#4a4a4a', 'end');
  for (const [y, v] of K) s += `<circle cx="${f1(dx(v))}" cy="${f1(yearY(y))}" r="2.2" fill="#d0d0d0" opacity="${(0.35 + 0.55 * ((y - first) / Math.max(1, histEnd - first))).toFixed(2)}"/>`;
  // trend: a Gaussian-weighted mean of the recorded years (narrowing towards the present), only where 10+ records lie within 60 years
  let mean = '';
  for (let y = 830; y <= Math.min(now, histEnd); y += 4) {
    let sw = 0, sv = 0, n = 0;
    for (const [k, val] of K) { const sg = 40 - 28 * Math.min(1, Math.max(0, (y - 1900) / 110)), w = Math.exp(-(((k - y) / sg) ** 2) / 2); if (Math.abs(k - y) < 60) n++; sw += w; sv += w * val; }
    if (n < 10) continue;
    mean += `${mean ? 'L' : 'M'}${f1(dx(sv / sw))} ${f1(yearY(y))}`;
  }
  if (mean) s += `<path d="${mean}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += `<line x1="${CX0 - 8}" y1="${f1(YN)}" x2="${CX1}" y2="${f1(YN)}" stroke="#3a3a3a" stroke-width="1" stroke-dasharray="3 6"/>` + text('now', CX1 + 8, YN, 21, '#8a8a8a', 'start');
  if (future) {
    // the projection: mean bloom day for each of your springs, with the range across models and warming paths
    const ys = Array.from({ length: L - now + 1 }, (_, q) => now + q);
    s += `<line x1="${f1(dx(APRIL))}" y1="${f1(YN)}" x2="${f1(dx(APRIL))}" y2="${CY1 + 10}" stroke="#5f5f5f" stroke-width="1.2"/>`;
    s += `<g clip-path="url(#chart)">`;
    s += `<path d="M${ys.map((y) => `${f1(dx(P(y).hi))} ${f1(yearY(y))}`).join(' L')} L${[...ys].reverse().map((y) => `${f1(dx(P(y).lo))} ${f1(yearY(y))}`).join(' L')}Z" fill="#fff" fill-opacity="0.16"/>`;
    s += `<path d="M${ys.map((y) => `${f1(dx(P(y).mid))} ${f1(yearY(y))}`).join(' L')}" stroke="#fff" stroke-width="2.6" fill="none" stroke-dasharray="6 6" stroke-linecap="round"/>`;
    s += `</g>`;
    const cross = marchYear(t.projection);
    if (cross !== undefined && cross >= now && cross <= L) {
      s += `<circle cx="${f1(dx(APRIL))}" cy="${f1(yearY(cross))}" r="5" fill="#000" stroke="#f2f2f2" stroke-width="2"/>` + text(`~${cross}: March`, dx(APRIL) + 16, yearY(cross) + 7, 22, '#f2f2f2', 'start');
    }
  }
  // the earliest bloom on record
  if (K.length) {
    const [eyr, eday] = K.reduce((b, r) => (r[1] <= b[1] ? r : b));
    const ey = yearY(eyr), ex = dx(eday);
    s += `<circle cx="${f1(ex)}" cy="${f1(ey)}" r="6" fill="#000" stroke="#f2f2f2" stroke-width="2.4"/>`;
    s += `<line x1="${f1(ex)}" y1="${f1(ey - 10)}" x2="${f1(ex)}" y2="${f1(ey - 120)}" stroke="#8a8a8a" stroke-width="1"/>` + text(`${eyr}: earliest`, ex - 4, ey - 160, 22, '#f2f2f2', 'start') + text(`since ${first}`, ex - 4, ey - 134, 22, '#f2f2f2', 'start');
  }
  return s;
}

/** The projection stays inside the chart even when far-future years fall before 21 March. */
const DEFS = `<clipPath id="chart"><rect x="${CX0}" y="${CY0 - 10}" width="${CX1 + 60 - CX0}" height="${CY1 + 20 - CY0}"/></clipPath>`;

export function renderSpringSvg(o: SeasonInput): string {
  const st = stage(o.width, o.height);
  const { head, sub, last } = springText(o);
  const body = chart(o.today.y, lastYear(o.cfg.birthDate, o.cfg.horizonYears));
  return page(st, scene(st, Y0, body) + textBlock(st, head, sub, last, Y0), 'if your springs were cherry blossoms', DEFS);
}

export function renderSpringPng(o: SeasonInput): Buffer {
  return svgToPng(renderSpringSvg(o), o.width);
}
