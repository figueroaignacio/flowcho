import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ENOUGH, quietest, rhythmOf, startsOf } from './hours.ts';
import {
  AHEAD,
  BEFORE,
  calendarOf,
  calendarSoFar,
  inYear,
  longestBreak,
  mainMode,
  monthsOf,
  usualStart,
  yearsOf,
} from './year.ts';

/** Local time on purpose: a day is the day of whoever is looking. */
const at = (month: number, day: number, hour = 9, minute = 0, year = 2026) =>
  new Date(year, month - 1, day, hour, minute).getTime();
const entry = (id: number, minutes: number, pauses = 0, modeId: 'deep' | 'light' = 'deep') => ({
  id,
  modeId,
  seconds: minutes * 60,
  pauses,
});
const NOW = at(12, 28, 15);

// FR-ACC-03.AC1
test('the year in weeks, with the days before and ahead told apart', () => {
  const log = [entry(at(3, 2), 60), entry(at(3, 2, 14), 30), entry(at(12, 28), 25)];
  const year = calendarOf(log, NOW, 'monday', 2026);
  // December 29, 2025 to January 3, 2027.
  assert.equal(year.weeks.length, 53);
  assert.equal(year.weeks[0]!.from, at(12, 29, 0, 0, 2025));
  const march = 9 * 7;
  assert.equal(year.days[march - 1], BEFORE);
  assert.equal(year.days[march], 90);
  assert.equal(year.days[march + 1], 0);
  assert.equal(year.days.at(-7), 25);
  assert.equal(year.days.at(-6), AHEAD);
  assert.deepEqual([year.first, year.last, year.fullest], [9, 52, 9]);
  assert.equal(year.weeks[9]!.sessions, 2);
  assert.equal(year.weeks[9]!.days, 1);
  assert.deepEqual(
    year.months.map(({ name }) => name),
    ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  );
});

test('every year fits in whole weeks, whatever day it starts on', () => {
  for (let year = 2024; year < 2054; year++) {
    for (const weekStart of ['monday', 'sunday'] as const) {
      const last = at(12, 31, 23, 30, year);
      const { weeks, days } = calendarOf([entry(last, 60)], last, weekStart, year);
      assert.ok(weeks.length === 53 || weeks.length === 54, `${year} ${weekStart}`);
      assert.equal(days.filter((minutes) => minutes === 60).length, 1, `${year} ${weekStart}`);
    }
  }
});

test('without an account, only the last 12 weeks stand', () => {
  const log = [entry(at(3, 2), 60), entry(at(10, 12), 40), entry(at(12, 27), 50)];
  const year = calendarSoFar(log, NOW, 'monday');
  assert.equal(year.weeks.length, 53);
  assert.deepEqual([year.first, year.last], [41, 52]);
  assert.equal(year.days.filter((minutes) => minutes > 0).length, 2);
});

test('years go from the first session to this one', () => {
  const log = [entry(at(11, 3, 9, 0, 2025), 60), entry(at(3, 2), 60)];
  assert.deepEqual(yearsOf(log, NOW), [2025, 2026]);
  assert.deepEqual(yearsOf([], NOW), [2026]);
  assert.equal(inYear(log, 2025).length, 1);
});

test('months, the longest break and the usual start', () => {
  const log = [
    entry(at(10, 5, 9, 30), 60),
    entry(at(10, 6, 9), 60, 0, 'light'),
    entry(at(10, 6, 14), 60),
    entry(at(10, 20, 10), 60),
    entry(at(12, 1, 9), 60),
    entry(at(12, 2, 8), 60),
  ];
  const months = monthsOf(log, 11);
  assert.deepEqual(
    months.map(({ month, total }) => [month, total]),
    [
      [9, 240],
      [10, 0],
      [11, 120],
    ],
  );
  assert.equal(months[0]!.minutes.light, 60);
  assert.deepEqual(longestBreak(log), { days: 41, from: at(10, 21, 0) });
  assert.equal(longestBreak(log.slice(0, 3)), null);
  assert.equal(usualStart(log), 9);
  assert.equal(usualStart(log.slice(0, 3)), null);
  assert.equal(mainMode(log).id, 'deep');
});

test('the rhythm counts weeks, not sessions', () => {
  const log = [
    entry(at(12, 14, 9), 30),
    entry(at(12, 14, 9, 30), 30),
    entry(at(12, 21, 9), 30),
    entry(at(12, 22, 23, 50), 20),
  ];
  const { from, to, days, most } = rhythmOf(log, NOW, 'monday');
  assert.deepEqual([from, to, most], [0, 24, 2]);
  const monday = days[0]!;
  assert.equal(monday.name, 'Monday');
  assert.equal(monday.weeks, 3);
  assert.deepEqual(monday.counts.slice(53, 61), [0, 2, 2, 2, 1, 1, 1, 0]);
  // 10 minutes on each side of midnight.
  assert.equal(days[1]!.counts.at(-1), 1);
  assert.equal(days[2]!.counts[0], 1);
  assert.equal(rhythmOf(log, NOW, 'monday', 2).days[0]!.counts.length, 72);
  assert.equal(rhythmOf(log, NOW, 'sunday').days[0]!.name, 'Sunday');
});

test('an ordinary day runs from 8 to 19', () => {
  const { from, to } = rhythmOf([entry(at(12, 14, 9), 30)], NOW, 'monday');
  assert.deepEqual([from, to], [8, 19]);
  assert.deepEqual([rhythmOf([], NOW, 'monday').from, rhythmOf([], NOW, 'monday').to], [8, 19]);
});

test('says when you pause less only if it is clear', () => {
  const many = (count: number, hour: number, paused: number) =>
    Array.from({ length: count }, (_, index) =>
      entry(at(1, 1 + index, hour), 60, index < paused ? 1 : 0),
    );
  const best = quietest(startsOf([...many(20, 9, 2), ...many(20, 14, 12)]));
  assert.equal(best.kind, 'best');
  assert.deepEqual(best.kind === 'best' && [best.start.id, best.start.quiet, best.rest.quiet], [
    'early',
    18,
    8,
  ]);
  assert.equal(quietest(startsOf([...many(20, 9, 2), ...many(20, 14, 3)])).kind, 'even');
  assert.equal(quietest(startsOf(many(ENOUGH - 1, 9, 0))).kind, 'early-days');
  // All in the morning: nothing to compare it with.
  assert.equal(quietest(startsOf([...many(28, 9, 0), ...many(3, 14, 3)])).kind, 'one');
});
