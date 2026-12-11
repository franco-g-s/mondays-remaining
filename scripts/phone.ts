// Renders the README's "on a phone" examples: the made-up person's wallpapers (see gallery.ts)
// under real iOS 26 lock and home screen UI, into docs/gallery/phone/, at half size.
//   node scripts/phone.ts
//
// The UI layers in scripts/phone/ are screenshots of an iOS 26.5 Simulator (iPhone 16, 1179x2556,
// no Apple ID, nothing personal on it) with a plain black wallpaper: the Simulator draws photo
// wallpapers as black, which here is useful, because every wallpaper this project makes is black
// outside its picture. The UI is laid over each wallpaper with a screen blend, so text and glass
// show the wallpaper through them as they do on the phone, and the app icons, which are opaque on
// the phone, are laid over it as they are.
//
// The lock screen's date line is the one thing redrawn: the Simulator cannot run Scriptable, so
// the built widget script (scriptable/) is run in a shim for the same day, and its text is set
// after iOS's own "Tue 8", in SF Pro semibold where iOS draws the date. SF Pro is drawn by macOS
// itself (scripts/phone/date-line.swift), so this script needs a Mac with Swift; the font is not
// part of the repo. Set this way, "Thu Dec 10" lands within 3 px of the Simulator's own.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadConfig } from '../src/config.ts';
import { findView } from '../src/views/registry.ts';
import { lifeStats } from '../src/core/weeks.ts';
import { renderLockSvg } from '../src/render/lock.ts';
import { svgToPng } from '../src/render/png.ts';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildScriptable } from './build-scriptable.ts';
import { runScriptable } from './scriptable-shim.ts';
import { GALLERY_DAY, GALLERY_DIR } from './gallery.ts';

export const PHONE_DIR = `${GALLERY_DIR}/phone`;
/** The home views shown on a phone: one of each kind. */
export const PHONE_HOME_VIEWS = ['flight', 'rabbit:mondaysLeft', 'winter', 'suzuka'];
export const phoneFile = (name: string) => `${PHONE_DIR}/${name.replace(':', '-')}.png`;

const W = 1179, H = 2556, OUT = 590;
/** iPhone 16 display corner radius, 55 pt at 3x. */
const CORNER = 165;
/** Where the app icons sit in the home screen capture (px, 3x): four columns, three rows, and the dock. */
const ICON = 192, ICON_R = 46;
const ICON_CELLS: [number, number][] = [
  ...[85, 357, 631, 903].map((x) => [x, 240] as [number, number]),
  [85, 536], [903, 536], [85, 832], [903, 832],
  [366, 2260], [624, 2260],
];

/** The iOS date line in the lock capture (px, 3x): centred, baseline, size and grey, measured. */
const DATE_LINE = { baseline: 300, size: 67, grey: 0.616, hide: { x: 200, y: 225, w: 780, h: 100 } };
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** What the lock screen's date line says on the gallery day: iOS's "Tue 8", then the widget's text. */
export function galleryDateLine(birth: string): string {
  const { y, m, d } = GALLERY_DAY;
  const r = runScriptable(buildScriptable(), birth, { now: [y, m - 1, d, 9, 41] });
  if (r.texts.length !== 1) throw new Error(`widget said ${JSON.stringify(r.texts)}`);
  return `${WEEKDAYS[new Date(y, m - 1, d).getDay()]} ${d} ${r.texts[0]}`;
}

const dataUri = (png: Buffer) => `data:image/png;base64,${png.toString('base64')}`;

function composite(wallpaper: Buffer, ui: Buffer, icons: [number, number][], dateLine?: string): Buffer {
  const wp = dataUri(wallpaper), u = dataUri(ui);
  const inset = 3;
  const iconRects = icons.map(([x, y]) => `<rect x="${x + inset}" y="${y + inset}" width="${ICON - 2 * inset}" height="${ICON - 2 * inset}" rx="${ICON_R}"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs><clipPath id="screen"><rect width="${W}" height="${H}" rx="${CORNER}"/></clipPath>${icons.length ? `<clipPath id="icons">${iconRects}</clipPath>` : ''}</defs>
<g clip-path="url(#screen)">
<rect width="${W}" height="${H}" fill="#000"/>
<image width="${W}" height="${H}" xlink:href="${wp}"/>
<g style="mix-blend-mode:screen"><image width="${W}" height="${H}" xlink:href="${u}"/>${dateLine ? `<rect x="${DATE_LINE.hide.x}" y="${DATE_LINE.hide.y}" width="${DATE_LINE.hide.w}" height="${DATE_LINE.hide.h}" fill="#000"/>
<image width="${W}" height="${H}" xlink:href="${dataUri(drawDateLine(dateLine))}"/>` : ''}</g>
${icons.length ? `<g clip-path="url(#icons)"><image width="${W}" height="${H}" xlink:href="${u}"/></g>` : ''}
</g></svg>`;
  return svgToPng(svg, OUT);
}

/** The date line as a transparent full-screen PNG, set in SF Pro by macOS. */
function drawDateLine(text: string): Buffer {
  const dir = mkdtempSync(join(tmpdir(), 'phone-'));
  try {
    const out = join(dir, 'date-line.png');
    execFileSync('swift', ['scripts/phone/date-line.swift', text, out, String(W), String(H), String(DATE_LINE.baseline), String(DATE_LINE.size), String(DATE_LINE.grey)], { stdio: 'inherit' });
    return readFileSync(out);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function main() {
  const cfg = loadConfig('examples/config.json', { WEEKS_TOKEN: 'x'.repeat(32) });
  const today = GALLERY_DAY;
  const stats = lifeStats(cfg.birthDate, cfg.horizonYears, today);
  const lockUi = readFileSync('scripts/phone/ios-lock-ui.png');
  const homeUi = readFileSync('scripts/phone/ios-home-ui.png');
  mkdirSync(PHONE_DIR, { recursive: true });

  const lock = svgToPng(renderLockSvg({ width: W, height: H, birth: cfg.birthDate, today, usableYears: cfg.usableYears, stamp: '2026-12-08 Europe/Zurich' }), W);
  const b = cfg.birthDate, birth = `${b.y}-${String(b.m).padStart(2, '0')}-${String(b.d).padStart(2, '0')}`;
  writeFileSync(phoneFile('lock'), composite(lock, lockUi, [], galleryDateLine(birth)));
  console.log(phoneFile('lock'));
  for (const id of PHONE_HOME_VIEWS) {
    const v = findView(id);
    if (!v) throw new Error(`unknown view ${id}`);
    const wall = v.render({ width: W, height: H, cfg, today, fraction: stats.fraction, weeksLived: stats.weeksLived });
    writeFileSync(phoneFile(id), composite(wall, homeUi, ICON_CELLS));
    console.log(phoneFile(id));
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
