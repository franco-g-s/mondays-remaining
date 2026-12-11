import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SAYING_IDS, sayingIdFor, renderSaying, clock24, type SayingId } from '../src/core/sayings.ts';

// Non-personal fixture: a made-up birth date.
const ctx = { birth: { y: 1999, m: 3, d: 3 }, horizonYears: 100, today: { y: 2026, m: 12, d: 8 }, sleepHours: null, usableYears: 75 };

test('every saying matches the repo fixture', () => {
  const expected: Record<SayingId, { face: string[]; caption: string }> = {
    mondaysLeft: { face: ['3,769'], caption: 'Mondays left' },
    percent: { face: ['27.77%'], caption: 'of your weeks lived' },
    weekOver: { face: ['Week', '1,449'], caption: 'is over' },
    lifeAsWeek: { face: ['Tue', '22:39'], caption: 'if 100 years were one week' },
    lifeAsDay: { face: ['06:39'], caption: 'if 100 years were one day' },
    toBirthday: { face: ['12'], caption: "weeks until you're 28" }, // 85 days to 2027-03-03
    daysLeftInYear: { face: ['23'], caption: 'days left in 2026' },
    wakingWeeks: { face: ['2,513'], caption: 'waking weeks left (8 h sleep assumed)' },
    // 100 × (1 − 1449/5218) = 72.23 years left; × 16/24 awake
    wakingYears: { face: ['48.2'], caption: 'waking years left (8 h sleep assumed)' },
    // 3769 Mondays left − 1305 weeks in rows 75-99
    usableWeeks: { face: ['2,464'], caption: 'usable weeks left' },
  };
  for (const id of SAYING_IDS) assert.deepEqual(renderSaying(id, ctx), expected[id], id);
  assert.deepEqual(renderSaying('wakingWeeks', { ...ctx, sleepHours: 7.5 }), { face: ['2,591'], caption: 'waking weeks left' });
  assert.deepEqual(renderSaying('wakingYears', { ...ctx, sleepHours: 7.5 }), { face: ['49.7'], caption: 'waking years left' });
});

test('sayingIdFor cycles weekly', () => {
  assert.deepEqual([...SAYING_IDS], ['mondaysLeft', 'percent', 'weekOver', 'lifeAsWeek', 'lifeAsDay', 'toBirthday', 'daysLeftInYear', 'wakingWeeks', 'wakingYears', 'usableWeeks']);
  assert.equal(sayingIdFor(SAYING_IDS, 1449), 'usableWeeks');
  assert.equal(sayingIdFor(SAYING_IDS, 1455), 'toBirthday');
  assert.equal(sayingIdFor(SAYING_IDS, 1456), 'daysLeftInYear');
  assert.equal(sayingIdFor(['percent', 'weekOver'], 4), 'percent');
});

test('year-end and singular', () => {
  assert.deepEqual(renderSaying('daysLeftInYear', { ...ctx, today: { y: 2019, m: 12, d: 30 } }), { face: ['1'], caption: 'day left in 2019' });
  assert.deepEqual(renderSaying('daysLeftInYear', { ...ctx, today: { y: 2019, m: 12, d: 31 } }), { face: ['last'], caption: 'day of 2019' });
});

test('24-hour clock', () => {
  assert.equal(clock24(5), '00:05');
  assert.equal(clock24(617), '10:17');
  assert.equal(clock24(780), '13:00');
  assert.equal(clock24(1439), '23:59');
});

// Final review #1: the caption names the configured horizon, not a hard-coded 100.
test('life-as captions name the configured horizon', () => {
  assert.match(renderSaying('lifeAsWeek', { ...ctx, horizonYears: 80 }).caption, /^if 80 years were one week$/);
  assert.match(renderSaying('lifeAsDay', { ...ctx, horizonYears: 90 }).caption, /^if 90 years were one day$/);
});

test('birthday countdown switches to days in the last week', () => {
  const at = (m: number, d: number, y = 2020) => renderSaying('toBirthday', { ...ctx, today: { y, m, d } });
  assert.deepEqual(at(2, 25), { face: ['1'], caption: "week until you're 21" });
  assert.deepEqual(at(2, 26), { face: ['6'], caption: "days until you're 21" });
  assert.deepEqual(at(3, 2), { face: ['1'], caption: "day until you're 21" });
  assert.deepEqual(at(3, 3), { face: ['21'], caption: 'years old today' });
  assert.deepEqual(at(3, 4), { face: ['52'], caption: "weeks until you're 22" });
});

test('usable weeks stop at zero and need usableYears', () => {
  assert.deepEqual(renderSaying('usableWeeks', { ...ctx, today: { y: 2075, m: 1, d: 1 } }).face, ['0']);
  assert.throws(() => renderSaying('usableWeeks', { ...ctx, usableYears: undefined }), /usableYears/);
});
