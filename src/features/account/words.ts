import type { Start } from './hours';

const day = (time: number, month = true) =>
  new Date(time).toLocaleDateString(
    'en-US',
    month ? { month: 'long', day: 'numeric' } : { day: 'numeric' },
  );

export const formatDay = (time: number) => day(time);

/** June 22 to 28, or June 29 to July 5. */
export function formatWeek({ from, to }: { from: number; to: number }) {
  return `${day(from)} to ${day(to, new Date(from).getMonth() !== new Date(to).getMonth())}`;
}

export const monthName = (month: number, style: 'long' | 'short' = 'long') =>
  new Date(2026, month, 1).toLocaleDateString('en-US', { month: style });

export const plural = (count: number, one: string) => `${count} ${one}${count === 1 ? '' : 's'}`;

export const PARTS: Record<Start['id'], { row: string; when: string }> = {
  early: { row: 'Before 11:00', when: 'before 11:00' },
  noon: { row: '11:00 to 13:00', when: 'between 11:00 and 13:00' },
  afternoon: { row: '13:00 to 16:00', when: 'between 13:00 and 16:00' },
  evening: { row: 'After 16:00', when: 'after 16:00' },
};
