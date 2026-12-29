import { createMix, MODES, type Mode, type ModeId, type Mix, type Preset, PRESETS } from './data';
import {
  begin,
  countSince,
  end,
  endsAt,
  type LogEntry,
  pause,
  resume,
  type Session,
  settle,
  toLogEntry,
} from './session';
import {
  LOG_KEY,
  parseLog,
  parseState,
  type Saved,
  SEEN_KEY,
  type Settings,
  STATE_KEY,
} from './storage';

export type State = Saved & {
  log: LogEntry[];
  /** The mixer is playing with no session running. Never saved. */
  listening: boolean;
  /** An open session stopped by itself: when Momentum was last awake. Never saved. */
  away: number | null;
  /** False when the browser refuses to keep anything. */
  canSave: boolean;
};

const DEFAULTS: Saved = {
  modes: MODES,
  modeId: 'deep',
  presets: PRESETS,
  presetId: 'deep-hum',
  mix: PRESETS.find((entry) => entry.id === 'deep-hum')!.mix,
  settings: {
    theme: 'dark',
    showSeconds: true,
    volume: 60,
    soundOn: true,
    keepSoundOnPause: false,
    fadeIn: true,
    direction: 'down',
    dailyGoal: 4,
    daysGoal: 5,
    confirmFinish: false,
    keepAwake: true,
    notifyEnd: false,
    notifyBreak: false,
    chime: true,
    name: '',
    weekStart: 'monday',
  },
  session: null,
};

/** An ended session older than this has had its moment: open on a clean timer. */
const STALE = 60 * 60_000;
const MODE_IDS = MODES.map((mode) => mode.id);

let state: State | null = null;
let saving: ReturnType<typeof setTimeout> | undefined;
let tab: string | undefined;
const listeners = new Set<() => void>();

function attempt<Result>(work: () => Result): Result | null {
  try {
    return work();
  } catch {
    return null;
  }
}

/** Survives a reload, not a new tab. */
export function thisTab() {
  tab ??=
    attempt(() => sessionStorage.getItem('momentum:tab')) ?? Math.random().toString(36).slice(2);
  attempt(() => sessionStorage.setItem('momentum:tab', tab!));
  return tab;
}

const readLog = () =>
  parseLog(
    attempt(() => localStorage.getItem(LOG_KEY)),
    MODE_IDS,
  );

/** Adds to what is on disk now, not to what this tab remembers. */
function withEntry(log: LogEntry[], session: Session) {
  const entry = toLogEntry(session);
  if (!entry) return log;
  const known = new Map([...log, ...readLog()].map((item) => [item.id, item]));
  known.set(entry.id, entry);
  const next = [...known.values()].sort((a, b) => a.id - b.id);
  attempt(() => localStorage.setItem(LOG_KEY, JSON.stringify(next)));
  return next;
}

function load(): State {
  const now = Date.now();
  const saved = parseState(
    attempt(() => localStorage.getItem(STATE_KEY)),
    DEFAULTS,
  );
  const seen = Number(attempt(() => localStorage.getItem(SEEN_KEY))) || now;
  const canSave =
    attempt(() => {
      localStorage.setItem(SEEN_KEY, String(now));
      return true;
    }) ?? false;
  const next: State = { ...saved, log: readLog(), listening: false, away: null, canSave };
  return next.session ? { ...next, ...settled(next, next.session, now, seen) } : next;
}

function settled(current: State, before: Session, now: number, seen: number): Partial<State> {
  const session = settle(before, now, seen);
  if (session.status === 'done') {
    const over = endsAt(before) ?? seen;
    return {
      log: withEntry(current.log, session),
      session: now - over > STALE ? null : session,
    };
  }
  return { session, away: session === before ? current.away : seen };
}

export const getState = () => (state ??= load());

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function save() {
  clearTimeout(saving);
  saving = undefined;
  const { modes, modeId, presets, presetId, mix, settings, session } = getState();
  const saved: Saved = { modes, modeId, presets, presetId, mix, settings, session };
  attempt(() => localStorage.setItem(STATE_KEY, JSON.stringify(saved)));
}

function set(patch: Partial<State>) {
  const before = getState();
  state = { ...before, ...patch };
  // A fader moves many times a second. The session cannot wait.
  if (state.session !== before.session) save();
  else saving ??= setTimeout(save, 250);
  for (const listener of listeners) listener();
}

/** Called once, from the runtime. */
export function keepInSync() {
  window.addEventListener('pagehide', () => saving !== undefined && save());
  window.addEventListener('storage', ({ key }) => {
    if (key !== STATE_KEY && key !== LOG_KEY && key !== null) return;
    clearTimeout(saving);
    saving = undefined;
    const raw = attempt(() => localStorage.getItem(STATE_KEY));
    state = { ...getState(), ...parseState(raw, DEFAULTS), log: readLog() };
    for (const listener of listeners) listener();
  });
}

export const markSeen = (now: number) =>
  void attempt(() => localStorage.setItem(SEEN_KEY, String(now)));

/** Brings the session up to date after a wait. Returns the session if it just ended. */
export function catchUp(now: number, seen: number): Session | null {
  const current = getState();
  if (!current.session) return null;
  const session = settle(current.session, now, seen);
  if (session === current.session) return null;
  if (session.status !== 'done') {
    set({ session, away: seen });
    return null;
  }
  set({ session, log: withEntry(current.log, session) });
  return session;
}

function loadPreset(preset: Preset | undefined): Partial<State> {
  return preset ? { presetId: preset.id, mix: preset.mix } : {};
}

const live = ({ session }: State) =>
  session !== null && session.status !== 'done' && session.kind === 'focus';

function startWith(plan: Pick<Session, 'kind' | 'modeId' | 'total'>) {
  const current = getState();
  const now = Date.now();
  // Starting over does not throw away the time already put in.
  const log =
    current.session && live(current)
      ? withEntry(current.log, end(current.session, now))
      : current.log;
  set({ log, session: begin(now, { ...plan, tab: thisTab() }), listening: false, away: null });
}

const currentMode = ({ modes, modeId, session }: State) =>
  modes.find((entry) => entry.id === (session?.modeId ?? modeId))!;

export const actions = {
  selectMode(id: ModeId) {
    const current = getState();
    const mode = current.modes.find((entry) => entry.id === id);
    const preset = current.presets.find((entry) => entry.id === mode?.presetId);
    // Looking at another mode must not change the sound of a session in progress.
    set({ modeId: id, ...(live(current) ? {} : loadPreset(preset)) });
  },
  updateMode(id: ModeId, patch: Partial<Mode>) {
    const { modes } = getState();
    set({ modes: modes.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)) });
  },

  applyPreset: (preset: Preset) => set(loadPreset(preset)),
  setLayer(id: keyof Mix, patch: Partial<Mix[keyof Mix]>) {
    const { mix } = getState();
    set({ mix: { ...mix, [id]: { ...mix[id], ...patch } } });
  },
  clearMix: () => set({ presetId: null, mix: createMix() }),
  savePreset(name: string) {
    const { presets, mix } = getState();
    const preset = { id: `preset-${Date.now()}`, name, mix };
    set({ presets: [...presets, preset], presetId: preset.id });
  },
  replacePreset(id: string) {
    const { presets, mix } = getState();
    set({ presets: presets.map((entry) => (entry.id === id ? { ...entry, mix } : entry)) });
  },
  deletePreset(id: string) {
    const { presets, presetId } = getState();
    set({
      presets: presets.filter((entry) => entry.id !== id),
      presetId: presetId === id ? null : presetId,
    });
  },
  setPresets: (presets: Preset[]) => set({ presets }),

  updateSettings: (patch: Partial<Settings>) =>
    set({ settings: { ...getState().settings, ...patch } }),
  listen(listening: boolean) {
    const { settings, session, listening: before } = getState();
    const inSession = session?.kind === 'focus' && session.status === 'running';
    if (listening && inSession) return;
    if (listening === before && (settings.soundOn || !listening)) return;
    set({ listening, settings: listening ? { ...settings, soundOn: true } : settings });
  },

  start() {
    const { modes, modeId } = getState();
    const mode = modes.find((entry) => entry.id === modeId)!;
    startWith({ kind: 'focus', modeId, total: mode.open ? null : mode.minutes * 60 });
  },
  startBreak() {
    const mode = currentMode(getState());
    startWith({ kind: 'break', modeId: mode.id, total: mode.breakMinutes * 60 });
  },
  pause() {
    const { session } = getState();
    if (session?.status === 'running') set({ session: pause(session, Date.now()) });
  },
  resume() {
    const { session } = getState();
    if (session?.status !== 'paused') return;
    const next = { ...resume(session, Date.now()), tab: thisTab() };
    set({ session: next, away: null, listening: false });
  },
  /** Returns false when it was too short to count. */
  finish() {
    const { session, log } = getState();
    if (!session) return true;
    const ended = end(session, Date.now());
    const counts = toLogEntry(ended) !== null;
    set({ session: counts ? ended : null, log: withEntry(log, ended), away: null });
    return counts || session.kind === 'break';
  },
  close: () => set({ session: null, away: null }),
  /** Moves the sound of this session to the tab in front of you. */
  playHere() {
    const { session } = getState();
    if (session) set({ session: { ...session, tab: thisTab() } });
  },
  countAway() {
    const { session, away } = getState();
    if (session?.status !== 'paused' || away === null) return;
    set({ session: { ...countSince(session, away), tab: thisTab() }, away: null });
  },

  erase() {
    attempt(() => localStorage.removeItem(LOG_KEY));
    set({ ...DEFAULTS, log: [], listening: false, away: null });
  },
};
