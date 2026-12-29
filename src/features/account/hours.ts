import { addDays, startOfDay, type WeekStart } from '../workspace/history.ts';
import type { LogEntry } from '../workspace/session';
import { median } from './year.ts';

/** Each mark on the ruler. */
export const STEP = 10;
const SLOT_MS = STEP * 60_000;
const SLOTS = (24 * 60) / STEP;
const PER_HOUR = 60 / STEP;

export interface Rhythm {
  /** The hours it covers: a working day, stretched to whoever starts at 5 or ends at midnight. */
  from: number;
  to: number;
  /** For each weekday, in how many weeks each 10 minutes had you in focus. */
  days: { name: string; label: string; weeks: number; counts: number[] }[];
  most: number;
}

export function rhythmOf(
  log: LogEntry[],
  until: number,
  weekStart: WeekStart,
  every: 1 | 2 = 1,
): Rhythm {
  const seen = Array.from({ length: 7 }, () => Array.from({ length: SLOTS }, () => new Set()));
  for (const { id, seconds } of log) {
    const end = id + seconds * 1000;
    // The middle of each 10 minutes counts, so a session that ends past midnight lands on both days.
    for (let at = Math.floor(id / SLOT_MS) * SLOT_MS + SLOT_MS / 2; at < end; at += SLOT_MS) {
      if (at < id) continue;
      const date = new Date(at);
      const slot = date.getHours() * PER_HOUR + Math.floor(date.getMinutes() / STEP);
      seen[date.getDay()]![slot]!.add(startOfDay(at));
    }
  }

  const weeks = [0, 0, 0, 0, 0, 0, 0];
  if (log.length > 0) {
    const first = startOfDay(Math.min(...log.map(({ id }) => id)));
    for (let day = first; day <= until; day = addDays(day, 1)) weeks[new Date(day).getDay()]! += 1;
  }

  const used = seen.flatMap((day) => day.flatMap((slot, index) => (slot.size > 0 ? [index] : [])));
  const from = Math.min(8, Math.floor(Math.min(...used) / PER_HOUR));
  const to = Math.max(19, Math.ceil((Math.max(-1, ...used) + 1) / PER_HOUR));
  const days = Array.from({ length: 7 }, (_, index) => {
    const day = (index + (weekStart === 'monday' ? 1 : 0)) % 7;
    const counts = seen[day]!.slice(from * PER_HOUR, to * PER_HOUR).map((slot) => slot.size);
    // January 4, 2026 was a Sunday.
    const name = new Date(2026, 0, 4 + day).toLocaleDateString('en-US', { weekday: 'long' });
    return {
      name,
      label: name.slice(0, 3),
      weeks: weeks[day]!,
      counts:
        every === 1
          ? counts
          : counts.flatMap((count, slot) => (slot % 2 ? [] : [Math.max(count, counts[slot + 1]!)])),
    };
  });
  return { from, to, days, most: Math.max(1, ...days.flatMap((day) => day.counts)) };
}

export interface Start {
  id: 'early' | 'noon' | 'afternoon' | 'evening';
  sessions: number;
  /** Without a pause. */
  quiet: number;
  /** Minutes, or null with nothing to go by. */
  typical: number | null;
}

const PARTS = [
  { id: 'early', until: 11 },
  { id: 'noon', until: 13 },
  { id: 'afternoon', until: 16 },
  { id: 'evening', until: 24 },
] as const;

/** How sessions go, by the hour they start. */
export function startsOf(log: LogEntry[]): Start[] {
  return PARTS.map(({ id, until }, index) => {
    const from = PARTS[index - 1]?.until ?? 0;
    const own = log.filter((entry) => {
      const hour = new Date(entry.id).getHours();
      return hour >= from && hour < until;
    });
    return {
      id,
      sessions: own.length,
      quiet: own.filter(({ pauses }) => pauses === 0).length,
      typical: own.length === 0 ? null : Math.round(median(own.map((entry) => entry.seconds / 60))),
    };
  });
}

/** Fewer than this and one odd day changes the answer. */
export const ENOUGH = 20;
const FEW = 10;
const CLEAR = 0.1;

export type Best =
  /** Not enough to say. */
  | { kind: 'early-days'; sessions: number }
  /** It nearly always starts at the same time, so there is nothing to compare. */
  | { kind: 'one'; start: Start }
  | { kind: 'even'; sessions: number; quiet: number }
  | { kind: 'best'; start: Start; rest: { sessions: number; quiet: number } };

const add = (starts: Start[]) =>
  starts.reduce(
    (sum, { sessions, quiet }) => ({
      sessions: sum.sessions + sessions,
      quiet: sum.quiet + quiet,
    }),
    { sessions: 0, quiet: 0 },
  );

/** The part of the day with the fewest pauses, only when the difference is clear. */
export function quietest(starts: Start[]): Best {
  const all = add(starts);
  const [start] = starts
    .filter(({ sessions }) => sessions >= FEW)
    .sort((a, b) => b.quiet / b.sessions - a.quiet / a.sessions);
  if (!start || all.sessions < ENOUGH) return { kind: 'early-days', sessions: all.sessions };
  const usual = starts.reduce((most, other) => (other.sessions > most.sessions ? other : most));
  if (all.sessions - usual.sessions < FEW) return { kind: 'one', start: usual };
  const rest = add(starts.filter((other) => other !== start));
  const clear = start.quiet / start.sessions - rest.quiet / rest.sessions >= CLEAR;
  return clear ? { kind: 'best', start, rest } : { kind: 'even', ...all };
}
