// The rabbit view: an image with a watch whose blank face carries this week's saying, and a
// one-line caption in the strip under the icons.
import { readFileSync } from 'node:fs';
import { svgToPng, pngSize } from './png.ts';
import { mimeOf } from './home-static.ts';
import { FACE_FONT_FAMILY } from './font.ts';
import { captionSvg } from './caption.ts';
import { fitFontSize, inkBounds } from './text.ts';
import { escapeXml } from './lock.ts';
import type { Saying } from '../core/sayings.ts';

/**
 * The watch face on the source image, in its pixels. `rotation` turns the ellipse's x axis
 * clockwise (degrees); `up` is where 12 o'clock points, clockwise from straight up; text stands
 * along it. `textOffsetY` places the centre of the text's ink along `up` (fraction of the radius, negative = up).
 */
export type Slot = { cx: number; cy: number; rx: number; ry: number; rotation: number; textOffsetY: number; up: number };

const INK = '#2a2622';
const LINE_GAP = 0.15;
const FACE_BOX = { w: 140, h: 110 };       // in a circle of radius 100

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export function imageDataUrl(path: string): { href: string; width: number; height: number } {
  const buf = readFileSync(path);
  if (!buf.subarray(0, 8).equals(PNG_SIG)) throw new Error('rabbit image must be a PNG file');
  mimeOf(buf); // structure check: a truncated file must not render as an empty image
  const { width, height } = pngSize(buf);
  return { href: `data:image/png;base64,${buf.toString('base64')}`, width, height };
}

/** Scale and offset of an image drawn with preserveAspectRatio="xMidYMid slice". */
export function coverTransform(imgW: number, imgH: number, W: number, H: number): { s: number; ox: number; oy: number } {
  const s = Math.max(W / imgW, H / imgH);
  return { s, ox: (W - imgW * s) / 2, oy: (H - imgH * s) / 2 };
}

/** Lines stacked around `cy`; with `centreInk`, the block's visible ink (not its em boxes) is centred there. */
function lines(texts: string[], size: number, x: number, cy: number, fill: string, family: string, centreInk = false): string {
  const pitch = size * (1 + LINE_GAP);
  const ys = texts.map((_, i) => cy + (i - (texts.length - 1) / 2) * pitch);
  if (centreInk) {
    const ink = texts.map((t) => inkBounds(t, size, family));
    const top = Math.min(...ys.map((y, i) => y + ink[i].top)), bottom = Math.max(...ys.map((y, i) => y + ink[i].bottom));
    const shift = cy - (top + bottom) / 2;
    ys.forEach((_, i) => { ys[i] += shift; });
  }
  return texts.map((t, i) => {
    const y = ys[i];
    return `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" text-anchor="middle" dominant-baseline="central" font-family="${family}" font-size="${size.toFixed(2)}" fill="${fill}">${escapeXml(t)}</text>`;
  }).join('');
}

export function renderRabbitSvg(o: { width: number; height: number; image: string; slot: Slot; saying: Saying }): string {
  const { width: W, height: H, slot } = o;
  const img = imageDataUrl(o.image);
  const { s, ox, oy } = coverTransform(img.width, img.height, W, H);
  const cx = slot.cx * s + ox, cy = slot.cy * s + oy, rx = slot.rx * s, ry = slot.ry * s;
  // circle (r = 100) -> rotate(phi) -> scale(rx/100, ry/100) -> rotate(rotation): phi puts the circle's up on 12 o'clock
  const d = ((slot.up - slot.rotation) * Math.PI) / 180;
  const phi = (Math.atan2(slot.ry * Math.sin(d), slot.rx * Math.cos(d)) * 180) / Math.PI;
  const faceSize = fitFontSize(o.saying.face, FACE_BOX.w, FACE_BOX.h, LINE_GAP, FACE_FONT_FAMILY);
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`
    + `<rect width="${W}" height="${H}" fill="#000"/>`
    + `<image x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice" xlink:href="${img.href}"/>`
    + `<g transform="translate(${cx.toFixed(2)} ${cy.toFixed(2)}) rotate(${slot.rotation}) scale(${(rx / 100).toFixed(4)} ${(ry / 100).toFixed(4)}) rotate(${phi.toFixed(3)})">`
    + lines(o.saying.face, faceSize, 0, slot.textOffsetY * 100, INK, FACE_FONT_FAMILY, true)
    + `</g>`
    + captionSvg(o.saying.caption, W, H)
    + `</svg>`;
}

export function renderRabbitPng(o: { width: number; height: number; image: string; slot: Slot; saying: Saying }): Buffer {
  return svgToPng(renderRabbitSvg(o), o.width);
}
