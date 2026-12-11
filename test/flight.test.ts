import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Resvg } from '@resvg/resvg-js';
import { FONT_FILES } from '../src/render/font.ts';
import { ZRH, PVG, FLIGHT_MINUTES, flightAt, formatElapsed, formatPosition } from '../src/core/flight.ts';
import { renderFlightSvg, renderFlightPng, flightProjection } from '../src/render/flight.ts';
import { pngSize } from '../src/render/png.ts';

const near = (a: number, b: number, tol = 0.01) => Math.abs(a - b) <= tol;

test('the flight runs ZRH to PVG in 11 h 50', () => {
  assert.equal(FLIGHT_MINUTES, 710);
  const a = flightAt(0), b = flightAt(1);
  assert.equal(a.minutes, 0);
  assert.equal(b.minutes, 710);
  assert.ok(near(a.position[0], ZRH[0]) && near(a.position[1], ZRH[1]));
  assert.ok(near(b.position[0], PVG[0]) && near(b.position[1], PVG[1]));
});

test('27.77 % of the flight is 3 h 17, over central Russia', () => {
  const p = flightAt(1449 / 5218);
  assert.equal(formatElapsed(p.minutes), '3 h 17');
  // great circle ZRH-PVG at 27.77 %: east of Moscow, about 55-59 N, 39-46 E
  assert.ok(p.position[1] > 55 && p.position[1] < 59, `lat ${p.position[1]}`);
  assert.ok(p.position[0] > 39 && p.position[0] < 46, `lon ${p.position[0]}`);
});

test('elapsed time and position formats', () => {
  assert.equal(formatElapsed(0), '0 h 00');
  assert.equal(formatElapsed(144.9), '2 h 24');
  assert.equal(formatElapsed(710), '11 h 50');
  assert.equal(formatPosition([32.14, 55.36]), '55.4° N  32.1° E');
  assert.equal(formatPosition([-0.46, -33.04]), '33.0° S  0.5° W');
});

const W = 1179, H = 2556;

test('the flight view: headline, sub-lines, caption, plane where the projection puts it', () => {
  const f = 1449 / 5218;
  const svg = renderFlightSvg({ width: W, height: H, fraction: f });
  assert.match(svg, /font-family="EB Garamond"[^>]*>3 h 17</);
  assert.match(svg, />into an 11 h 50 flight</);
  assert.match(svg, />\d+\.\d° N  \d+\.\d° E</);
  assert.match(svg, /font-family="IM FELL English"[^>]*>if your 100 years were this flight</);
  const m = /<g id="plane" transform="translate\(([-\d.]+) ([-\d.]+)\) rotate\(([-\d.]+)\)"/.exec(svg);
  assert.ok(m, 'plane group');
  const [x, y] = flightProjection(W, H)(flightAt(f).position)!;
  assert.ok(near(Number(m[1]), x, 0.1) && near(Number(m[2]), y, 0.1));
});

test('the globe and its text stay inside the stage; only the caption is outside it', () => {
  const png = new Resvg(renderFlightSvg({ width: W, height: H, fraction: 0.2045 }), { font: { fontFiles: FONT_FILES, loadSystemFonts: false } }).render();
  const px = png.pixels;
  const stage = { x0: 300, x1: 880, y0: 505, y1: 1635 };
  let inStage = 0, stray = 0, white = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = px[(y * W + x) * 4];
    if (v < 12) continue;
    if (x >= stage.x0 && x <= stage.x1 && y >= stage.y0 && y <= stage.y1) { inStage++; if (v > 240) white++; }
    else if (!(y >= 0.735 * H && y <= 0.81 * H)) stray++;
  }
  assert.ok(inStage > 100000, `globe drawn (${inStage} px)`);
  assert.ok(white > 500, `flown line, plane and headline drawn (${white} white px)`);
  assert.equal(stray, 0, 'nothing outside the stage but the caption');
});

test('start and end of the flight render', () => {
  for (const f of [0, 1]) assert.deepEqual(pngSize(renderFlightPng({ width: W, height: H, fraction: f })), { width: W, height: H });
});

test('the plane is a lighter grey than the white flown line, outlined in black', () => {
  const svg = renderFlightSvg({ width: W, height: H, fraction: 0.2045 });
  const plane = /<g id="plane"[^>]*><path [^>]*>/.exec(svg)![0];
  assert.match(plane, /fill="#c4c4c4"/);
  assert.match(plane, /stroke="#000"/);
});
