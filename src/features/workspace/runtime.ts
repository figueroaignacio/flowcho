import { chime, perform, prepare } from '../sound/engine';
import { formatMinutes } from './data';
import { notify } from './notify';
import { endsAt, type Session } from './session';
import { actions, catchUp, getState, keepInSync, markSeen, subscribe, thisTab } from './store';

/** What goes on behind the screens: sound, the alarm, the screen lock and the theme. */

const HEARTBEAT = 20_000;
/** How long a second tab waits for the first one to end the session. */
const GRACE = 1500;
const LATE = 5 * 60_000;

let started = false;
let seen = 0;
let alarm: Worker | null = null;
let alarmAt: number | null = null;
let lock: WakeLockSentinel | null = null;
let wantsLock = false;
let heard: Session | null = null;

const isOurs = (session: Session) => session.tab === thisTab();

function playSound() {
  const { session, settings, mix, listening, modes } = getState();
  const mine = session !== null && session.kind === 'focus' && isOurs(session);
  const running = mine && session.status === 'running';
  const held = mine && session.status === 'paused' && settings.keepSoundOnPause;
  const mode = modes.find((entry) => entry.id === session?.modeId);
  const fresh = session !== null && session.id !== heard?.id && session.banked === 0;
  if (running) heard = session;
  perform({
    playing: settings.soundOn && (running || held || listening),
    mix,
    volume: settings.volume,
    fadeIn: running && fresh && settings.fadeIn ? 5 : 0.8,
    fadeOutBy: running && mode?.fadeOut ? endsAt(session) : null,
  });
  if (settings.soundOn) prepare(mix);
}

function setAlarm() {
  const { session } = getState();
  let at = session?.status === 'running' ? endsAt(session) : null;
  if (at !== null && !isOurs(session!)) at += GRACE;
  if (at === alarmAt) return;
  alarmAt = at;
  if (at === null) return alarm?.postMessage(null);
  if (!alarm) {
    alarm = new Worker(new URL('./alarm.worker.ts', import.meta.url), { type: 'module' });
    alarm.onmessage = check;
  }
  alarm.postMessage(Math.max(0, at - Date.now()));
}

async function holdScreen() {
  const { session, settings } = getState();
  wantsLock = settings.keepAwake && session?.kind === 'focus' && session.status === 'running';
  if (!wantsLock) {
    await lock?.release();
    lock = null;
    return;
  }
  if ((lock && !lock.released) || document.visibilityState !== 'visible') return;
  if (!('wakeLock' in navigator)) return;
  // Refused on low battery. The session goes on either way.
  const next = await navigator.wakeLock.request('screen').catch(() => null);
  if (wantsLock && (!lock || lock.released)) lock = next;
  else await next?.release();
}

const prefersDark = () => window.matchMedia('(prefers-color-scheme: dark)');

function applyTheme() {
  const { theme } = getState().settings;
  const dark = theme === 'dark' || (theme === 'system' && prefersDark().matches);
  document.documentElement.classList.toggle('dark', dark);
}

function announce(session: Session) {
  const { settings, modes } = getState();
  const mode = modes.find((entry) => entry.id === session.modeId)!;
  const breakNext = session.kind === 'focus' && mode.autoBreak;
  if (breakNext) actions.startBreak();
  if (settings.chime && settings.soundOn) void chime(settings.volume);
  const name = settings.name.trim();
  if (session.kind === 'break') {
    if (settings.notifyBreak) {
      void notify(
        name ? `Break over, ${name}` : 'Break over',
        'Your next session is ready to start.',
      );
    }
  } else if (settings.notifyEnd) {
    const done = `${formatMinutes(session.banked / 60)} of ${mode.name.toLowerCase()}.`;
    const rest = `Your ${mode.breakMinutes} min break ${breakNext ? 'has started' : 'is ready'}.`;
    void notify(name ? `Session complete, ${name}` : 'Session complete', `${done} ${rest}`);
  }
}

function check() {
  const now = Date.now();
  const { session } = getState();
  const due = session && endsAt(session);
  const ended = catchUp(now, seen);
  seen = now;
  markSeen(now);
  alarmAt = null;
  setAlarm();
  // A laptop that wakes up hours later has no news to give.
  if (ended && due !== null && now - due < LATE) announce(ended);
}

function react() {
  playSound();
  setAlarm();
  applyTheme();
  void holdScreen();
}

export function startRuntime() {
  if (started) return;
  started = true;
  seen = Date.now();
  keepInSync();
  subscribe(react);
  react();
  setInterval(check, HEARTBEAT);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    check();
    react();
  });
  prefersDark().addEventListener('change', applyTheme);
}
