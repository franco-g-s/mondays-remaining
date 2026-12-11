import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Resvg } from '@resvg/resvg-js';
import { readGpx, trackKm, cutAt, raceAt, raceText, formatKm, type RaceSegment, type LonLat } from '../src/core/race.ts';
import { renderRaceSvg, renderRacePng, raceLayout } from '../src/render/race.ts';
import { pngSize } from '../src/render/png.ts';
import { FONT_FILES } from '../src/render/font.ts';
import { raceConfig, RACE_TRACKS } from './helpers.ts';

// Non-personal fixture: the 70.3 distances with an example set of splits, on made-up tracks.
const line = (lon: number): LonLat[] => [[lon, 47], [lon + 0.01, 47.005], [lon + 0.02, 47]];
export const SPLITS: RaceSegment[] = [
  { kind: 'leg', name: 'swim', km: 1.9, minutes: 38, track: line(8) },
  { kind: 'transition', name: 'T1', minutes: 2 },
  { kind: 'leg', name: 'bike', km: 90, minutes: 170, track: line(8.1) },
  { kind: 'transition', name: 'T2', minutes: 2 },
  { kind: 'leg', name: 'run', km: 21.1, minutes: 105, track: line(8.2) },
];
const TOTAL = 317;
const at = (minutes: number) => minutes / TOTAL;
const text = (f: number, segs = SPLITS) => raceText(segs, raceAt(segs, f));

test('the splits total 317 min and 113 km', () => {
  const minutes = SPLITS.reduce((a, s) => a + s.minutes, 0);
  assert.ok(Math.abs(minutes - TOTAL) < 1e-9);
  assert.ok(Math.abs(raceAt(SPLITS, 0.5).totalKm - 113) < 1e-9);
});

test('the fixture week (1449/5218) is km 27, 25 km into the bike', () => {
  const p = raceAt(SPLITS, 1449 / 5218);
  assert.ok(Math.abs(p.km - 27.33) <= 0.01, `km ${p.km}`);
  assert.equal(p.index, 2);
  assert.ok(Math.abs(p.legFraction - 0.2825) <= 0.001, `legFraction ${p.legFraction}`);
  assert.equal(p.markerLeg, 2);
  assert.equal(p.markerFraction, p.legFraction);
  assert.deepEqual(raceText(SPLITS, p), { headline: 'km 27', sub: 'of 113 · 25 km into the bike' });
});

test('a transition starts the moment the leg before it ends', () => {
  const segs: RaceSegment[] = [
    { kind: 'leg', name: 'swim', km: 1, minutes: 1, track: line(8) },
    { kind: 'transition', name: 'T1', minutes: 1 },
    { kind: 'leg', name: 'bike', km: 2, minutes: 2, track: line(8.1) },
  ];
  const p = raceAt(segs, 0.25); // exactly 1 of 4 minutes
  assert.equal(p.index, 1);
  assert.equal(p.markerLeg, 0);
  assert.equal(p.markerFraction, 1);
  assert.deepEqual(raceText(segs, p), { headline: 'km 1', sub: 'of 3 · in T1' });
  assert.deepEqual(text(at(39)), { headline: 'km 1', sub: 'of 113 · in T1' });
});

test('short legs show one floored decimal', () => {
  assert.equal(text(at((0.889 / 1.9) * 38)).sub, 'of 113 · 0.8 km into the swim');
});

test('long legs show whole km even under 10 km in', () => {
  assert.equal(text(at(40 + 10.6)).sub, 'of 113 · 5 km into the bike');
});

test('start and finish', () => {
  assert.deepEqual(text(0), { headline: 'km 0', sub: 'of 113 · 0.0 km into the swim' });
  const end = raceAt(SPLITS, 1);
  assert.equal(end.index, 5);
  assert.equal(end.markerLeg, 4);
  assert.equal(end.markerFraction, 1);
  assert.deepEqual(raceText(SPLITS, end), { headline: 'km 113', sub: 'of 113 · finished' });
});

test('fractions outside 0-1 are clamped', () => {
  assert.deepEqual(raceAt(SPLITS, -0.1), raceAt(SPLITS, 0));
  assert.deepEqual(raceAt(SPLITS, 1.2), raceAt(SPLITS, 1));
});

test('float error never drops a km', () => {
  const segs: RaceSegment[] = [{ kind: 'leg', name: 'ride', km: 100, minutes: 100, track: line(8) }];
  assert.deepEqual(text(0.29, segs), { headline: 'km 29', sub: 'of 100 · 29 km into the ride' });
});

test('readGpx ignores attribute order and quotes', () => {
  const xml = '<gpx><trk><trkseg><trkpt lat="47.1" lon="8.8"></trkpt>\n<trkpt lon=\'8.9\' lat=\'47.2\' ele="400"/></trkseg></trk></gpx>';
  assert.deepEqual(readGpx(xml), [[8.8, 47.1], [8.9, 47.2]]);
  assert.deepEqual(readGpx('<gpx/>'), []);
});

test('cutAt cuts a line at a fraction of its drawn length', () => {
  const t: LonLat[] = [[0, 0], [1, 0]];
  const q = cutAt(t, 0.25);
  assert.equal(q.length, 2);
  assert.ok(Math.abs(q[1][0] - 0.25) < 1e-6 && Math.abs(q[1][1]) < 1e-6, String(q[1]));
  assert.deepEqual(cutAt(t, 0), [[0, 0]]);
  assert.deepEqual(cutAt(t, 1), t);
  assert.deepEqual(cutAt(t, 2), t);
  assert.ok(Math.abs(trackKm(t) - 111.2) < 0.1, `km ${trackKm(t)}`);
});

test('formatKm drops a trailing .0', () => {
  assert.equal(formatKm(113), '113');
  assert.equal(formatKm(1.9), '1.9');
  assert.equal(formatKm(51.5), '51.5');
  assert.equal(formatKm(112.99999999999999), '113');
});

// --- the view ---
const W = 1179, H = 2556;
const race = raceConfig().race!;

test('the race view: longest leg on top, text and caption', () => {
  const svg = renderRaceSvg({ width: W, height: H, fraction: 1449 / 5218, race });
  assert.match(svg, /font-family="EB Garamond"[^>]*>km 27</);
  assert.match(svg, />of 113 · 25 km into the bike</);
  assert.match(svg, /font-family="IM FELL English"[^>]*>if your 100 years were this race</);
  for (const label of ['BIKE 90 km', 'SWIM 1.9 km', 'RUN 21.1 km']) assert.match(svg, new RegExp(`>${label}<`));
  const { panels } = raceLayout(W, H, race);
  assert.deepEqual(panels.map((p) => p.leg), [2, 0, 4]);
  const [top, left, right] = panels;
  assert.ok(Math.abs(top.x0 - 300) < 1 && Math.abs(top.x1 - 880) < 1 && top.y1 < left.y0, JSON.stringify(top));
  assert.ok(left.x1 < right.x0 && Math.abs(left.y0 - right.y0) < 1e-9, 'swim and run side by side');
  assert.deepEqual(pngSize(renderRacePng({ width: W, height: H, fraction: 1449 / 5218, race })), { width: W, height: H });
});

test('the marker sits at the end of the swim during T1', () => {
  const svg = renderRaceSvg({ width: W, height: H, fraction: at(39), race });
  const m = /<circle id="marker" cx="([-\d.]+)" cy="([-\d.]+)"/.exec(svg);
  assert.ok(m, 'marker');
  const swim = raceLayout(W, H, race).panels.find((p) => p.leg === 0)!;
  const [x, y] = swim.project(RACE_TRACKS.swim.at(-1)!);
  assert.ok(Math.abs(Number(m[1]) - x) <= 0.5 && Math.abs(Number(m[2]) - y) <= 0.5, `${m[1]},${m[2]} vs ${x},${y}`);
});

test('the race view draws only inside the stage, apart from the caption', () => {
  const png = new Resvg(renderRaceSvg({ width: W, height: H, fraction: 0.5, race }), { font: { fontFiles: FONT_FILES, loadSystemFonts: false } }).render();
  const px = png.pixels;
  let inStage = 0, stray = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (px[(y * W + x) * 4] < 12) continue;
    if (x >= 300 && x <= 880 && y >= 505 && y <= 1635) inStage++;
    else if (!(y >= 0.735 * H && y <= 0.81 * H)) stray++;
  }
  assert.ok(inStage > 5000, `courses drawn (${inStage} px)`);
  assert.equal(stray, 0, 'nothing outside the stage but the caption');
});

test('start and finish of the race render', () => {
  for (const f of [0, 1]) assert.deepEqual(pngSize(renderRacePng({ width: W, height: H, fraction: f, race })), { width: W, height: H });
});
