import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayNumber, civilFromDayNumber, mondayOf, lifeStats, gridPosition, newYearCol, newYearMarkerCol, rowStart, birthdayIn, formatThousands, MONTHS } from '../src/core/weeks.ts';

// Non-personal fixture: a made-up birth date.
const B = { y: 1999, m: 3, d: 3 };
const day = (y: number, m: number, d: number) => ({ y, m, d });

test('day numbers round-trip and Monday snapping', () => {
  assert.equal(dayNumber(day(1970, 1, 1)), 0);
  assert.deepEqual(civilFromDayNumber(dayNumber(day(2026, 12, 8))), day(2026, 12, 8));
  assert.deepEqual(civilFromDayNumber(mondayOf(dayNumber(day(1999, 3, 3)))), day(1999, 3, 1));
  assert.deepEqual(civilFromDayNumber(mondayOf(dayNumber(day(2019, 8, 19)))), day(2019, 8, 19)); // a Monday maps to itself
  assert.deepEqual(civilFromDayNumber(mondayOf(dayNumber(day(1969, 12, 31)))), day(1969, 12, 29)); // negative day numbers
});

test('fixture: Tue 13 Aug 2019', () => {
  const s = lifeStats(B, 100, day(2026, 12, 8));
  assert.deepEqual([s.totalWeeks, s.weeksLived, s.weekNumber, s.weeksLeft], [5218, 1449, 1450, 3769]);
  assert.equal((s.fraction * 100).toFixed(2), '27.77');
  assert.deepEqual(gridPosition(B, day(2026, 12, 8)), { row: 27, col: 40 });
  assert.equal(newYearCol(B, 27), 43);
});

test('turnover happens on Monday, not on the birthday weekday', () => {
  assert.equal(lifeStats(B, 100, day(2026, 12, 13)).weeksLived, 1449); // Sunday
  assert.equal(lifeStats(B, 100, day(2026, 12, 14)).weeksLived, 1450); // Monday
});

test('rows start at the Monday of the birthday week', () => {
  assert.deepEqual(civilFromDayNumber(rowStart(B, 20)), day(2019, 2, 25));
  assert.deepEqual(civilFromDayNumber(rowStart(B, 21)), day(2020, 3, 2));
  assert.deepEqual(gridPosition(B, day(2020, 3, 1)), { row: 20, col: 51 }); // 53-week row folds into col 51
  assert.deepEqual(gridPosition(B, day(2020, 3, 2)), { row: 21, col: 0 });
});

test('edges', () => {
  assert.deepEqual(gridPosition(B, day(1990, 1, 1)), { row: 0, col: 0 });
  assert.deepEqual(gridPosition(B, day(2200, 1, 1)), { row: 99, col: 51 });
  assert.equal(lifeStats(B, 100, day(2200, 1, 1)).weeksLeft, 0);
  assert.equal(lifeStats(B, 100, day(1990, 1, 1)).weeksLived, 0);
  assert.deepEqual(birthdayIn({ y: 2008, m: 2, d: 29 }, 2027), day(2027, 2, 28));
  assert.deepEqual(birthdayIn({ y: 2008, m: 2, d: 29 }, 2028), day(2028, 2, 29));
  assert.equal(formatThousands(3769), '3,769');
  assert.equal(formatThousands(999), '999');
  assert.equal(formatThousands(0), '0');
  assert.equal(MONTHS[11], 'Dec');
});

// Final review #4: early-January birthdays put late-December days in the next row.
test('late December belongs to the next row when the birthday week starts in December', () => {
  const jan2 = { y: 1999, m: 1, d: 2 };
  assert.deepEqual(civilFromDayNumber(rowStart(jan2, 22)), day(2020, 12, 28));
  assert.deepEqual(gridPosition(jan2, day(2020, 12, 29)), { row: 22, col: 0 });
  assert.deepEqual(gridPosition(jan2, day(2020, 12, 27)), { row: 21, col: 51 });
});

test('newYearMarkerCol is the most common New Year column over the 100 rows', () => {
  const counts = new Map<number, number>();
  for (let r = 0; r < 100; r++) { const c = newYearCol(B, r); if (c >= 0) counts.set(c, (counts.get(c) ?? 0) + 1); }
  const mode = [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
  assert.equal(newYearMarkerCol(B), mode);
  assert.equal(newYearMarkerCol({ y: 2001, m: 10, d: 10 }), 12); // Monday-snapping puts 1 Jan in col 11 or 12; 12 wins
});
