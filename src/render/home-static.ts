// Release 1 home screen: a fixed image, cover-scaled to the phone's size.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { svgToPng } from './png.ts';

const CORRUPT = 'home image is corrupt or truncated';

// resvg silently skips an <image> it cannot decode and would return a black wallpaper,
// so the file's structure is checked here and a broken file fails loudly instead.
function checkPng(buf: Buffer): void {
  let pos = 8;
  let first = true;
  const idat: Buffer[] = [];
  while (pos + 12 <= buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('latin1', pos + 4, pos + 8);
    if (pos + 12 + len > buf.length) break;
    if (first && type !== 'IHDR') break;
    first = false;
    if (type === 'IDAT') idat.push(buf.subarray(pos + 8, pos + 8 + len));
    if (type === 'IEND') {
      try {
        inflateSync(Buffer.concat(idat));
      } catch {
        throw new Error(CORRUPT);
      }
      return;
    }
    pos += 12 + len;
  }
  throw new Error(CORRUPT);
}

function checkJpeg(buf: Buffer): void {
  // The end-of-image marker; tolerate a little trailing padding.
  const end = buf.lastIndexOf(Buffer.from([0xff, 0xd9]));
  if (end < 4 || buf.length - end > 16) throw new Error(CORRUPT);
}

/** MIME type of a complete PNG or JPEG; throws on anything else or on a truncated file. */
export function mimeOf(buf: Buffer): string {
  if (buf.length > 8 && buf[0] === 0x89 && buf.toString('latin1', 1, 4) === 'PNG') {
    checkPng(buf);
    return 'image/png';
  }
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    checkJpeg(buf);
    return 'image/jpeg';
  }
  throw new Error('home image must be a PNG or JPEG file');
}

export function renderStaticHomePng(imagePath: string, width: number, height: number): Buffer {
  const buf = readFileSync(imagePath);
  const href = `data:${mimeOf(buf)};base64,${buf.toString('base64')}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`
    + `<rect width="${width}" height="${height}" fill="#000"/>`
    + `<image x="0" y="0" width="${width}" height="${height}" preserveAspectRatio="xMidYMid slice" xlink:href="${href}"/></svg>`;
  return svgToPng(svg, width);
}
