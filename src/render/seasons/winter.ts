// Winter: a skier jumping across the moon inside a snow globe, one falling flake per week of
// skiing left. Drawn in design pixels (1179 x 2556) and scaled as one group.
import { skiWeeksLeft, lastYear } from '../../core/seasons.ts';
import { stage, page, textBlock, f1 } from '../stage.ts';
import { svgToPng } from '../png.ts';
import { lcg, fbm, scene, count, WINTER_SEED, type SeasonInput } from './common.ts';

const Y0 = 1340;
/** More flakes than this would be a white blur; the count in the headline is still exact. */
export const MAX_FLAKES = 400;

export function winterText(o: SeasonInput): { head: string; sub: string; last: string; weeks: number } {
  const { cfg, today } = o;
  const weeks = Math.round(skiWeeksLeft(cfg.birthDate, today, cfg.usableYears ?? cfg.horizonYears, cfg.skiWeeksPerWinter).weeks);
  const L = lastYear(cfg.birthDate, cfg.horizonYears);
  return { head: count(weeks, 'week'), sub: 'of skiing left', last: `your last winter: ${L - 1}–${String(L).slice(2)}`, weeks };
}

const gx = 590, gy = 850, r = 250;
const mx = gx + 46, my = gy - 64, mr = 96; // moon
const ground = (x: number) => gy + 112 + (x - gx) * 0.3 + 6 * Math.sin((x - gx) / 53) - 30 * Math.exp(-(((x - (gx - 138)) / 30) ** 2));
const ridge = (x: number, base: number, amp: number, sc: number, o: number) => base - amp * fbm(x / sc + o, o * 0.7);
function poly(f: (x: number) => number, bottom: number): string {
  let d = `M${gx - r} ${bottom}`;
  for (let x = gx - r; x <= gx + r; x += 4) d += `L${x} ${f1(f(x))}`;
  return d + `L${gx + r} ${bottom}Z`;
}

/** A fir as a solid silhouette with a ragged edge, snow on the upper side of each tier. */
function fir(x: number, base: number, h: number): string {
  let d = '', snow = '';
  const tiers = 6;
  for (let k = 0; k < tiers; k++) {
    const yb = base - h * 0.08 - k * (h * 0.86 / tiers), w = h * 0.3 * (1 - k / (tiers + 0.6)), tp = yb - h * 0.26;
    d += `M${f1(x - w)} ${f1(yb)} L${f1(x - w * 0.55)} ${f1(yb - h * 0.05)} L${f1(x - w * 0.7)} ${f1(yb - h * 0.02)} L${x} ${f1(tp)} L${f1(x + w * 0.7)} ${f1(yb - h * 0.02)} L${f1(x + w * 0.55)} ${f1(yb - h * 0.05)} L${f1(x + w)} ${f1(yb)} Z`;
    snow += `M${f1(x - w * 0.15)} ${f1(tp + h * 0.05)} L${f1(x + w * 0.62)} ${f1(yb - h * 0.035)}`;
  }
  return `<path d="M${x} ${base}l0 ${-h * 0.1}" stroke="#060606" stroke-width="${f1(h * 0.05)}"/><path d="${d}" fill="#070707"/><path d="${snow}" stroke="#9c9c9c" stroke-width="${f1(Math.max(1.2, h * 0.018))}" stroke-linecap="round" opacity="0.8"/>`;
}

/** The skier in a tuck, mid-air: local units, facing right, the whole figure pitched by `rot`. */
function skier(x: number, y: number, k: number, rot: number, fill: string): string {
  const cap = (pts: [number, number][], w: number) => `<path d="M${pts.map(([a, b]) => `${f1(a * k)} ${f1(b * k)}`).join(' L')}" stroke="${fill}" stroke-width="${f1(w * k)}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  let s = `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${rot})">`;
  // skis, tips turned up
  for (const [ox, oy] of [[0, 0], [3, 2.6]]) s += `<path d="M${f1((-32 + ox) * k)} ${f1(oy * k)} L${f1((33 + ox) * k)} ${f1(oy * k)} Q${f1((39 + ox) * k)} ${f1(oy * k)} ${f1((41 + ox) * k)} ${f1((oy - 4.5) * k)}" stroke="${fill}" stroke-width="${f1(2.8 * k)}" stroke-linecap="round" fill="none"/>`;
  // poles tucked back under the arms, with baskets
  s += `<path d="M${f1(25 * k)} ${f1(-34 * k)} L${f1(-20 * k)} ${f1(-47 * k)} M${f1(23 * k)} ${f1(-37 * k)} L${f1(-24 * k)} ${f1(-53 * k)}" stroke="${fill}" stroke-width="${f1(1.5 * k)}" stroke-linecap="round"/>`;
  s += `<circle cx="${f1(-17 * k)}" cy="${f1(-46 * k)}" r="${f1(2 * k)}" fill="none" stroke="${fill}" stroke-width="${f1(0.9 * k)}"/><circle cx="${f1(-21 * k)}" cy="${f1(-52 * k)}" r="${f1(2 * k)}" fill="none" stroke="${fill}" stroke-width="${f1(0.9 * k)}"/>`;
  // boots
  for (const ox of [0, 3]) s += `<path d="M${f1((-5 + ox) * k)} ${f1(-1 * k)} L${f1((8 + ox) * k)} ${f1(-1 * k)} L${f1((7 + ox) * k)} ${f1(-10 * k)} L${f1((-2 + ox) * k)} ${f1(-12 * k)} Z" fill="${fill}" stroke="${fill}" stroke-width="${f1(1.5 * k)}" stroke-linejoin="round"/>`;
  // legs: ankle, knee, hip (far leg first)
  s += cap([[4, -8], [15, -18], [-1, -30]], 8);
  s += cap([[1, -9], [12, -20], [-2, -30]], 8.5);
  s += cap([[12, -20], [-2, -30]], 10.5);
  // torso and hips as one capsule
  s += cap([[-3, -31], [10, -43]], 15.5);
  // head with helmet
  s += `<circle cx="${f1(17.5 * k)}" cy="${f1(-49.5 * k)}" r="${f1(6 * k)}" fill="${fill}"/>`;
  // arms forward, hands together in front of the knees
  s += cap([[9, -41], [17, -35], [25, -34]], 5.6);
  s += cap([[11, -43], [19, -38], [23, -37]], 5.2);
  return s + `</g>`;
}

const DEFS = `
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#030303"/><stop offset="0.55" stop-color="#151515"/><stop offset="1" stop-color="#262626"/></linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="#fff" stop-opacity="0.22"/><stop offset="0.45" stop-color="#fff" stop-opacity="0.07"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="moon" cx="0.42" cy="0.4" r="0.65"><stop offset="0" stop-color="#f4f4f4"/><stop offset="0.8" stop-color="#d6d6d6"/><stop offset="1" stop-color="#b4b4b4"/></radialGradient>
    <linearGradient id="far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3a3a"/><stop offset="1" stop-color="#161616"/></linearGradient>
    <linearGradient id="mid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232323"/><stop offset="1" stop-color="#0b0b0b"/></linearGradient>
    <linearGradient id="snow" x1="0.7" y1="0" x2="0.2" y2="1"><stop offset="0" stop-color="#b8b8b8"/><stop offset="0.35" stop-color="#7c7c7c"/><stop offset="1" stop-color="#262626"/></linearGradient>
    <radialGradient id="vig" cx="0.5" cy="0.5" r="0.5"><stop offset="0.62" stop-color="#000" stop-opacity="0"/><stop offset="0.9" stop-color="#000" stop-opacity="0.45"/><stop offset="1" stop-color="#000" stop-opacity="0.85"/></radialGradient>
    <linearGradient id="shine" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.42"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="plinth" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#050505"/><stop offset="0.22" stop-color="#1e1e1e"/><stop offset="0.36" stop-color="#4a4a4a"/><stop offset="0.48" stop-color="#1c1c1c"/><stop offset="0.8" stop-color="#0d0d0d"/><stop offset="1" stop-color="#040404"/></linearGradient>
    <linearGradient id="band" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a2a2a"/><stop offset="0.35" stop-color="#bdbdbd"/><stop offset="0.5" stop-color="#5a5a5a"/><stop offset="1" stop-color="#1a1a1a"/></linearGradient>
    <clipPath id="globe"><circle cx="${gx}" cy="${gy}" r="${r - 3}"/></clipPath>
    <filter id="b8"><feGaussianBlur stdDeviation="8"/></filter><filter id="b2"><feGaussianBlur stdDeviation="2.2"/></filter><filter id="b1"><feGaussianBlur stdDeviation="1"/></filter>`;

/** Flake positions and depths: `n` points in the globe, kept apart so they read as separate flakes. */
function flakes(n: number, rnd: () => number): [number, number, number][] {
  const pts: [number, number, number][] = [];
  const gap = 22 * Math.min(1, Math.sqrt(110 / Math.max(1, n))); // 22 px fits ~120; closer for more
  let guard = 0;
  while (pts.length < n && guard++ < 40000) {
    const x = gx + (rnd() * 2 - 1) * r, y = gy + (rnd() * 2 - 1) * r;
    if ((x - gx) ** 2 + (y - gy) ** 2 > (r - 14) ** 2) continue;
    if (pts.some(([a, b]) => (a - x) ** 2 + (b - y) ** 2 < gap * gap)) continue;
    pts.push([x, y, rnd()]);
  }
  return pts;
}

function globe(weeks: number): string {
  const rnd = lcg(WINTER_SEED);
  let t = `<ellipse cx="${gx}" cy="1206" rx="250" ry="20" fill="#202020" filter="url(#b8)"/>`;
  t += `<g clip-path="url(#globe)">`;
  t += `<rect x="${gx - r}" y="${gy - r}" width="${2 * r}" height="${2 * r}" fill="url(#sky)"/>`;
  t += `<circle cx="${mx}" cy="${my}" r="${mr * 2.3}" fill="url(#glow)"/><circle cx="${mx}" cy="${my}" r="${mr}" fill="url(#moon)"/>`;
  for (const [ax, ay, ar] of [[-30, -22, 26], [18, 14, 18], [-8, 34, 14], [34, -30, 11]]) t += `<circle cx="${mx + ax}" cy="${my + ay}" r="${ar}" fill="#bcbcbc" opacity="0.35" filter="url(#b2)"/>`;
  t += `<path d="${poly((x) => ridge(x, gy + 70, 120, 120, 3.1), gy + r)}" fill="url(#far)"/>`;
  t += `<path d="${poly((x) => ridge(x, gy + 110, 70, 70, 8.4), gy + r)}" fill="url(#mid)"/>`;
  t += fir(gx - 205, ground(gx - 205) + 8, 96) + fir(gx - 176, ground(gx - 176) + 8, 64);
  t += `<path d="${poly(ground, gy + r)}" fill="url(#snow)"/>`;
  t += fir(gx + 168, ground(gx + 168) + 8, 120) + fir(gx + 214, ground(gx + 214) + 8, 82) + fir(gx + 126, ground(gx + 126) + 8, 58);
  // powder thrown off the lip, trailing the skier's arc
  const lx = gx - 128, ly = ground(gx - 128) - 4, sx = gx + 26, sy = gy + 26;
  for (let i = 0; i < 70; i++) {
    const u = rnd() * 0.75, px = lx + (sx - 46 - lx) * u, py = ly + (sy - 24 - ly) * u - Math.sin(u * Math.PI) * 30 + (rnd() - 0.5) * 22 * (1 - u);
    t += `<circle cx="${f1(px)}" cy="${f1(py)}" r="${f1(0.6 + rnd() * 1.6)}" fill="#e6e6e6" opacity="${(0.2 + 0.5 * (1 - u) * rnd()).toFixed(2)}"/>`;
  }
  // rim light from the moon, then the silhouette
  t += `<g transform="translate(1.6 -1.6)" opacity="0.9">${skier(sx, sy, 2.05, 12, '#d8d8d8')}</g>` + skier(sx, sy, 2.05, 12, '#050505');
  // one flake per week left, as soft bokeh: far ones small and blurred, near ones larger
  for (const [x, y, z] of flakes(Math.min(MAX_FLAKES, Math.max(0, weeks)), rnd)) {
    const rr = 1.4 + z * z * 4.2;
    t += `<circle class="flake" cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr)}" fill="#fff" opacity="${(0.35 + z * 0.5).toFixed(2)}"${z < 0.45 ? ' filter="url(#b1)"' : ''}/>`;
  }
  t += `<circle cx="${gx}" cy="${gy}" r="${r}" fill="url(#vig)"/>`;
  t += `</g>`;
  // the glass: a fine rim, a broad soft highlight top-left, a sharp window glint, a faint lower reflection
  t += `<circle cx="${gx}" cy="${gy}" r="${r - 1}" fill="none" stroke="#d0d0d0" stroke-opacity="0.35" stroke-width="1.4"/>`;
  t += `<path d="M${gx - 214} ${gy - 30} A ${r - 26} ${r - 26} 0 0 1 ${gx - 40} ${gy - 220} A ${r - 4} ${r - 4} 0 0 0 ${gx - 214} ${gy - 30} Z" fill="url(#shine)" filter="url(#b2)"/>`;
  t += `<path d="M${gx - 150} ${gy - 150} q 18 -22 46 -32" stroke="#fff" stroke-opacity="0.75" stroke-width="5" stroke-linecap="round" fill="none" filter="url(#b1)"/>`;
  t += `<path d="M${gx + 120} ${gy + 200} A ${r - 18} ${r - 18} 0 0 0 ${gx + 214} ${gy + 100}" stroke="#fff" stroke-opacity="0.1" stroke-width="8" fill="none" stroke-linecap="round" filter="url(#b2)"/>`;
  // the plinth: the globe sits in a collar; a tapered turned body, a bright band, a foot
  const cy0 = gy + r - 30;
  t += `<path d="M${gx - 150} ${cy0} A 150 22 0 0 0 ${gx + 150} ${cy0} L${gx + 166} ${cy0 + 26} A 166 24 0 0 1 ${gx - 166} ${cy0 + 26} Z" fill="url(#plinth)"/>`;
  t += `<path d="M${gx - 166} ${cy0 + 26} A 166 24 0 0 0 ${gx + 166} ${cy0 + 26} L${gx + 196} ${cy0 + 92} A 196 28 0 0 1 ${gx - 196} ${cy0 + 92} Z" fill="url(#plinth)"/>`;
  t += `<path d="M${gx - 170} ${cy0 + 36} A 170 25 0 0 0 ${gx + 170} ${cy0 + 36}" stroke="url(#band)" stroke-width="3" fill="none"/>`;
  t += `<path d="M${gx - 196} ${cy0 + 92} A 196 28 0 0 0 ${gx + 196} ${cy0 + 92} L${gx + 202} ${cy0 + 108} A 202 29 0 0 1 ${gx - 202} ${cy0 + 108} Z" fill="url(#band)" opacity="0.55"/>`;
  t += `<path d="M${gx - 150} ${cy0} A 150 22 0 0 0 ${gx + 150} ${cy0}" stroke="#6a6a6a" stroke-width="1.4" fill="none"/>`;
  return t;
}

export function renderWinterSvg(o: SeasonInput): string {
  const st = stage(o.width, o.height);
  const { head, sub, last, weeks } = winterText(o);
  return page(st, scene(st, Y0, globe(weeks)) + textBlock(st, head, sub, last, Y0), 'if your winters were a snow globe', DEFS);
}

export function renderWinterPng(o: SeasonInput): Buffer {
  return svgToPng(renderWinterSvg(o), o.width);
}
