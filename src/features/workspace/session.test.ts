import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  begin,
  countSince,
  elapsedAt,
  end,
  endsAt,
  GAP,
  pause,
  resume,
  settle,
  toLogEntry,
} from './session.ts';

const T0 = Date.UTC(2026, 11, 28, 12);
const min = (minutes: number) => minutes * 60_000;
const timed = begin(T0, { kind: 'focus', modeId: 'deep', total: 90 * 60, tab: 'a' });
const open = begin(T0, { kind: 'focus', modeId: 'creative', total: null, tab: 'a' });

// FR-FOC-01.AC1
test('counts only the time that was not paused', () => {
  const paused = pause(timed, T0 + min(10));
  assert.equal(elapsedAt(paused, T0 + min(500)), 600);
  const again = resume(paused, T0 + min(40));
  assert.equal(elapsedAt(again, T0 + min(45)), 900);
  assert.equal(endsAt(again), T0 + min(40 + 80));
  assert.equal(again.pauses, 1);
});

test('never counts past the plan, nor backwards', () => {
  assert.equal(elapsedAt(timed, T0 + min(1000)), 90 * 60);
  assert.equal(elapsedAt(timed, T0 - min(5)), 0);
});

// FR-FOC-02.AC1
test('a timed session ends on time even if nobody was looking', () => {
  const later = settle(timed, T0 + min(300), T0 + min(12));
  assert.equal(later.status, 'done');
  assert.equal(later.banked, 90 * 60);
  assert.equal(settle(timed, T0 + min(89), T0), timed);
});

// FR-FOC-03.AC1
test('an open session stops when the computer sleeps, and can take the time back', () => {
  const seen = T0 + min(20);
  assert.equal(settle(open, seen + GAP, seen), open);
  const asleep = settle(open, T0 + min(80), seen);
  assert.equal(asleep.status, 'paused');
  assert.equal(asleep.banked, 20 * 60);
  const counted = countSince(asleep, seen);
  assert.equal(elapsedAt(counted, T0 + min(85)), 85 * 60);
  assert.equal(counted.pauses, 0);
});

// FR-FOC-04.AC1
test('logs focus of 1 minute or more, never breaks', () => {
  assert.equal(toLogEntry(end(timed, T0 + 59_000)), null);
  assert.deepEqual(toLogEntry(end(timed, T0 + 61_400)), {
    id: T0,
    modeId: 'deep',
    seconds: 61,
    pauses: 0,
  });
  assert.equal(toLogEntry(end({ ...timed, kind: 'break' }, T0 + min(10))), null);
});
