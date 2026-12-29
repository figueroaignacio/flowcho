import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Mix, Mode } from './data.ts';
import { begin } from './session.ts';
import { parseLog, parseState, type Saved } from './storage.ts';

const mix = { brown: { level: 70, muted: false }, rain: { level: 0, muted: false } } as Mix;
const mode = {
  id: 'deep',
  name: 'Deep work',
  summary: 'New words.',
  description: 'New words.',
  open: false,
  minutes: 90,
  breakMinutes: 15,
  presetId: 'deep-hum',
  hideInterface: true,
  fadeOut: true,
  autoBreak: false,
} satisfies Mode;
const defaults = {
  modes: [mode],
  modeId: 'deep',
  presets: [{ id: 'deep-hum', name: 'Deep hum', mix }],
  presetId: 'deep-hum',
  mix,
  settings: { theme: 'dark', volume: 60, showSeconds: true, dailyGoal: 4, name: '', sidebarOpen: false },
  session: null,
} as unknown as Saved;
const load = (saved: unknown) => parseState(JSON.stringify(saved), defaults);

test('starts from the defaults with nothing or with rubbish', () => {
  assert.equal(parseState(null, defaults), defaults);
  assert.equal(parseState('{oops', defaults), defaults);
  assert.equal(parseState('[]', defaults), defaults);
});

test('what was saved comes back the same', () => {
  const session = begin(1000, { kind: 'focus', modeId: 'deep', total: 5400, tab: 'a' });
  const saved = { ...defaults, presets: [], presetId: null, session };
  assert.deepEqual(load(saved), saved);
});

// FR-MOD-01.AC1, FR-SET-01.AC1
test('keeps the good fields and replaces the bad ones', () => {
  const { settings, modes } = load({
    settings: { theme: 'neon', volume: 900, showSeconds: false, dailyGoal: 'lots', name: 'Ana' },
    modes: [{ id: 'deep', name: 'Old words', minutes: 45, breakMinutes: 900 }],
  });
  assert.equal(settings.theme, 'dark');
  assert.equal(settings.volume, 60);
  assert.equal(settings.showSeconds, false);
  assert.equal(settings.dailyGoal, 4);
  assert.equal(settings.name, 'Ana');
  assert.equal(modes[0]!.minutes, 45);
  assert.equal(modes[0]!.breakMinutes, 15);
  assert.equal(modes[0]!.name, 'Deep work');
});

// FR-SET-02.AC1
test('the sidebar comes back as it was left, and closed otherwise', () => {
  assert.equal(load({ settings: { sidebarOpen: true } }).settings.sidebarOpen, true);
  assert.equal(load({ settings: { sidebarOpen: 'yes' } }).settings.sidebarOpen, false);
  assert.equal(load({ settings: {} }).settings.sidebarOpen, false);
});

// FR-SND-01.AC1
test('a mix always has every sound, within range', () => {
  const { mix: loaded } = load({ mix: { brown: { level: 400 }, rain: 'loud', harp: {} } });
  assert.deepEqual(loaded, {
    brown: { level: 100, muted: false },
    rain: { level: 0, muted: false },
  });
});

test('drops a session it cannot trust', () => {
  const session = begin(1000, { kind: 'focus', modeId: 'deep', total: 5400, tab: 'a' });
  assert.deepEqual(load({ session }).session, session);
  assert.equal(load({ session: { ...session, since: null } }).session, null);
  assert.equal(load({ session: { ...session, modeId: 'gone' } }).session, null);
  assert.equal(load({ session: { ...session, banked: -5 } }).session, null);
});

test('reads the log in order, without repeats or broken lines', () => {
  const line = (id: number) => ({ id, modeId: 'deep', seconds: 60, pauses: 0 });
  const raw = JSON.stringify([
    line(3),
    line(1),
    line(3),
    null,
    { id: 'x' },
    { ...line(9), modeId: '?' },
  ]);
  assert.deepEqual(
    parseLog(raw, ['deep']).map((entry) => entry.id),
    [1, 3],
  );
  assert.deepEqual(parseLog('nope', ['deep']), []);
});
