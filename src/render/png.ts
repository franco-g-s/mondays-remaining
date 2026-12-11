import { Resvg } from '@resvg/resvg-js';
import { FONT_FILES } from './font.ts';

/** Only the bundled fonts: scanning the system's fonts costs ~1 s per render, and nothing drawn needs them. */
export const FONT_OPTIONS = { loadSystemFonts: false, fontFiles: FONT_FILES } as const;

export function svgToPng(svg: string, width: number): Buffer {
  const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: width }, font: { ...FONT_OPTIONS, fontFiles: [...FONT_FILES] }, background: 'rgba(0,0,0,0)' });
  return resvg.render().asPng();
}

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** Reads width and height from a PNG's IHDR chunk; throws if the data is not a PNG. */
export function pngSize(buf: Buffer): { width: number; height: number } {
  if (buf.length < 24 || !buf.subarray(0, 8).equals(SIGNATURE) || buf.toString('latin1', 12, 16) !== 'IHDR') throw new Error('not a PNG');
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}
