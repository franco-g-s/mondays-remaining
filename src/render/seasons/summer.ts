// Summer: an ice cream melting in the heat; the scoop slumps with the share of life lived.
// Drawn in design pixels (1179 x 2556) and scaled as one group.
import { summersLeft, lastYear } from '../../core/seasons.ts';
import { stage, page, textBlock, f1 } from '../stage.ts';
import { svgToPng } from '../png.ts';
import { noise, scene, count, type SeasonInput } from './common.ts';

const Y0 = 1370;
const cx = 590, top = 935, tip = 1200, half = 98;

export function summerText(o: SeasonInput): { head: string; sub: string; last: string } {
  const { cfg, today } = o;
  const n = Math.round(summersLeft(cfg.birthDate, cfg.horizonYears, today));
  return { head: count(n, 'summer'), sub: 'left under 35 °C', last: `your last summer: ${lastYear(cfg.birthDate, cfg.horizonYears)}` };
}

const DEFS = `
    <radialGradient id="cream" cx="0.36" cy="0.22" r="0.85"><stop offset="0" stop-color="#ffffff"/><stop offset="0.35" stop-color="#ececec"/><stop offset="0.75" stop-color="#b5b5b5"/><stop offset="1" stop-color="#6e6e6e"/></radialGradient>
    <linearGradient id="drip" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a9a9a"/><stop offset="0.4" stop-color="#efefef"/><stop offset="1" stop-color="#8a8a8a"/></linearGradient>
    <linearGradient id="cone" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a4a4a"/><stop offset="0.35" stop-color="#5e5e5e"/><stop offset="1" stop-color="#1c1c1c"/></linearGradient>
    <radialGradient id="pool" cx="0.45" cy="0.4" r="0.6"><stop offset="0" stop-color="#e6e6e6"/><stop offset="1" stop-color="#7a7a7a"/></radialGradient>
    <clipPath id="conec"><path d="M${cx - half} ${top} L${cx + half} ${top} L${cx} ${tip} Z"/></clipPath>
    <filter id="blur"><feGaussianBlur stdDeviation="7"/></filter><filter id="soft"><feGaussianBlur stdDeviation="2"/></filter>`;

/** The cone, the scoop slumped by `slump` (0-1), its drips, a falling drop and the pool. */
function iceCream(slump: number): string {
  let s = `<ellipse cx="${cx + 10}" cy="1268" rx="120" ry="16" fill="#1c1c1c" filter="url(#blur)"/>`;
  s += `<path d="M${cx - half} ${top} L${cx + half} ${top} L${cx} ${tip} Z" fill="url(#cone)"/>`;
  let grid = '';
  for (let k = -14; k <= 14; k++) { const o = k * 22; grid += `M${cx + o - 160} ${top - 40}l260 300M${cx + o + 160} ${top - 40}l-260 300`; }
  s += `<path d="${grid}" clip-path="url(#conec)" stroke="#121212" stroke-width="3.5"/>`;
  s += `<path d="${grid}" clip-path="url(#conec)" stroke="#7a7a7a" stroke-width="1" stroke-opacity="0.45" transform="translate(1.6 -1.6)"/>`;
  s += `<path d="M${cx - half} ${top} L${cx} ${tip} L${cx + half} ${top}" fill="none" stroke="#000" stroke-opacity="0.5" stroke-width="2"/>`;
  // the scoop as one silhouette: a ragged dome, sides bulging over the rim, a melting underside with drips
  const rx = 122 + 16 * slump, ry = 102 - 24 * slump, sy = 862 + 24 * slump;
  let d = '';
  for (let k = 0; k <= 48; k++) {
    const a = Math.PI + (k / 48) * Math.PI, rr = 1 + 0.03 * (noise(Math.cos(a) * 2 + 3, Math.sin(a) * 2 + 3) - 0.5) * 2;
    d += `${k ? 'L' : 'M'}${f1(cx + Math.cos(a) * rx * rr)} ${f1(sy + Math.sin(a) * ry * rr)}`;
  }
  const under = (x: number) => top + 12 + 7 * Math.sin((x - cx) / 13) + 5 * noise((x - cx) / 25 + 9, 1.5);
  d += `C${f1(cx + rx + 6)} ${f1(sy + 50)} ${f1(cx + rx - 6)} ${f1(top + 6)} ${f1(cx + rx - 26)} ${f1(under(cx + rx - 26))}`;
  const drips: [number, number, number][] = [[96, 70, 13], [66, 22, 16], [38, 128, 12], [6, 210, 15], [-26, 40, 17], [-58, 104, 12], [-90, 30, 15]];
  let x = cx + rx - 26;
  for (const [dx, len, w] of drips) {
    const xc = cx + dx, l = xc + w / 2, rgt = xc - w / 2, y1 = under(xc) + len, b = w * 0.6, lean = -dx * 0.08;
    for (; x > l; x -= 5) d += `L${f1(x)} ${f1(under(x))}`;
    d += `C${f1(l - 1)} ${f1(under(l) + len * 0.4)} ${f1(xc + b + lean)} ${f1(y1 - b * 1.8)} ${f1(xc + b + lean)} ${f1(y1)}`;
    d += `A ${f1(b)} ${f1(b)} 0 0 1 ${f1(xc - b + lean)} ${f1(y1)}`;
    d += `C${f1(xc - b + lean)} ${f1(y1 - b * 1.8)} ${f1(rgt + 1)} ${f1(under(rgt) + len * 0.4)} ${f1(rgt)} ${f1(under(rgt))}`;
    x = rgt;
  }
  for (; x > cx - rx + 26; x -= 5) d += `L${f1(x)} ${f1(under(x))}`;
  d += `C${f1(cx - rx + 6)} ${f1(top + 6)} ${f1(cx - rx - 6)} ${f1(sy + 50)} ${f1(cx - rx)} ${f1(sy)}Z`;
  s += `<path d="${d}" fill="url(#cream)"/>`;
  for (const [dx, len, w] of drips) s += `<circle cx="${f1(cx + dx - dx * 0.08 - w * 0.2)}" cy="${f1(under(cx + dx) + len - w * 0.1)}" r="${f1(w * 0.18)}" fill="#fff" opacity="0.85"/>`;
  // highlight on the scoop
  s += `<path d="M${cx - 70} ${f1(sy - ry * 0.25)} C${cx - 72} ${f1(sy - ry * 0.6)} ${cx - 46} ${f1(sy - ry * 0.8)} ${cx - 14} ${f1(sy - ry * 0.86)}" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none" opacity="0.8" filter="url(#soft)"/>`;
  // a drop falling from the tip and the pool beneath
  s += `<path d="M${cx + 4} 1218 C${cx + 4} 1218 ${cx - 6} 1234 ${cx - 6} 1240 A 10 10 0 0 0 ${cx + 14} 1240 C${cx + 14} 1234 ${cx + 4} 1218 ${cx + 4} 1218Z" fill="#e2e2e2"/>`;
  s += `<path d="M${cx - 92} 1272 C${cx - 96} 1258 ${cx - 40} 1252 ${cx + 6} 1254 C${cx + 60} 1252 ${cx + 104} 1258 ${cx + 96} 1272 C${cx + 70} 1284 ${cx - 60} 1286 ${cx - 92} 1272Z" fill="url(#pool)"/>`;
  s += `<path d="M${cx - 50} 1262 Q${cx - 10} 1257 ${cx + 30} 1261" stroke="#fff" stroke-width="2.5" fill="none" opacity="0.8" stroke-linecap="round"/>`;
  return s;
}

export function renderSummerSvg(o: SeasonInput): string {
  const st = stage(o.width, o.height);
  const { head, sub, last } = summerText(o);
  const slump = Math.min(1, Math.max(0, o.fraction));
  return page(st, scene(st, Y0, iceCream(slump)) + textBlock(st, head, sub, last, Y0), 'if your summers were an ice cream', DEFS);
}

export function renderSummerPng(o: SeasonInput): Buffer {
  return svgToPng(renderSummerSvg(o), o.width);
}
