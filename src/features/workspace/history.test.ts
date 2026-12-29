import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addDays,
  fullWeeksSince,
  lastWeekSoFar,
  minutesToday,
  startOfWeek,
  weekDays,
  weekTotals,
} from './history.ts';

/** Local time on purpose: a week is the week of whoever is looking. */
const at = (month: number, day: number, hour = 9, minute = 0) =>
  new Date(2026, month - 1, day, hour, minute).getTime();
const entry = (id: number, minutes: number) => ({
  id,
  modeId: 'deep' as const,
  seconds: minutes * 60,
  pauses: 0,
});

test('weeks start on Monday or Sunday', () => {
  const thursday = at(12, 24, 15);
  assert.equal(startOfWeek(thursday, 'monday'), at(12, 21, 0));
  assert.equal(startOfWeek(thursday, 'sunday'), at(12, 20, 0));
  assert.equal(startOfWeek(at(12, 27), 'monday'), at(12, 21, 0));
  assert.equal(startOfWeek(at(12, 27), 'sunday'), at(12, 27, 0));
});

// FR-STA-01.AC1
test('puts each session on its day and hour', () => {
  const log = [entry(at(12, 21, 9, 30), 90), entry(at(12, 24, 23, 40), 50)];
  const week = weekDays(log, at(12, 24, 23, 59), 'monday');
  assert.deepEqual(
    week.map((day) => day.label),
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  );
  assert.deepEqual(week[0]!.sessions, [{ start: 9.5, minutes: 90, mode: 'deep' }]);
  assert.equal(week[3]!.sessions.length, 1);
  assert.equal(week[3]!.ahead, false);
  assert.equal(week[4]!.ahead, true);
});

test('today is today', () => {
  const log = [entry(at(12, 23, 23, 59), 30), entry(at(12, 24, 0, 0), 40)];
  assert.equal(minutesToday(log, at(12, 24, 18)), 40);
});

test('compares with last week only up to this same moment', () => {
  const log = [entry(at(12, 15), 60), entry(at(12, 17, 14), 30), entry(at(12, 18), 500)];
  assert.equal(lastWeekSoFar(log, at(12, 24, 13), 'monday'), 60);
  assert.equal(lastWeekSoFar(log, at(12, 24, 15), 'monday'), 90);
  assert.equal(lastWeekSoFar([entry(at(12, 22), 60)], at(12, 24), 'monday'), null);
});

test('adds up 12 weeks and counts days once', () => {
  const log = [entry(at(12, 14), 60), entry(at(12, 14, 15), 30), entry(at(12, 22), 25)];
  const weeks = weekTotals(log, at(12, 24), 'monday');
  assert.equal(weeks.length, 12);
  assert.deepEqual(weeks.at(-1), { minutes: 25, days: 1 });
  assert.deepEqual(weeks.at(-2), { minutes: 90, days: 1 });
  assert.equal(fullWeeksSince(log, at(12, 24), 'monday'), 1);
  assert.equal(fullWeeksSince([], at(12, 24), 'monday'), 0);
  assert.equal(fullWeeksSince([entry(at(1, 5), 60)], at(12, 24), 'monday'), 11);
});

test('a week with a clock change still has 7 days', () => {
  for (const [month, day] of [
    [3, 8],
    [3, 29],
    [10, 25],
    [11, 1],
  ] as const) {
    const start = startOfWeek(at(month, day), 'monday');
    const next = addDays(start, 7);
    assert.equal(new Date(next).getHours(), 0);
    assert.equal(new Date(next).getDay(), 1);
    assert.equal(fullWeeksSince([entry(start, 60)], next, 'monday'), 1);
  }
});
