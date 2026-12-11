// Shared pieces of the picture views: the page, the three-line text block and the marker.
// Positions are designed at 1179 x 2556 and scale with the screen: x and sizes by k = W / 1179,
// y by H / 2556, so the block sits between the same icon rows on any phone.
import { FACE_FONT_FAMILY } from './font.ts';
import { captionSvg } from './caption.ts';
import { escapeXml } from './lock.ts';

export const DESIGN = { W: 1179, H: 2556 } as const;
export const COLORS = { bg: '#000', done: '#f2f2f2', ahead: '#3c3c3c', head: '#f2f2f2', sub: '#8a8a8a', last: '#5f5f5f', faint: '#1c1c1c' } as const;

export type Stage = { W: number; H: number; k: number; x: (x: number) => number; y: (y: number) => number };
export function stage(W: number, H: number): Stage {
  const k = W / DESIGN.W, ky = H / DESIGN.H;
  return { W, H, k, x: (x) => x * k, y: (y) => y * ky };
}

export const f1 = (n: number) => n.toFixed(1);

export function text(s: string, x: number, y: number, size: number, fill: string, anchor = 'middle', extra = ''): string {
  return `<text xml:space="preserve" x="${f1(x)}" y="${f1(y)}" text-anchor="${anchor}" dominant-baseline="central" font-family="${FACE_FONT_FAMILY}" font-size="${size.toFixed(1)}" fill="${fill}"${extra ? ' ' + extra : ''}>${escapeXml(s)}</text>`;
}

/**
 * Headline (92 px), sub line (29 px) 76 px below it and a last line (26 px) at +114: the gap
 * clears the headline's descenders. `y0` is the headline's centre in design pixels.
 */
export function textBlock(st: Stage, head: string, sub: string, last = '', y0 = 1340): string {
  const cx = st.W / 2, y = st.y(y0), k = st.k;
  return text(head, cx, y, 92 * k, COLORS.head) + text(sub, cx, y + 76 * k, 29 * k, COLORS.sub) + (last ? text(last, cx, y + 114 * k, 26 * k, COLORS.last) : '');
}

/** The "you are here" dot with a soft halo. */
export function marker(st: Stage, x: number, y: number): string {
  const k = st.k;
  return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(17 * k)}" fill="${COLORS.done}" opacity="0.16"/><circle id="marker" cx="${f1(x)}" cy="${f1(y)}" r="${f1(8 * k)}" fill="${COLORS.done}"/>`;
}

/** The caption most picture views use: "if 100 years were the Tour", with your horizonYears. */
export const yearsCaption = (horizonYears: number, what: string) => `if ${horizonYears} years were ${what}`;

/** A full page: black background, the body, then the caption in the strip above the Search pill. */
export function page(st: Stage, body: string, caption: string, defs = ''): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${st.W}" height="${st.H}" viewBox="0 0 ${st.W} ${st.H}">${defs ? `<defs>${defs}</defs>` : ''}<rect width="${st.W}" height="${st.H}" fill="${COLORS.bg}"/>${body}${captionSvg(caption, st.W, st.H)}</svg>`;
}
