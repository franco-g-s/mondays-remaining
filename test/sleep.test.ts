import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readSleepHours } from '../src/sleep.ts';

const dir = mkdtempSync(join(tmpdir(), 'mr-sleep-'));
const today = { y: 2019, m: 8, d: 13 };
const file = (name: string, body: string) => { const p = join(dir, name); writeFileSync(p, body); return p; };
const good = { avgSleepHours: 7.6, nights: 30, asOf: '2019-08-12' };

test('sleep file: good, missing, corrupt, stale, absurd, future', () => {
  assert.equal(readSleepHours(file('good.json', JSON.stringify(good)), today), 7.6);
  assert.equal(readSleepHours(file('today.json', JSON.stringify({ ...good, asOf: '2019-08-13' })), today), 7.6);
  assert.equal(readSleepHours(file('edge.json', JSON.stringify({ ...good, asOf: '2019-07-23' })), today), 7.6); // 21 days old
  assert.equal(readSleepHours(undefined, today), null);
  assert.equal(readSleepHours(join(dir, 'missing.json'), today), null);
  assert.equal(readSleepHours(file('corrupt.json', '{'), today), null);
  assert.equal(readSleepHours(file('array.json', '[]'), today), null);
  assert.equal(readSleepHours(file('stale.json', JSON.stringify({ ...good, asOf: '2019-07-22' })), today), null); // 22 days
  assert.equal(readSleepHours(file('zero.json', JSON.stringify({ ...good, avgSleepHours: 0 })), today), null);
  assert.equal(readSleepHours(file('thirty.json', JSON.stringify({ ...good, avgSleepHours: 30 })), today), null);
  assert.equal(readSleepHours(file('string.json', JSON.stringify({ ...good, avgSleepHours: '7.6' })), today), null);
  assert.equal(readSleepHours(file('few.json', JSON.stringify({ ...good, nights: 10 })), today), null);
  assert.equal(readSleepHours(file('future.json', JSON.stringify({ ...good, asOf: '2019-08-14' })), today), null);
  assert.equal(readSleepHours(file('baddate.json', JSON.stringify({ ...good, asOf: '2019-02-30' })), today), null);
});
