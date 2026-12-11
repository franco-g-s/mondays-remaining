import { test } from 'node:test';
import assert from 'node:assert/strict';
import { courseText, cutLine, lineKm } from '../src/core/course.ts';
import { loadCourse, COURSE_IDS } from '../src/views/courses.ts';
import { renderCourseSvg, renderTrackSvg } from '../src/render/course.ts';
import { yearsCaption } from '../src/render/stage.ts';

const F = 0.25; // a quarter of the way

test('course text a quarter of the way', () => {
  const t = (id: string) => courseText(loadCourse(id), F);
  assert.deepEqual(t('alpe-dhuez'), { head: '15 bends', sub: 'to the top · 8.9 km to go' });
  assert.deepEqual(t('suzuka'), { head: 'km 1.4', sub: 'of 5.8 · 4.4 km to go' });
  assert.deepEqual(t('nordschleife'), { head: 'km 5.2', sub: 'of 20.8 · 15.6 km to go' }); // official 20.832 km
  assert.deepEqual(t('le-mans'), { head: 'hour 6:00', sub: 'of 24 · 18 h 00 to go' });
  assert.deepEqual(t('streif'), { head: '828 m', sub: 'of 3,312 · 2,484 m to go' });
  assert.deepEqual(t('lauberhorn'), { head: '1,114 m', sub: 'of 4,455 · 3,341 m to go' });
  assert.deepEqual(t('nyc-marathon'), { head: 'km 10.5', sub: '31.6 km to go · Brooklyn' });
});

test('marathon: the borough changes at the official mile marks, and the finish is in Manhattan', () => {
  const nyc = loadCourse('nyc-marathon');
  assert.equal(courseText(nyc, 0).sub, '42.2 km to go · Staten Island');
  assert.equal(courseText(nyc, 22 / 42.195).sub, '20.2 km to go · Queens');
  assert.equal(courseText(nyc, 33 / 42.195).sub, '9.2 km to go · the Bronx');
  assert.deepEqual(courseText(nyc, 1), { head: 'km 42.1', sub: '0.0 km to go · Manhattan' });
  assert.match(renderCourseSvg({ width: 1179, height: 2556, fraction: F, course: nyc }), />start<.*>finish<.*>Staten Island<.*>Bronx</);
});

test('course text at the start and the finish', () => {
  assert.deepEqual(courseText(loadCourse('alpe-dhuez'), 0).head, '21 bends');
  assert.deepEqual(courseText(loadCourse('alpe-dhuez'), 1), { head: '0 bends', sub: 'at the top' });
  assert.deepEqual(courseText(loadCourse('le-mans'), 1), { head: 'hour 24:00', sub: 'of 24 · 0 h 00 to go' });
  assert.deepEqual(courseText(loadCourse('le-mans'), 0.99999), { head: 'hour 24:00', sub: 'of 24 · 0 h 00 to go' }); // never 23:60
  assert.deepEqual(courseText(loadCourse('suzuka'), 1), { head: 'km 5.8', sub: 'of 5.8 · 0.0 km to go' });
  assert.deepEqual(courseText(loadCourse('streif'), 0), { head: '0 m', sub: 'of 3,312 · 3,312 m to go' });
});

test('cutLine splits by length and copes with the ends', () => {
  const c: [number, number][] = [[0, 0], [1, 0], [2, 0]];
  assert.ok(Math.abs(cutLine(c, 0.25).at[0] - 0.5) < 1e-9);
  assert.deepEqual(cutLine(c, 1).at, [2, 0]);
  assert.deepEqual(cutLine(c, 0).at, [0, 0]);
  assert.ok(Math.abs(lineKm(c) - 222.39) < 0.1);
});

test('every course draws without NaN at 0, a quarter and 1, at two phone sizes', () => {
  for (const id of COURSE_IDS) for (const fraction of [0, F, 1]) for (const [width, height] of [[1179, 2556], [750, 1334]]) {
    const svg = renderCourseSvg({ width, height, fraction, course: loadCourse(id) });
    assert.ok(!svg.includes('NaN'), `${id} ${fraction} ${width}`);
    assert.match(svg, /id="marker"/);
  }
});

test('downhills run top to bottom and the climb bottom to top', () => {
  const ys = (id: string) => [...renderCourseSvg({ width: 1179, height: 2556, fraction: 1, course: loadCourse(id) }).matchAll(/id="marker" cx="[\d.]+" cy="([\d.]+)"/g)].map((m) => Number(m[1]))[0];
  const y0 = (id: string) => Number(/id="marker" cx="[\d.]+" cy="([\d.]+)"/.exec(renderCourseSvg({ width: 1179, height: 2556, fraction: 0, course: loadCourse(id) }))![1]);
  for (const id of ['streif', 'lauberhorn']) assert.ok(ys(id) > y0(id) + 300, id);
  assert.ok(ys('alpe-dhuez') < y0('alpe-dhuez') - 300);
});

test('the course name with an apostrophe is escaped', () => {
  assert.match(renderCourseSvg({ width: 1179, height: 2556, fraction: F, course: loadCourse('alpe-dhuez') }), /Alpe d’Huez/);
});

test('track: 100 m in at a quarter, and whole laps at the ends', () => {
  assert.match(renderTrackSvg({ width: 1179, height: 2556, fraction: F }), />100 m<.*>of 400 · 300 m to go</);
  for (const f of [0, 1]) assert.ok(!renderTrackSvg({ width: 750, height: 1334, fraction: f }).includes('NaN'));
  assert.match(renderTrackSvg({ width: 1179, height: 2556, fraction: 1 }), />400 m<.*>of 400 · 0 m to go</);
});

test('captions follow horizonYears, as the flight and race do', () => {
  assert.match(renderCourseSvg({ width: 1179, height: 2556, fraction: F, course: loadCourse('alpe-dhuez'), horizonYears: 80 }), />if 80 years were Alpe d’Huez</);
  assert.match(renderCourseSvg({ width: 1179, height: 2556, fraction: F, course: loadCourse('suzuka'), horizonYears: 90 }), />if 90 years were a lap of Suzuka</);
  assert.match(renderTrackSvg({ width: 1179, height: 2556, fraction: F, horizonYears: 120 }), />if 120 years were 400 metres</);
  assert.equal(yearsCaption(80, 'the Tour'), 'if 80 years were the Tour');
});

test('Suzuka: on the bridge itself, the redrawn crossing is white behind the dot and grey ahead', () => {
  const afterGap = (f: number) => {
    const svg = renderCourseSvg({ width: 1179, height: 2556, fraction: f, course: loadCourse('suzuka') });
    return svg.slice(svg.indexOf('stroke="#000"')).split('id="marker"')[0];
  };
  const on = afterGap(0.78);
  assert.ok(on.includes('stroke="#f2f2f2"') && on.includes('stroke="#3c3c3c"'), 'both colours on the bridge');
});
