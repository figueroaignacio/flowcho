import * as React from 'react';
import { cn } from '@/lib/cn';
import { formatHour, formatMinutes } from '../workspace/data';
import type { WeekStart } from '../workspace/history';
import type { LogEntry } from '../workspace/session';
import { usePhone } from '../workspace/use-phone';
import { type Best, ENOUGH, quietest, rhythmOf, type Start, startsOf, STEP } from './hours';
import { Scrub } from './scrub';
import { PARTS, plural } from './words';

function headline(best: Best) {
  switch (best.kind) {
    case 'early-days':
      return {
        title: 'Your best hours show up with time',
        text: `After about ${ENOUGH} sessions this says when you pause less. You have ${best.sessions}.`,
      };
    case 'one':
      return {
        title: `You nearly always start ${PARTS[best.start.id].when}`,
        text: `${best.start.quiet} of those ${best.start.sessions} sessions had no pause. There is little in the rest of the day to compare them with.`,
      };
    case 'even':
      return {
        title: 'You focus the same at any hour',
        text: `${best.quiet} of your ${best.sessions} sessions had no pause, and the time you start makes no clear difference.`,
      };
    case 'best':
      return {
        title: `You pause less ${PARTS[best.start.id].when}`,
        text: `${best.start.quiet} of the ${best.start.sessions} sessions you started ${PARTS[best.start.id].when} had no pause. The rest of the day, it was ${best.rest.quiet} of ${best.rest.sessions}.`,
      };
  }
}

function Ruler({
  log,
  until,
  weekStart,
}: {
  log: LogEntry[];
  until: number;
  weekStart: WeekStart;
}) {
  const phone = usePhone();
  const every = phone ? 2 : 1;
  const { from, to, days, most } = React.useMemo(
    () => rhythmOf(log, until, weekStart, every),
    [log, until, weekStart, every],
  );
  const marks = days[0]!.counts.length;
  const busiest = React.useMemo(() => {
    const totals = days[0]!.counts.map((_, mark) =>
      days.reduce((sum, { counts }) => sum + counts[mark]!, 0),
    );
    return totals.indexOf(Math.max(...totals));
  }, [days]);
  const [picked, setPicked] = React.useState<number | null>(null);
  const at = Math.min(marks - 1, picked ?? busiest);

  const time = formatHour(from + (at * every * STEP) / 60);
  const often = days.reduce((best, day) =>
    day.weeks > 0 && day.counts[at]! / day.weeks > best.counts[at]! / Math.max(1, best.weeks)
      ? day
      : best,
  );
  const says =
    often.counts[at] === 0
      ? `${time}, never in focus`
      : `${time}, most often on ${often.name}, ${often.counts[at]} of ${plural(often.weeks, 'week')}`;
  const space = to - from <= 12 ? 2 : to - from <= 18 ? 3 : 4;
  const labels = [];
  for (let hour = from; hour < to - 0.5; hour += phone ? space + 1 : space) labels.push(hour);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end justify-between gap-6 pb-2">
        <div className="flex max-w-115 flex-col gap-1">
          <h3 className="text-[17px] font-medium">When you are in focus</h3>
          <p className="text-muted-foreground text-[15px] text-pretty">
            Each mark is {every * STEP} minutes. Taller means more weeks, brighter means more than
            half of them.
          </p>
        </div>
        <p
          aria-hidden="true"
          className="shrink-0 text-[1.75rem] leading-none font-semibold tracking-[-0.03em] tabular-nums md:text-[2.5rem]"
        >
          {time}
        </p>
      </div>

      <div className="relative">
        <ol>
          {days.map(({ name, label, weeks, counts }) => (
            <li
              key={name}
              className="grid h-11 grid-cols-[2.125rem_minmax(0,1fr)_3.625rem] items-end gap-2.5 text-sm/4 md:h-14.5 md:grid-cols-[3.25rem_minmax(0,1fr)_5.25rem] md:gap-5"
            >
              <span>
                <span aria-hidden="true">{label}</span>
                <span className="sr-only">{name}</span>
              </span>
              <span aria-hidden="true" className="flex h-8.5 items-end md:h-11.5">
                {counts.map((count, mark) => (
                  <span key={mark} className="flex h-full min-w-0 flex-1 items-end justify-center">
                    <span
                      className={cn(
                        'min-h-0.5 w-3/5 max-w-1.25 rounded-[1px]',
                        mark === at
                          ? 'bg-foreground'
                          : count === 0
                            ? 'bg-input'
                            : count / weeks > 0.5
                              ? 'bg-primary'
                              : 'bg-border-interactive',
                      )}
                      style={{ height: `${(count / most) * 100}%` }}
                    />
                  </span>
                ))}
              </span>
              <span
                className={cn(
                  'text-end tabular-nums',
                  (weeks === 0 || counts[at]! / weeks <= 0.5) && 'text-muted-foreground',
                )}
              >
                <span className="sr-only">In focus at {time} </span>
                {counts[at]} of {weeks}
              </span>
            </li>
          ))}
        </ol>
        <Scrub
          label="Time of day"
          says={says}
          min={0}
          max={marks - 1}
          value={at}
          onChange={setPicked}
          className="absolute inset-y-0 start-11 end-17 md:start-18 md:end-26"
        >
          <span
            aria-hidden="true"
            className="bg-muted-foreground absolute top-1 -bottom-1.5 w-px"
            style={{ insetInlineStart: `${((at + 0.5) / marks) * 100}%` }}
          />
        </Scrub>
      </div>
      <div
        aria-hidden="true"
        className="text-muted-foreground relative ms-11 me-17 mt-1 h-4.5 text-[13px]/4.5 tabular-nums md:ms-18 md:me-26"
      >
        {labels.map((hour) => (
          <span
            key={hour}
            className="absolute"
            style={{ insetInlineStart: `${((hour - from) / (to - from)) * 100}%` }}
          >
            {formatHour(hour)}
          </span>
        ))}
      </div>
    </div>
  );
}

const CELL = 'border-border border-b py-3.5 md:py-4 font-normal';
const MARKS = 20;

function Starts({ starts }: { starts: Start[] }) {
  return (
    <table className="w-full border-separate border-spacing-0 text-start text-[15px] tabular-nums md:text-base">
      <thead className="text-muted-foreground text-start align-bottom">
        <tr>
          <th scope="col" className={cn(CELL, 'w-[36%] pe-3 text-start md:w-[30%]')}>
            Started
          </th>
          <th scope="col" className={cn(CELL, 'pe-3 text-start')}>
            Without a pause
          </th>
          <th scope="col" className={cn(CELL, 'w-[24%] text-end md:w-[20%]')}>
            Typical length
          </th>
        </tr>
      </thead>
      <tbody className="[&>tr:last-child>*]:border-b-0">
        {starts.map(({ id, sessions, quiet, typical }) => (
          <tr key={id}>
            <th scope="row" className={cn(CELL, 'pe-3 text-start')}>
              {PARTS[id].row}
            </th>
            <td className={cn(CELL, 'pe-3')}>
              <span className="flex items-center gap-5">
                <span aria-hidden="true" className="flex gap-1 max-lg:hidden">
                  {Array.from({ length: MARKS }, (_, mark) => (
                    <span
                      key={mark}
                      className={cn(
                        'h-3.5 w-0.75 rounded-[1px]',
                        sessions > 0 && mark < Math.round((quiet / sessions) * MARKS)
                          ? 'bg-primary'
                          : 'bg-input',
                      )}
                    />
                  ))}
                </span>
                {sessions === 0 ? (
                  <span className="text-muted-foreground">None yet</span>
                ) : (
                  `${quiet} of ${sessions}`
                )}
              </span>
            </td>
            <td className={cn(CELL, 'text-end')}>
              {typical === null ? '' : formatMinutes(typical)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function BestHours(props: { log: LogEntry[]; until: number; weekStart: WeekStart }) {
  const { log } = props;
  const starts = React.useMemo(() => startsOf(log), [log]);
  const { title, text } = headline(quietest(starts));
  return (
    <section aria-labelledby="hours" className="flex flex-col gap-10 md:gap-14">
      <div className="flex flex-col gap-3.5 md:gap-4.5">
        <h2
          id="hours"
          className="max-w-[16em] text-[clamp(2.25rem,5.4vw,4.75rem)] leading-[0.98] font-semibold tracking-[-0.045em] text-balance"
        >
          {title}
        </h2>
        <p className="text-muted-strong max-w-170 text-[17px] text-pretty md:text-[19px]">{text}</p>
      </div>
      <Ruler {...props} />
      <div className="grid items-start gap-x-16 gap-y-4 pt-4 md:grid-cols-[18.75rem_minmax(0,1fr)] md:pt-6">
        <div className="flex flex-col gap-1.5">
          <h3 className="text-[17px] font-medium">By when you start</h3>
          <p className="text-muted-foreground text-pretty">
            A pause is any time the timer stopped before the end.
          </p>
        </div>
        <Starts starts={starts} />
      </div>
    </section>
  );
}
