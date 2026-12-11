import { test } from 'node:test';
import assert from 'node:assert/strict';
import { summersLeft, springsLeft, skiWeeksLeft, glacierLeft, seasonTables } from '../src/core/seasons.ts';

// The README's made-up person (the owner's own values are checked in his private fixtures).
const birth = { y: 1999, m: 3, d: 3 };
const dec = { y: 2026, m: 12, d: 8 };

test('the counts for a horizon in 2099, seen in December 2026', () => {
  assert.equal(Math.round(summersLeft(birth, 100, dec)), 16);
  assert.equal(Math.round(springsLeft(birth, 100, dec)), 33);
  assert.deepEqual(skiWeeksLeft(birth, dec, 75, 2), { weeks: 96, winters: 48 });
  assert.deepEqual(glacierLeft(birth, dec), { years: 65, goneYear: 2091, ageThen: 92 });
});

test('a season still counts while it is under way', () => {
  const t = seasonTables();
  const jul = summersLeft(birth, 100, { y: 2026, m: 7, d: 15 }), sep = summersLeft(birth, 100, { y: 2026, m: 9, d: 1 });
  assert.ok(Math.abs(jul - sep - t.summer.p['2026']) < 1e-9);
  const apr = springsLeft(birth, 100, { y: 2026, m: 4, d: 30 }), may = springsLeft(birth, 100, { y: 2026, m: 5, d: 1 });
  assert.ok(Math.abs(apr - may - t.spring.p['2026']) < 1e-9);
  assert.equal(skiWeeksLeft(birth, { y: 2027, m: 2, d: 1 }, 75, 2).winters, 48); // winter 2026/27 under way
  assert.equal(skiWeeksLeft(birth, { y: 2027, m: 5, d: 1 }, 75, 2).winters, 47);
});

test('nothing left after the last year, and nothing negative', () => {
  const late = { y: 2150, m: 1, d: 1 };
  assert.equal(summersLeft(birth, 100, late), 0);
  assert.equal(springsLeft(birth, 100, late), 0);
  assert.deepEqual(skiWeeksLeft(birth, late, 75, 2), { weeks: 0, winters: 0 });
  assert.equal(glacierLeft(birth, { y: 2095, m: 1, d: 1 }).years, 0);
});

test('a horizon past the tables reuses their last year', () => {
  const young = { y: 2026, m: 1, d: 1 };
  const s150 = summersLeft(young, 150, dec), s174 = summersLeft(young, 174, dec);
  assert.ok(s174 >= s150 && Number.isFinite(s174)); // the chances are near zero by then, so the sums barely differ
});
