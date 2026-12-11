import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderLockSvg } from '../src/render/lock.ts';
import { svgToPng, pngSize, FONT_OPTIONS } from '../src/render/png.ts';
import { Resvg } from '@resvg/resvg-js';

const B = { y: 1999, m: 3, d: 3 };
const T = { y: 2026, m: 12, d: 8 }; // row 27, col 40; row 27's New Year column is 43
const W = 1179, H = 2556;
const svg = renderLockSvg({ width: W, height: H, birth: B, today: T, stamp: '2026-12-08 Europe/Zurich' });
const count = (re: RegExp) => (svg.match(re) ?? []).length;

test('one element per week of a 100-year grid: 5199 dots and the skull', () => {
  assert.equal(count(/<circle /g), 5199);
  assert.equal(count(/<g id="skull"/g), 1);
});

test('this week is a single hollow white ring at row 27, col 40', () => {
  const rings = svg.match(/<circle [^>]*fill="none"[^>]*>/g) ?? [];
  assert.equal(rings.length, 1);
  assert.match(rings[0], /stroke="#fff"/);
  const margin = 0.089 * W, top = 0.266 * H, px = (W - 2 * margin) / 51, py = (0.867 * H - top) / 99;
  assert.match(rings[0], new RegExp(`cx="${(margin + 40 * px).toFixed(1)}"`));
  assert.match(rings[0], new RegExp(`cy="${(top + 27 * py).toFixed(1)}"`));
});

test('lived, future and New Year colours', () => {
  // 27*52+40 = 1444 lived weeks; one New Year dot in each of rows 0-26 is among them.
  assert.equal(count(/fill="#e9e9e9"/g), 1417);
  assert.equal(count(/fill="#9a9a9a"/g), 27);
  assert.equal(count(/fill="#4a4a4a"/g), 73);
  assert.equal(count(/fill="#2b2b2b"/g), 5200 - 1 - 1417 - 27 - 73 - 1); // minus the ring and the skull
});

test('background and stamp, in a bundled font', () => {
  assert.match(svg, /<rect [^>]*fill="#0b0b0b"/);
  assert.match(svg, /<text [^>]*font-family="EB Garamond"/);
  assert.match(svg, />2026-12-08 Europe\/Zurich</);
});

test('stamp text is XML-escaped', () => {
  const s = renderLockSvg({ width: W, height: H, birth: B, today: T, stamp: '<b>&' });
  assert.match(s, />&lt;b&gt;&amp;</);
});

test('PNG has exactly the requested size', () => {
  assert.deepEqual(pngSize(svgToPng(svg, W)), { width: W, height: H });
  const big = renderLockSvg({ width: 1290, height: 2796, birth: B, today: T, stamp: 'x' });
  assert.deepEqual(pngSize(svgToPng(big, 1290)), { width: 1290, height: 2796 });
});

test('pngSize rejects non-PNG data', () => {
  assert.throws(() => pngSize(Buffer.from('not a png at all, not at all')));
});

test('the New Year marker is one straight column, at the column 1 January most often falls in', () => {
  const ny = svg.match(/<circle [^>]*fill="#(9a9a9a|4a4a4a)"[^>]*>/g) ?? [];
  assert.equal(ny.length, 100);
  const xs = new Set(ny.map((c) => /cx="([^"]+)"/.exec(c)![1]));
  assert.equal(xs.size, 1, `New Year dots in ${xs.size} columns`);
});

test('years from usableYears on are a dimmer grey', () => {
  const u = renderLockSvg({ width: W, height: H, birth: B, today: T, stamp: 'x', usableYears: 75 });
  const n = (re: RegExp) => (u.match(re) ?? []).length;
  // rows 75-99: 25 x 52 dots, one New Year dot per row, the last dot is the skull
  assert.equal(n(/fill="#1a1a1a"/g), 25 * 52 - 25 - 1);
  assert.equal(n(/fill="#333333"/g), 25);
  assert.equal(n(/fill="#4a4a4a"/g), 73 - 25);
  assert.equal(n(/fill="#2b2b2b"/g), 5200 - 1 - 1417 - 27 - 73 - (25 * 52 - 25));
});

test('the last dot is a red skull, 1.55x a dot, its cranium level with the row', () => {
  const margin = 0.089 * W, top = 0.266 * H, px = (W - 2 * margin) / 51, py = (0.867 * H - top) / 99, r = 0.36 * Math.min(px, py);
  const g = /<g id="skull" transform="translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)">.*?<\/g>/.exec(svg);
  assert.ok(g, 'skull group');
  assert.match(g[0], /fill="#c0392b"/);
  const cx = margin + 51 * px, cy = top + 99 * py;
  assert.ok(Math.abs(Number(g[1]) - cx) < 0.1);
  const box = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${g[0]}</svg>`).getBBox()!;
  assert.ok(Math.abs(box.y - (cy - r)) < 0.5, `skull top ${box.y.toFixed(1)}, dot top ${(cy - r).toFixed(1)}`);
  assert.ok(Math.abs(box.width - 1.56 * 1.55 * r) < 0.5, `skull ${box.width.toFixed(1)} wide`);
  assert.ok(box.y + box.height > cy + r, 'the jaw hangs below the row');
});

// System fonts cost ~1 s per render to scan; everything drawn uses the two bundled fonts.
test('renders never load system fonts', () => {
  assert.equal(FONT_OPTIONS.loadSystemFonts, false);
});
