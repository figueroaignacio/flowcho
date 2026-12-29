import type { Layer, Mix, Mode, ModeId, Preset } from './data';
import { type LogEntry, type Session, toPlaying } from './session.ts';

export type Settings = {
  theme: 'dark' | 'light' | 'system';
  showSeconds: boolean;
  volume: number;
  soundOn: boolean;
  keepSoundOnPause: boolean;
  fadeIn: boolean;
  direction: 'down' | 'up';
  dailyGoal: number;
  daysGoal: number;
  confirmFinish: boolean;
  keepAwake: boolean;
  notifyEnd: boolean;
  notifyBreak: boolean;
  chime: boolean;
  name: string;
  weekStart: 'monday' | 'sunday';
  sidebarOpen: boolean;
};

export type Saved = {
  modes: Mode[];
  modeId: ModeId;
  presets: Preset[];
  presetId: string | null;
  mix: Mix;
  settings: Settings;
  session: Session | null;
};

export const STATE_KEY = 'momentum:state';
export const LOG_KEY = 'momentum:log';
export const SEEN_KEY = 'momentum:seen';

const CHOICES: Partial<Record<keyof Settings, readonly string[]>> = {
  theme: ['dark', 'light', 'system'],
  direction: ['down', 'up'],
  weekStart: ['monday', 'sunday'],
};
const RANGES: Record<string, readonly [number, number]> = {
  volume: [0, 100],
  dailyGoal: [1, 12],
  daysGoal: [1, 7],
  minutes: [5, 180],
  breakMinutes: [5, 60],
};

type Loose = Record<string, unknown>;
const isObject = (value: unknown): value is Loose =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

function read(raw: string | null): unknown {
  try {
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

/** Keeps each saved field that still has the right shape, and the default for the rest. */
function merge<Shape extends object>(defaults: Shape, saved: unknown): Shape {
  if (!isObject(saved)) return defaults;
  const result: Loose = Object.fromEntries(Object.entries(defaults));
  for (const [key, fallback] of Object.entries(defaults)) {
    const value = saved[key];
    if (typeof value !== typeof fallback) continue;
    const choices = CHOICES[key as keyof Settings];
    if (choices && !choices.includes(value as string)) continue;
    const range = RANGES[key];
    if (range && !((value as number) >= range[0] && (value as number) <= range[1])) continue;
    result[key] = value;
  }
  return result as Shape;
}

function toMix(saved: unknown, empty: Mix): Mix {
  if (!isObject(saved)) return empty;
  return Object.fromEntries(
    Object.keys(empty).map((id): [string, Layer] => {
      const layer = saved[id];
      if (!isObject(layer) || !isCount(layer.level)) return [id, { level: 0, muted: false }];
      return [id, { level: Math.min(100, layer.level), muted: layer.muted === true }];
    }),
  ) as Mix;
}

function toSession(saved: unknown, modeIds: ModeId[]): Session | null {
  if (!isObject(saved)) return null;
  const { id, kind, modeId, status, total, banked, since, pauses, tab } = saved;
  const running = status === 'running';
  const sound =
    isCount(id) &&
    (kind === 'focus' || kind === 'break') &&
    modeIds.includes(modeId as ModeId) &&
    (running || status === 'paused' || status === 'done') &&
    (total === null || isCount(total)) &&
    isCount(banked) &&
    (running ? isCount(since) : since === null) &&
    isCount(pauses) &&
    typeof tab === 'string';
  return sound ? (saved as Session) : null;
}

export function parseState(raw: string | null, defaults: Saved): Saved {
  const saved = read(raw);
  if (!isObject(saved)) return defaults;
  const list = (value: unknown) => (Array.isArray(value) ? value.filter(isObject) : []);
  const savedModes = list(saved.modes);
  const presets = Array.isArray(saved.presets)
    ? list(saved.presets)
        .filter((entry) => typeof entry.id === 'string' && typeof entry.name === 'string')
        .map((entry) => ({ ...entry, mix: toMix(entry.mix, defaults.mix) }) as Preset)
    : defaults.presets;
  const modes = defaults.modes.map((mode) => {
    const { id, name, summary, description } = mode;
    // The words come from the app, so new copy reaches people with saved settings.
    const found = savedModes.find((entry) => entry.id === id);
    return { ...merge(mode, found), id, name, summary, description };
  });
  const modeIds = modes.map((mode) => mode.id);
  return {
    modes,
    modeId: modeIds.includes(saved.modeId as ModeId) ? (saved.modeId as ModeId) : defaults.modeId,
    presets,
    presetId: presets.some((entry) => entry.id === saved.presetId)
      ? (saved.presetId as string)
      : null,
    mix: 'mix' in saved ? toMix(saved.mix, defaults.mix) : defaults.mix,
    settings: merge(defaults.settings, saved.settings),
    session: toSession(saved.session, modeIds),
  };
}

export function parseLog(raw: string | null, modeIds: ModeId[]): LogEntry[] {
  const saved = read(raw);
  if (!Array.isArray(saved)) return [];
  const seen = new Set<number>();
  return saved
    .filter((entry): entry is Loose & Pick<LogEntry, 'id' | 'modeId' | 'seconds'> => {
      if (!isObject(entry) || !isCount(entry.id) || !isCount(entry.seconds)) return false;
      if (!modeIds.includes(entry.modeId as ModeId) || seen.has(entry.id)) return false;
      seen.add(entry.id);
      return true;
    })
    .map(({ id, modeId, seconds, pauses, sound, owner, saved: kept }): LogEntry => {
      const playing = toPlaying(sound);
      return {
        id,
        modeId,
        seconds,
        pauses: isCount(pauses) ? pauses : 0,
        ...(playing && { sound: playing }),
        ...(typeof owner === 'string' && { owner }),
        ...(typeof owner === 'string' && kept === true && { saved: true }),
      };
    })
    .sort((a, b) => a.id - b.id);
}
