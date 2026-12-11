// Text measurement with the bundled font, so type can be fitted to a box before drawing.
import { Resvg } from '@resvg/resvg-js';
import { FONT_FILES, FONT_FAMILY } from './font.ts';
import { escapeXml } from './lock.ts';

const REF = 100;
const cache = new Map<string, number>();

/** Ink width of `text` set in the bundled font at `fontSize` (resvg scales outlines linearly). */
export function textWidth(text: string, fontSize: number, family = FONT_FAMILY): number {
  if (text === '') return 0;
  const key = `${family}\n${text}`;
  let w = cache.get(key);
  if (w === undefined) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${REF * text.length * 2}" height="${REF * 3}">`
      + `<text x="${REF}" y="${REF * 2}" font-family="${family}" font-size="${REF}">${escapeXml(text)}</text></svg>`;
    const box = new Resvg(svg, { font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: FONT_FAMILY } }).getBBox();
    if (!box) throw new Error('font did not render');
    w = box.width;
    cache.set(key, w);
  }
  return (w * fontSize) / REF;
}

const inkCache = new Map<string, { top: number; bottom: number }>();

/** Ink extent of `text` at `fontSize`, relative to a y anchor drawn with dominant-baseline="central" (negative = above). */
export function inkBounds(text: string, fontSize: number, family = FONT_FAMILY): { top: number; bottom: number } {
  if (text === '') return { top: 0, bottom: 0 };
  const key = `${family}\n${text}`;
  let b = inkCache.get(key);
  if (b === undefined) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${REF * text.length * 2}" height="${REF * 3}">`
      + `<text x="${REF}" y="${REF * 1.5}" dominant-baseline="central" font-family="${family}" font-size="${REF}">${escapeXml(text)}</text></svg>`;
    const box = new Resvg(svg, { font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: FONT_FAMILY } }).getBBox();
    if (!box) throw new Error('font did not render');
    b = { top: box.y - REF * 1.5, bottom: box.y + box.height - REF * 1.5 };
    inkCache.set(key, b);
  }
  return { top: (b.top * fontSize) / REF, bottom: (b.bottom * fontSize) / REF };
}

/** Largest font size at which every line fits `maxWidth` and the block (lines × size × (1 + lineGap)) fits `maxHeight`. */
export function fitFontSize(lines: string[], maxWidth: number, maxHeight: number, lineGap = 0.15, family = FONT_FAMILY): number {
  const widest = Math.max(...lines.map((l) => textWidth(l, REF, family)));
  const byWidth = widest > 0 ? (maxWidth * REF) / widest : Infinity;
  const byHeight = maxHeight / (lines.length * (1 + lineGap));
  return Math.min(byWidth, byHeight);
}
