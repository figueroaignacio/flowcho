import { Tooltip } from '@/components/tooltip';
import { cn } from '@/lib/cn';
import { formatMinutes, type ModeId, MODES } from '../workspace/data';
import { formatDay, monthName, plural } from './words';
import type { Month } from './year';

const FILL: Record<ModeId, string> = {
  deep: 'bg-primary',
  creative: 'bg-border-interactive',
  light: 'ring-border-interactive ring-[1.5px] ring-inset',
};

export function MonthBars({
  months,
  pause,
}: {
  months: Month[];
  pause: { days: number; from: number } | null;
}) {
  const fullest = months.reduce((best, month) => (month.total > best.total ? month : best));
  const used = months.filter(({ total }) => total > 0).length;
  return (
    <section
      aria-labelledby="months"
      className="grid items-end gap-x-16 gap-y-7 md:grid-cols-[18.75rem_minmax(0,1fr)]"
    >
      <div className="flex flex-col gap-1.5">
        <h2 id="months" className="text-[17px] font-medium">
          Month by month
        </h2>
        {used < 2 ? (
          <p className="text-muted-foreground text-pretty">
            Months show up here once you have 2 to compare.
          </p>
        ) : (
          <>
            <p className="text-muted-foreground text-pretty">
              {monthName(fullest.month)} was your fullest, {formatMinutes(fullest.total)}.
              {pause &&
                ` Your longest break was ${plural(pause.days, 'day')}, from ${formatDay(pause.from)}.`}
            </p>
            <ul className="text-muted-foreground mt-3.5 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
              {MODES.map(({ id, name }) => (
                <li key={id} className="flex items-center gap-2">
                  <span aria-hidden="true" className={cn('h-3 w-4 rounded-[3px]', FILL[id])} />
                  {name}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {used >= 2 && (
        <ol className="flex items-end gap-1 md:gap-3">
          {months.map(({ month, minutes, total }) => {
            const parts = MODES.filter(({ id }) => minutes[id] > 0);
            const split = parts.map(({ id, name }) => `${name} ${formatMinutes(minutes[id])}`);
            const text = [`${monthName(month)}: ${formatMinutes(total)}`, ...split].join(', ');
            return (
              <li key={month} className="min-w-0 flex-1 *:w-full">
                <Tooltip>
                  <Tooltip.Trigger asChild>
                    <button
                      type="button"
                      aria-label={text}
                      className="focus-visible:ring-ring flex w-full cursor-default! flex-col gap-2 rounded-sm text-center text-xs/4 tabular-nums outline-none focus-visible:ring-2 md:text-[13px]/4"
                    >
                      <span className="flex h-44 w-full flex-col justify-end gap-2 md:h-60">
                        <span className={cn(month === fullest.month && 'font-semibold')}>
                          {total === 0
                            ? ''
                            : total < 60
                              ? formatMinutes(total)
                              : `${Math.round(total / 60)}h`}
                        </span>
                        <span
                          className="flex w-full flex-col-reverse gap-0.5 *:first:rounded-b-[1px] *:last:rounded-t-sm"
                          style={{ height: `${(total / fullest.total) * 88}%` }}
                        >
                          {parts.map(({ id }) => (
                            <span
                              key={id}
                              className={cn('min-h-0.75', FILL[id])}
                              style={{ flexGrow: minutes[id] }}
                            />
                          ))}
                        </span>
                      </span>
                      <span className="text-muted-foreground">
                        <span className="md:hidden">{monthName(month, 'short').slice(0, 1)}</span>
                        <span className="max-md:hidden">{monthName(month, 'short')}</span>
                      </span>
                    </button>
                  </Tooltip.Trigger>
                  <Tooltip.Content>{text}</Tooltip.Content>
                </Tooltip>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
