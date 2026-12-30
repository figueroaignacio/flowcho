import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { createMix, describeMix, musicOf, nameMix, withPlaylist } from './data.ts';
import { PLAYLISTS, trackUrl } from './playlists.ts';

const rain = createMix({ rain: 60 });
const preset = { id: 'rain', name: 'Rain room', mix: rain };

// FR-SND-03.AC1
test('one playlist at a time, at the level of the one before', () => {
  const first = withPlaylist(rain, 'classical');
  assert.equal(first.classical.level, 60);
  const quiet = { ...first, classical: { level: 20, muted: false } };
  const next = withPlaylist(quiet, 'lofi');
  assert.equal(musicOf(next)?.id, 'lofi');
  assert.equal(next.lofi.level, 20);
  assert.equal(next.classical.level, 0);
  assert.equal(next.rain.level, 60);
  assert.deepEqual(withPlaylist(next, null), rain);
});

test('the mix in use says what it is', () => {
  const both = withPlaylist(rain, 'medieval');
  assert.deepEqual(nameMix(rain, preset), { name: 'Rain room', note: null });
  assert.deepEqual(nameMix(both, preset), { name: 'Rain room', note: 'Medieval' });
  assert.deepEqual(nameMix(createMix({ rain: 10 }), preset), { name: 'Rain room', note: 'edited' });
  assert.deepEqual(nameMix(rain, { ...preset, mix: both }), { name: 'Rain room', note: 'edited' });
  assert.deepEqual(nameMix(both, null), { name: 'Unsaved mix', note: 'Medieval' });
  assert.deepEqual(nameMix(createMix({ lofi: 40 }), null), { name: 'Lo-fi', note: null });
  assert.deepEqual(nameMix(createMix(), null), { name: 'No mix', note: null });
  assert.equal(describeMix(both), 'Rain, medieval');
});

// FR-SND-03.AC2
test('every track has its file', () => {
  for (const playlist of PLAYLISTS) {
    playlist.tracks.forEach((_, index) => {
      const url = trackUrl(playlist, index);
      assert.ok(existsSync(`public${url}`), url);
    });
  }
});
