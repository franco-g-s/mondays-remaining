import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { renderStaticHomePng } from '../src/render/home-static.ts';
import { svgToPng, pngSize } from '../src/render/png.ts';

const dir = mkdtempSync(join(tmpdir(), 'mr-home-'));
const img = join(dir, 'home.png');
writeFileSync(img, svgToPng('<svg xmlns="http://www.w3.org/2000/svg" width="920" height="2000"><rect width="920" height="2000" fill="#777"/></svg>', 920));

test('scales the image to exactly the requested size', () => {
  assert.deepEqual(pngSize(renderStaticHomePng(img, 1179, 2556)), { width: 1179, height: 2556 });
  assert.deepEqual(pngSize(renderStaticHomePng(img, 1290, 2796)), { width: 1290, height: 2796 });
});

test('missing or non-image files throw instead of returning a blank image', () => {
  assert.throws(() => renderStaticHomePng(join(dir, 'missing.png'), 1179, 2556));
  const txt = join(dir, 'x.png');
  writeFileSync(txt, 'hello');
  assert.throws(() => renderStaticHomePng(txt, 1179, 2556), /PNG or JPEG/);
});

// Final review #2: a truncated image must fail loudly, not render as a black wallpaper.
test('truncated PNG or JPEG throws instead of rendering black', () => {
  const good = svgToPng('<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50"><rect width="50" height="50" fill="#777"/></svg>', 50);
  const cut = join(dir, 'cut.png');
  writeFileSync(cut, Buffer.concat([good.subarray(0, 40), Buffer.from('garbage-garbage-garbage')]));
  assert.throws(() => renderStaticHomePng(cut, 1179, 2556), /corrupt|truncated/);
  const half = join(dir, 'half.png');
  writeFileSync(half, good.subarray(0, Math.floor(good.length / 2)));
  assert.throws(() => renderStaticHomePng(half, 1179, 2556), /corrupt|truncated/);
  const jpg = join(dir, 'cut.jpg');
  writeFileSync(jpg, Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a]));
  assert.throws(() => renderStaticHomePng(jpg, 1179, 2556), /corrupt|truncated/);
});
