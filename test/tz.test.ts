import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveZone, localToday } from '../src/core/tz.ts';

const FB = 'Europe/Zurich';

test('IANA ids pass through', () => {
  assert.deepEqual(resolveZone('Asia/Shanghai', FB), { zone: { kind: 'iana', id: 'Asia/Shanghai' }, usedFallback: false });
});

test('offset spellings become minutes', () => {
  assert.deepEqual(resolveZone('+08:00', FB).zone, { kind: 'offset', minutes: 480 });
  assert.deepEqual(resolveZone('GMT-5', FB).zone, { kind: 'offset', minutes: -300 });
  assert.deepEqual(resolveZone('+0530', FB).zone, { kind: 'offset', minutes: 330 });
  assert.deepEqual(resolveZone('GMT+05:30', FB).zone, { kind: 'offset', minutes: 330 });
  assert.deepEqual(resolveZone('UTC', FB).zone, { kind: 'offset', minutes: 0 });
  assert.deepEqual(resolveZone('Z', FB).zone, { kind: 'offset', minutes: 0 });
  assert.equal(resolveZone('-05:00', FB).usedFallback, false);
});

test('anything else falls back', () => {
  for (const bad of ['', 'Mars/Olympus', '+25:00', '<script>', '   ', null, undefined]) {
    const r = resolveZone(bad, FB);
    assert.equal(r.usedFallback, true, String(bad));
    assert.deepEqual(r.zone, { kind: 'iana', id: FB });
  }
});

test('local date differs by zone at a Sunday/Monday boundary', () => {
  const t = new Date('2026-12-13T22:30:00Z'); // Sun 23:30 Zürich, Mon 06:30 Shanghai
  assert.deepEqual(localToday(t, { kind: 'iana', id: 'Europe/Zurich' }), { y: 2026, m: 12, d: 13 });
  assert.deepEqual(localToday(t, { kind: 'iana', id: 'Asia/Shanghai' }), { y: 2026, m: 12, d: 14 });
  assert.deepEqual(localToday(t, { kind: 'offset', minutes: 480 }), { y: 2026, m: 12, d: 14 });
  assert.deepEqual(localToday(t, { kind: 'offset', minutes: -300 }), { y: 2026, m: 12, d: 13 });
});

test('DST change weekend stays on the right day', () => {
  assert.deepEqual(localToday(new Date('2027-03-28T01:30:00Z'), { kind: 'iana', id: 'Europe/Zurich' }), { y: 2027, m: 3, d: 28 });
  assert.deepEqual(localToday(new Date('2027-03-28T22:30:00Z'), { kind: 'iana', id: 'Europe/Zurich' }), { y: 2027, m: 3, d: 29 });
});
