// The lock screen: 52 columns x 100 rows, one row per year of life, starting
// at the Monday of each birthday week. Layout fractions come from the
// approved mockup at 1179 x 2556: the grid sits between the clock and the
// bottom controls, which iOS draws on top.
// The ring for this week wins over everything, including the skull.
import { gridPosition, newYearMarkerCol, type CivilDate } from '../core/weeks.ts';
import { FACE_FONT_FAMILY } from './font.ts';

const COLS = 52;
const ROWS = 100;
const COLOR = {
  bg: '#0b0b0b', lived: '#e9e9e9', future: '#2b2b2b', nyLived: '#9a9a9a', nyFuture: '#4a4a4a', ring: '#fff', stamp: '#3a3a3a',
  unusable: '#1a1a1a', nyUnusable: '#333333', skull: '#c0392b',
};
// A skull in a circle of radius 1 (y down), eye sockets and nose cut out with evenodd. Its
// cranium top is at -0.88; drawn SKULL_SCALE x a dot and lowered so that top meets the dots'.
const SKULL = 'M-0.78 -0.1A0.78 0.78 0 0 1 0.78 -0.1L0.78 0.2Q0.78 0.42 0.48 0.47L0.48 0.82L-0.48 0.82L-0.48 0.47Q-0.78 0.42 -0.78 0.2Z'
  + 'M-0.54 0a0.22 0.22 0 1 0 0.44 0a0.22 0.22 0 1 0 -0.44 0Z'
  + 'M0.1 0a0.22 0.22 0 1 0 0.44 0a0.22 0.22 0 1 0 -0.44 0Z'
  + 'M0 0.22L0.09 0.4L-0.09 0.4Z';
const SKULL_SCALE = 1.55;
const SKULL_TOP = 0.88;

export function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** `usableYears`: rows from this age on are drawn dimmer. The last dot is a red skull. */
export function renderLockSvg(o: { width: number; height: number; birth: CivilDate; today: CivilDate; stamp: string; usableYears?: number }): string {
  const { width: W, height: H } = o;
  const margin = 0.089 * W;
  const top = 0.266 * H;
  const px = (W - 2 * margin) / (COLS - 1);
  const py = (0.867 * H - top) / (ROWS - 1);
  const r = 0.36 * Math.min(px, py);
  const cur = gridPosition(o.birth, o.today);
  const f = (n: number) => n.toFixed(1);
  const out: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`,
    `<rect x="0" y="0" width="${W}" height="${H}" fill="${COLOR.bg}"/>`,
  ];
  const ny = newYearMarkerCol(o.birth);
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const cx = f(margin + col * px);
      const cy = f(top + row * py);
      if (row === cur.row && col === cur.col) {
        out.push(`<circle cx="${cx}" cy="${cy}" r="${f(1.55 * r)}" fill="none" stroke="${COLOR.ring}" stroke-width="${f(0.6 * r)}"/>`);
        continue;
      }
      if (row === ROWS - 1 && col === COLS - 1) {
        out.push(`<g id="skull" transform="translate(${cx} ${f(top + row * py + (SKULL_TOP * SKULL_SCALE - 1) * r)}) scale(${(SKULL_SCALE * r).toFixed(2)})"><path d="${SKULL}" fill="${COLOR.skull}" fill-rule="evenodd"/></g>`);
        continue;
      }
      const lived = row < cur.row || (row === cur.row && col < cur.col);
      const unusable = !lived && o.usableYears !== undefined && row >= o.usableYears;
      const fill = col === ny
        ? (lived ? COLOR.nyLived : unusable ? COLOR.nyUnusable : COLOR.nyFuture)
        : lived ? COLOR.lived : unusable ? COLOR.unusable : COLOR.future;
      out.push(`<circle cx="${cx}" cy="${cy}" r="${f(r)}" fill="${fill}"/>`);
    }
  }
  out.push(`<text x="${f(W / 2)}" y="${f(0.885 * H)}" text-anchor="middle" font-family="${FACE_FONT_FAMILY}" font-size="${f(0.0094 * H)}" fill="${COLOR.stamp}">${escapeXml(o.stamp)}</text>`);
  out.push('</svg>');
  return out.join('');
}
