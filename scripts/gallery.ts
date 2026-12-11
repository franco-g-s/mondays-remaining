// Renders the lock screen and every home view for examples/config.json (a made-up person born
// 1999-03-03) on a fixed day, into docs/gallery/, at half size. The README shows these.
//   node scripts/gallery.ts
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadConfig } from '../src/config.ts';
import { allViews } from '../src/views/registry.ts';
import { lifeStats } from '../src/core/weeks.ts';
import { renderLockSvg } from '../src/render/lock.ts';
import { svgToPng } from '../src/render/png.ts';

export const GALLERY_DAY = { y: 2026, m: 12, d: 8 };
export const GALLERY_DIR = 'docs/gallery';
/** The file a view's gallery image goes to: `rabbit:percent` becomes `rabbit-percent.png`. */
export const galleryFile = (id: string) => `${GALLERY_DIR}/${id.replace(':', '-')}.png`;
/** The views the gallery shows: all of them (each rabbit saying is its own view) but the static image. */
export const galleryViews = () => allViews().filter((v) => v.id !== 'static');

function main() {
  const cfg = loadConfig('examples/config.json', { WEEKS_TOKEN: 'x'.repeat(32) });
  const width = 590, height = 1278, today = GALLERY_DAY;
  const stats = lifeStats(cfg.birthDate, cfg.horizonYears, today);
  mkdirSync(GALLERY_DIR, { recursive: true });
  writeFileSync(galleryFile('lock'), svgToPng(renderLockSvg({ width, height, birth: cfg.birthDate, today, usableYears: cfg.usableYears, stamp: '2026-12-08 Europe/Zurich' }), width));
  for (const v of galleryViews()) {
    writeFileSync(galleryFile(v.id), v.render({ width, height, cfg, today, fraction: stats.fraction, weeksLived: stats.weeksLived }));
    console.log(galleryFile(v.id));
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
