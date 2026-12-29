import type { ModeId } from './data';

/** A session is kept as moments in time, so a reload or a sleeping laptop cannot lose count. */
export type Session = {
  /** When it started, in ms. Also its identity in the log. */
  id: number;
  kind: 'focus' | 'break';
  modeId: ModeId;
  status: 'running' | 'paused' | 'done';
  /** Planned seconds, or null when open ended. */
  total: number | null;
  /** Seconds focused before the current stretch. */
  banked: number;
  /** When the current stretch started, in ms. */
  since: number | null;
  pauses: number;
  /** The tab that plays the sound and gives the notice, so 2 open tabs do not double up. */
  tab: string;
};

export type LogEntry = {
  id: number;
  modeId: ModeId;
  seconds: number;
  pauses: number;
};

/** Anything shorter is a false start, not a session. */
export const SHORTEST = 60;
/** With no sign of life for this long, an open session stops at the last one. */
export const GAP = 3 * 60_000;

export function begin(
  now: number,
  plan: Pick<Session, 'kind' | 'modeId' | 'total' | 'tab'>,
): Session {
  return { ...plan, id: now, status: 'running', banked: 0, since: now, pauses: 0 };
}

export function elapsedAt(session: Session, now: number) {
  const live = session.since === null ? 0 : Math.max(0, now - session.since) / 1000;
  return Math.min(session.total ?? Infinity, session.banked + live);
}

export function endsAt(session: Session) {
  if (session.since === null || session.total === null) return null;
  return session.since + (session.total - session.banked) * 1000;
}

const stop = (session: Session, now: number, status: 'paused' | 'done'): Session => ({
  ...session,
  status,
  banked: elapsedAt(session, now),
  since: null,
});

export const pause = (session: Session, now: number): Session => ({
  ...stop(session, now, 'paused'),
  pauses: session.pauses + 1,
});
export const resume = (session: Session, now: number): Session => ({
  ...session,
  status: 'running',
  since: now,
});
export const end = (session: Session, now: number) => stop(session, now, 'done');

/** Where a running session stands at `now`, last seen alive at `seen`. */
export function settle(session: Session, now: number, seen: number): Session {
  if (session.status !== 'running') return session;
  const finish = endsAt(session);
  if (finish !== null) return finish <= now ? end(session, finish) : session;
  if (now - seen <= GAP) return session;
  return pause(session, Math.max(seen, session.since ?? seen));
}

export function toLogEntry(session: Session): LogEntry | null {
  if (session.kind !== 'focus' || session.banked < SHORTEST) return null;
  const { id, modeId, banked, pauses } = session;
  return { id, modeId, seconds: Math.round(banked), pauses };
}

/** Undoes the pause `settle` made: the time away counts after all. */
export const countSince = (session: Session, from: number): Session => ({
  ...session,
  status: 'running',
  since: from,
  pauses: Math.max(0, session.pauses - 1),
});
