'use client';

import { Tooltip } from '@/components/tooltip';
import { cn } from '@/lib/cn';
import {
  type Day,
  dayMinutes,
  formatHour,
  formatMinutes,
  type ModeId,
  MODES,
} from '../workspace/data';

/** A working day, stretched to fit whoever starts at 5 or ends at midnight. */
function hoursOf(week: Day[]) {
  const blocks = week.flatMap((day) => day.sessions);
  const from = Math.min(8, ...blocks.map((block) => Math.floor(block.start)));
  const to = Math.min(
    24,
    Math.max(19, ...blocks.map((block) => Math.ceil(block.start + block.minutes / 60))),
  );
  const step = to - from <= 12 ? 2 : to - from <= 18 ? 3 : 4;
  const labels = [];
  for (let hour = from; hour < to; hour += step) labels.push(hour);
  return { from, to, labels };
}

const modeName = (id: ModeId) => MODES.find((mode) => mode.id === id)!.name;

const FILL: Record<ModeId, string> = {
  deep: 'bg-primary',
  creative: 'bg-border-interactive',
  light: 'ring-border-interactive ring-[1.5px] ring-inset',
};

export function WeekRhythm({ week }: { week: Day[] }) {
  const { from, to, labels } = hoursOf(week);
  const left = (hour: number) => `${((hour - from) / (to - from)) * 100}%`;
  return (
    <div className="flex flex-col gap-4">
      <ul className="text-muted-foreground flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {MODES.map((mode) => (
          <li key={mode.id} className="flex items-center gap-2">
            <span aria-hidden="true" className={cn('h-3 w-4 rounded-[3px]', FILL[mode.id])} />
            {mode.name}
          </li>
        ))}
      </ul>
      <ol className="flex flex-col gap-1.5">
        {week.map((day) => {
          const total = dayMinutes(day);
          return (
            <li
              key={day.label}
              className="grid grid-cols-[2.25rem_minmax(0,1fr)_3.75rem] items-center gap-3 md:gap-4"
            >
              <span className={cn('text-sm', day.ahead && 'text-muted-foreground')}>
                <span aria-hidden="true">{day.label}</span>
                <span className="sr-only">{day.name}</span>
              </span>
              <div className={cn('relative h-8 rounded-sm', !day.ahead && 'bg-surface-muted')}>
                {day.sessions.map((session) => {
                  const range = `${formatHour(session.start)} to ${formatHour(session.start + session.minutes / 60)}`;
                  const text = `${modeName(session.mode)}, ${session.minutes} min, ${range}`;
                  return (
                    <div
                      key={session.start}
                      className="absolute inset-y-0 min-w-1.5 *:size-full"
                      style={{
                        insetInlineStart: left(session.start),
                        width: `${(Math.min(session.minutes / 60, to - session.start) / (to - from)) * 100}%`,
                      }}
                    >
                      <Tooltip>
                        <Tooltip.Trigger asChild>
                          <button
                            type="button"
                            aria-label={`${day.name}: ${text}`}
                            className={cn(
                              'focus-visible:ring-ring focus-visible:ring-offset-background size-full cursor-default! rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
                              FILL[session.mode],
                            )}
                          />
                        </Tooltip.Trigger>
                        <Tooltip.Content>{text}</Tooltip.Content>
                      </Tooltip>
                    </div>
                  );
                })}
              </div>
              <span
                className={cn(
                  'text-end text-sm tabular-nums',
                  total === 0 && 'text-muted-foreground',
                )}
              >
                {day.ahead ? '' : formatMinutes(total)}
              </span>
            </li>
          );
        })}
      </ol>
      <div
        aria-hidden="true"
        className="text-muted-foreground relative ms-12 me-18 h-4 text-xs tabular-nums md:ms-13 md:me-19"
      >
        {labels.map((hour) => (
          <span
            key={hour}
            className="absolute max-[380px]:nth-[even]:hidden"
            style={{ insetInlineStart: left(hour) }}
          >
            {hour}:00
          </span>
        ))}
      </div>
    </div>
  );
}
