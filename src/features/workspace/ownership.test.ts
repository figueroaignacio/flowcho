import assert from 'node:assert/strict';
import { test } from 'node:test';
import { claim, confirm, receive, release, unsaved, visible } from './ownership.ts';
import type { LogEntry } from './session.ts';

const entry = (id: number, more: Partial<LogEntry> = {}): LogEntry => ({
  id,
  modeId: 'deep',
  seconds: 1500,
  pauses: 0,
  ...more,
});
const ids = (log: LogEntry[]) => log.map(({ id }) => id);

// FR-ACC-02.AC1
test('sessions from before the account come along', () => {
  const log = claim([entry(1), entry(2)], 'ana');
  assert.deepEqual(ids(unsaved(log, 'ana')), [1, 2]);
  const sent = confirm(log, 'ana', new Set([1]));
  assert.deepEqual(ids(unsaved(sent, 'ana')), [2]);
});

test('2 people on one computer never mix', () => {
  const log = [
    entry(1, { owner: 'ana', saved: true }),
    entry(2, { owner: 'ana' }),
    entry(3),
    entry(4, { owner: 'leo', saved: true }),
  ];
  assert.deepEqual(ids(visible(log, 'leo')), [3, 4]);
  const leo = claim(log, 'leo');
  // Ana has a copy of the first one, and nobody else has the second.
  assert.deepEqual(ids(leo), [2, 3, 4]);
  assert.deepEqual(ids(unsaved(leo, 'leo')), [3]);
  assert.deepEqual(ids(unsaved(leo, 'ana')), [2]);
});

test('the account wins on what it has, this browser on what it has not sent', () => {
  const log = [
    entry(1, { owner: 'ana', saved: true }),
    entry(2, { owner: 'ana', saved: true }),
    entry(5, { owner: 'ana' }),
  ];
  // The first one was erased from another device, and 3 came from it.
  const next = receive(log, 'ana', [entry(2), entry(3)]);
  assert.deepEqual(ids(next), [2, 3, 5]);
  assert.deepEqual(ids(unsaved(next, 'ana')), [5]);
});

// FR-ACC-04.AC1
test('signing out leaves only what was never sent', () => {
  const log = [entry(1, { owner: 'ana', saved: true }), entry(2, { owner: 'ana' }), entry(3)];
  assert.deepEqual(ids(release(log, 'ana')), [2, 3]);
});
