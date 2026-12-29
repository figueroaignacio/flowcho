import { Tooltip } from '@/components/tooltip';
import { cn } from '@/lib/cn';
import { formatMinutes } from '../workspace/data';
import type { WeekTotal } from '../workspace/history';

export function TwelveWeeks({ weeks }: { weeks: WeekTotal[] }) {
  const last = weeks.length - 1;
  const most = Math.max(60, ...weeks.map((week) => week.minutes));
  return (
    <div className="flex flex-col gap-3">
      <ol className="flex items-end gap-1.5 md:gap-2.5">
        {weeks.map((week, index) => {
          const ago = last - index;
          const when = ago === 0 ? 'This week' : ago === 1 ? 'Last week' : `${ago} weeks ago`;
          const text = `${when}: ${formatMinutes(week.minutes)}, ${week.days} focus ${week.days === 1 ? 'day' : 'days'}`;
          return (
            <li key={when} className="min-w-0 flex-1 *:w-full">
              <Tooltip>
                <Tooltip.Trigger asChild>
                  <button
                    type="button"
                    aria-label={text}
                    className="group focus-visible:ring-ring flex w-full cursor-default! flex-col gap-2 rounded-sm outline-none focus-visible:ring-2"
                  >
                    <span className="flex h-36 w-full items-end">
                      <span
                        className={cn(
                          'group-hover:bg-foreground w-full rounded-t-sm transition-colors',
                          ago === 0 ? 'bg-primary' : 'bg-border-interactive',
                        )}
                        style={{ height: `${(week.minutes / most) * 100}%` }}
                      />
                    </span>
                    <span className="flex w-full justify-between gap-px">
                      {Array.from({ length: 7 }, (_, day) => (
                        <span
                          key={day}
                          className={cn(
                            'h-2 min-w-0 flex-1 rounded-[1px]',
                            day < week.days ? 'bg-foreground' : 'bg-border',
                          )}
                        />
                      ))}
                    </span>
                  </button>
                </Tooltip.Trigger>
                <Tooltip.Content>{text}</Tooltip.Content>
              </Tooltip>
            </li>
          );
        })}
      </ol>
      <div className="text-muted-foreground flex justify-between text-xs">
        <span>{last} weeks ago</span>
        <span>This week</span>
      </div>
    </div>
  );
}
