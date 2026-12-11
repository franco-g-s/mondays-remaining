import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tourAt, tourText } from '../src/core/tour.ts';
import { tourStages } from '../src/views/tour.ts';
import { renderTourSvg } from '../src/render/tour.ts';

test('the 2026 Tour is 21 stages and 3,333 km', () => {
  const s = tourStages();
  assert.equal(s.length, 21);
  assert.equal(s.reduce((a, x) => a + x.km, 0), 3333);
});

test('a quarter of the way: stage 6, km 96 of 186, 15 to go', () => {
  assert.deepEqual(tourText(tourStages(), 0.25), { head: 'stage 6', sub: 'km 96 of 186 · 15 stages to go', last: 'Pau – Gavarnie-Cèdre' });
});

test('the start, a stage boundary, the last stage and the finish', () => {
  const s = tourStages();
  assert.deepEqual(tourText(s, 0), { head: 'stage 1', sub: 'km 0 of 19 · 20 stages to go', last: 'Barcelona' });
  assert.equal(tourAt(s, 19 / 3333).index, 1); // exactly the end of stage 1 is the start of stage 2
  assert.equal(tourText(s, (3333 - 171 - 130 + 1) / 3333).sub, 'km 1 of 171 · 1 stage to go');
  assert.deepEqual(tourText(s, 1), { head: 'stage 21', sub: 'km 130 of 130 · 0 stages to go', last: 'Thoiry – Paris' });
});

test('draws without NaN at 0, a quarter and 1, at two sizes', () => {
  for (const fraction of [0, 0.25, 1]) for (const [width, height] of [[1179, 2556], [750, 1334]]) {
    const svg = renderTourSvg({ width, height, fraction, stages: tourStages(), caption: 'x' });
    assert.ok(!svg.includes('NaN'));
    assert.match(svg, /id="marker"/);
  }
});

