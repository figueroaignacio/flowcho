import type { Day } from './data';
import type { LogEntry } from './session';

export type WeekStart = 'monday' | 'sunday';
export type WeekTotal = { minutes: number; days: number };

const DAY_MS = 86_400_000;

export const startOfDay = (time: number) => new Date(time).setHours(0, 0, 0, 0);

/** Moves by calendar days, so weeks with a clock change still have 7 of them. */
export function addDays(time: number, days: number) {
  const date = new Date(time);
  return date.setDate(date.getDate() + days);
}

export function startOfWeek(time: number, weekStart: WeekStart) {
  const day = new Date(time).getDay();
  return addDays(startOfDay(time), -((day - (weekStart === 'monday' ? 1 : 0) + 7) % 7));
}

const minutesOf = (entries: LogEntry[]) =>
  entries.reduce((total, entry) => total + entry.seconds, 0) / 60;
const between = (log: LogEntry[], from: number, to: number) =>
  log.filter((entry) => entry.id >= from && entry.id < to);

export const minutesToday = (log: LogEntry[], now: number) =>
  minutesOf(between(log, startOfDay(now), addDays(startOfDay(now), 1)));

export function weekDays(log: LogEntry[], now: number, weekStart: WeekStart): Day[] {
  const first = startOfWeek(now, weekStart);
  const today = startOfDay(now);
  return Array.from({ length: 7 }, (_, index) => {
    const day = addDays(first, index);
    const name = (weekday: 'short' | 'long') =>
      new Date(day).toLocaleDateString('en-US', { weekday });
    return {
      label: name('short'),
      name: name('long'),
      ahead: day > today,
      sessions: between(log, day, addDays(day, 1)).map((entry) => {
        const at = new Date(entry.id);
        return {
          start: at.getHours() + at.getMinutes() / 60,
          minutes: Math.max(1, Math.round(entry.seconds / 60)),
          mode: entry.modeId,
        };
      }),
    };
  });
}

/** Minutes logged last week up to this same weekday and time, or null with nothing to compare. */
export function lastWeekSoFar(log: LogEntry[], now: number, weekStart: WeekStart) {
  const from = addDays(startOfWeek(now, weekStart), -7);
  if (!log.some((entry) => entry.id < addDays(from, 7))) return null;
  return minutesOf(between(log, from, addDays(now, -7)));
}

/** The last `count` weeks, oldest first, ending with this one. */
export function weekTotals(
  log: LogEntry[],
  now: number,
  weekStart: WeekStart,
  count = 12,
): WeekTotal[] {
  const current = startOfWeek(now, weekStart);
  return Array.from({ length: count }, (_, index) => {
    const from = addDays(current, (index - count + 1) * 7);
    const entries = between(log, from, addDays(from, 7));
    return {
      minutes: Math.round(minutesOf(entries)),
      days: new Set(entries.map((entry) => startOfDay(entry.id))).size,
    };
  });
}

/** Full weeks since the first session, this one not counted, up to `most`. */
export function fullWeeksSince(log: LogEntry[], now: number, weekStart: WeekStart, most = 11) {
  if (log.length === 0) return 0;
  const first = startOfWeek(Math.min(...log.map((entry) => entry.id)), weekStart);
  const weeks = Math.round((startOfWeek(now, weekStart) - first) / (7 * DAY_MS));
  return Math.min(most, Math.max(0, weeks));
}
