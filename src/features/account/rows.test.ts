import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toEntry, toRows } from './rows.ts';

const good = { id: 1_798_000_000_000, modeId: 'deep', seconds: 5400, pauses: 1 };

test('a session goes to the database and comes back the same', () => {
  const sound = { preset: 'Rain room', layers: { rain: 65, brown: 40 } };
  assert.deepEqual(toRows([{ ...good, sound }]).map(toEntry), [{ ...good, sound }]);
  assert.deepEqual(toRows([good]).map(toEntry), [good]);
});

test('a bad entry is left out and the rest go on', () => {
  const bad = [
    null,
    'deep',
    { ...good, id: -1 },
    { ...good, id: 1.5 },
    { ...good, modeId: 'nap' },
    { ...good, seconds: 59 },
    { ...good, seconds: 1e9 },
    { ...good, pauses: '2' },
  ];
  assert.deepEqual(toRows([...bad, good]).map(toEntry), [good]);
  assert.deepEqual(toRows({ sessions: [good] }), []);
});

test('only what belongs in a sound is kept', () => {
  const layers = { rain: 65, wind: 0, ocean: 900, 'drop table': 3 };
  const [row] = toRows([{ ...good, sound: { preset: 7, layers, extra: true } }]);
  assert.deepEqual(row!.sound, { preset: null, layers: { rain: 65 } });
});

test('the same session twice is one row', () => {
  assert.equal(toRows([good, { ...good, seconds: 60 }]).length, 1);
});
