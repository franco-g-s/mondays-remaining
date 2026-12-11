// The one-line caption in the strip between the last icon row and the Search pill.
import { FONT_FAMILY } from './font.ts';
import { fitFontSize } from './text.ts';
import { escapeXml } from './lock.ts';

const COLOR = '#9a9a9a';
const Y = 0.773;                      // centre of the strip, fraction of height
const BOX = { w: 0.8, h: 0.03 };      // fractions of width / height

export function captionSvg(text: string, W: number, H: number): string {
  const size = fitFontSize([text], BOX.w * W, BOX.h * H);
  return `<text x="${(W / 2).toFixed(2)}" y="${(Y * H).toFixed(2)}" text-anchor="middle" dominant-baseline="central" font-family="${FONT_FAMILY}" font-size="${size.toFixed(2)}" fill="${COLOR}">${escapeXml(text)}</text>`;
}
