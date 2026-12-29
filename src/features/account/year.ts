import type { ModeId } from '../workspace/data';
import { addDays, startOfDay, startOfWeek, type WeekStart } from '../workspace/history.ts';
import type { LogEntry } from '../workspace/session';

const DAY_MS = 86_400_000;
/** Rounded, since a day with a clock change has 23 or 25 hours. */
const daysBetween = (from: number, to: number) =>
  Math.round((startOfDay(to) - startOfDay(from)) / DAY_MS);
const minutesOf = ({ seconds }: LogEntry) => seconds / 60;
const total = (values: number[]) => values.reduce((sum, value) => sum + value, 0);

export function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const half = sorted.length >> 1;
  return sorted.length % 2 ? sorted[half]! : (sorted[half - 1]! + sorted[half]!) / 2;
}

/** Every year with a session, and this one. Oldest first. */
export function yearsOf(log: LogEntry[], now: number) {
  const years = new Set(log.map(({ id }) => new Date(id).getFullYear()));
  return [...years.add(new Date(now).getFullYear())].sort((a, b) => a - b);
}

export const inYear = (log: LogEntry[], year: number) =>
  log.filter(({ id }) => new Date(id).getFullYear() === year);

export const BEFORE = -1;
export const AHEAD = -2;

export interface Calendar {
  /** Minutes for each day, 7 for each week. BEFORE the first session, or still AHEAD. */
  days: number[];
  weeks: { from: number; to: number; minutes: number; sessions: number; days: number }[];
  /** The weeks worth looking at: from the first session to today. */
  first: number;
  last: number;
  /** The week with the most time in it. */
  fullest: number;
  /** Where each month starts, in weeks. */
  months: { name: string; at: number }[];
}

function calendar(log: LogEntry[], now: number, start: number, end: number): Calendar {
  const count = Math.round(daysBetween(start, end) / 7);
  const days = Array.from({ length: count * 7 }, () => 0);
  const sessions = Array.from({ length: count }, () => 0);
  for (const entry of log) {
    const day = daysBetween(start, entry.id);
    if (day < 0 || day >= days.length) continue;
    days[day]! += minutesOf(entry);
    sessions[Math.floor(day / 7)]! += 1;
  }

  const today = daysBetween(start, now);
  const begin = log.length > 0 ? daysBetween(start, Math.min(...log.map(({ id }) => id))) : today;
  const weeks = sessions.map((amount, week) => {
    const own = days.slice(week * 7, week * 7 + 7);
    return {
      from: addDays(start, week * 7),
      to: addDays(start, week * 7 + 6),
      minutes: total(own),
      sessions: amount,
      days: own.filter((minutes) => minutes > 0).length,
    };
  });
  const months = [];
  const first = new Date(start);
  for (let index = 0; index < 14; index++) {
    const month = new Date(first.getFullYear(), first.getMonth() + index, 1).getTime();
    const at = daysBetween(start, month) / 7;
    // The last weeks have no room left for a name.
    if (at < 0 || at > count - 2) continue;
    months.push({ name: new Date(month).toLocaleDateString('en-US', { month: 'short' }), at });
  }
  const within = (day: number) => Math.min(count - 1, Math.max(0, Math.floor(day / 7)));
  return {
    days: days.map((minutes, day) => (day > today ? AHEAD : day < begin ? BEFORE : minutes)),
    weeks,
    first: within(begin),
    last: within(today),
    fullest: weeks.reduce(
      (best, week, index) => (week.minutes > weeks[best]!.minutes ? index : best),
      0,
    ),
    months,
  };
}

/** The whole year in weeks. The first and the last one may borrow days from its neighbours. */
export function calendarOf(log: LogEntry[], now: number, weekStart: WeekStart, year: number) {
  const start = startOfWeek(new Date(year, 0, 1).getTime(), weekStart);
  const end = addDays(startOfWeek(new Date(year, 11, 31).getTime(), weekStart), 7);
  return calendar(inYear(log, year), now, start, end);
}

/** The 53 weeks up to this one, with only the last 12 filled in. */
export function calendarSoFar(log: LogEntry[], now: number, weekStart: WeekStart) {
  const current = startOfWeek(now, weekStart);
  const recent = log.filter(({ id }) => id >= addDays(current, -11 * 7));
  return calendar(recent, now, addDays(current, -52 * 7), addDays(current, 7));
}

export interface Month {
  month: number;
  minutes: Record<ModeId, number>;
  total: number;
}

/** From the first month with a session to `until`. */
export function monthsOf(log: LogEntry[], until: number): Month[] {
  if (log.length === 0) return [];
  const from = new Date(Math.min(...log.map(({ id }) => id))).getMonth();
  const months = Array.from({ length: Math.max(1, until - from + 1) }, (_, index): Month => {
    return { month: from + index, minutes: { deep: 0, creative: 0, light: 0 }, total: 0 };
  });
  for (const entry of log) {
    const month = months[new Date(entry.id).getMonth() - from];
    if (!month) continue;
    month.minutes[entry.modeId] += minutesOf(entry);
    month.total += minutesOf(entry);
  }
  return months;
}

/** The longest run of whole days with no session between 2 that have one, from a week up. */
export function longestBreak(log: LogEntry[]) {
  const days = [...new Set(log.map(({ id }) => startOfDay(id)))].sort((a, b) => a - b);
  let best: { days: number; from: number } | null = null;
  for (let index = 1; index < days.length; index++) {
    const off = daysBetween(days[index - 1]!, days[index]!) - 1;
    if (off >= 7 && off > (best?.days ?? 0))
      best = { days: off, from: addDays(days[index - 1]!, 1) };
  }
  return best;
}

/** When the day usually starts, in hours. Null until there are 5 days to go by. */
export function usualStart(log: LogEntry[]) {
  const starts = new Map<number, number>();
  for (const { id } of log) {
    const day = startOfDay(id);
    const hour = new Date(id).getHours() + new Date(id).getMinutes() / 60;
    starts.set(day, Math.min(starts.get(day) ?? 24, hour));
  }
  return starts.size < 5 ? null : median([...starts.values()]);
}

export function mainMode(log: LogEntry[]) {
  const all = total(log.map(minutesOf));
  const modes = (['deep', 'creative', 'light'] satisfies ModeId[]).map((id) => ({
    id,
    share: all && total(log.filter(({ modeId }) => modeId === id).map(minutesOf)) / all,
  }));
  return modes.reduce((best, mode) => (mode.share > best.share ? mode : best));
}
