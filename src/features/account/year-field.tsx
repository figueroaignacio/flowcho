'use client';

import * as React from 'react';
import { Button } from '@/components/button';
import { ChevronLeftIcon } from '@/components/icons/chevron-left';
import { ChevronRightIcon } from '@/components/icons/chevron-right';
import { cn } from '@/lib/cn';
import { Picture } from '../landing/picture';
import { formatMinutes } from '../workspace/data';
import { usePhone } from '../workspace/use-phone';
import { FRAME } from './frame';
import { Scrub } from './scrub';
import { formatWeek, plural } from './words';
import type { Calendar } from './year';

/** A year on a phone is too fine to touch, so it shows 18 weeks at a time. */
const PHONE_WEEKS = 18;

/** Where the weeks go across the canvas, so they stand over the names of the months. */
function useEdges(
  outer: React.RefObject<HTMLElement | null>,
  inner: React.RefObject<HTMLElement | null>,
) {
  const [edges, setEdges] = React.useState({ from: 0.05, to: 0.95 });
  React.useLayoutEffect(() => {
    const measure = () => {
      const all = outer.current!.getBoundingClientRect();
      const own = inner.current!.getBoundingClientRect();
      if (all.width === 0) return;
      setEdges({
        from: (own.left - all.left) / all.width,
        to: (own.right - all.left) / all.width,
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(outer.current!);
    return () => observer.disconnect();
  }, [outer, inner]);
  return edges;
}

export function YearField({
  calendar,
  rest,
  still = false,
}: {
  calendar: Calendar;
  /** The week it opens on. */
  rest: number;
  /** Only the drawing, with nothing to read. */
  still?: boolean;
}) {
  const { days, weeks, months, first, last, fullest } = calendar;
  const phone = usePhone();
  const outerRef = React.useRef<HTMLDivElement>(null);
  const innerRef = React.useRef<HTMLDivElement>(null);
  const edges = useEdges(outerRef, innerRef);
  const [drawn, setDrawn] = React.useState(false);
  const [chosen, setChosen] = React.useState(rest);
  const [over, setOver] = React.useState<number | null>(null);
  const [scrolled, setScrolled] = React.useState<number | null>(null);

  const count = phone ? Math.min(PHONE_WEEKS, weeks.length) : weeks.length;
  const around = (week: number) =>
    Math.max(0, Math.min(weeks.length - count, week - Math.floor(count / 2)));
  const start = phone ? (scrolled ?? around(chosen)) : 0;
  const within = (week: number) => Math.max(first, Math.min(last, week));

  const choose = (week: number) => {
    setChosen(within(week));
    setOver(null);
  };
  const step = (by: number) => {
    const next = within(chosen + by);
    choose(next);
    setScrolled(next <= start || next >= start + count - 1 ? around(next) : start);
  };

  const shown = over ?? chosen;
  const input = React.useMemo(
    () => ({
      days,
      first: start,
      count,
      ...edges,
      week: shown,
      onWeek: (week: number | null) =>
        setOver(still || week === null || week < first || week > last ? null : week),
    }),
    [days, start, count, edges, shown, still, first, last],
  );

  const week = weeks[shown]!;
  const most = Math.max(1, ...weeks.map(({ minutes }) => minutes));
  const time = formatMinutes(week.minutes);
  const compares = weeks.filter(({ sessions }) => sessions > 0).length > 3;

  return (
    <div>
      <div ref={outerRef} className="relative h-62 md:h-[clamp(11rem,23.8vw,20.6rem)]">
        <Picture
          name="year"
          input={input}
          onReady={() => setDrawn(true)}
          className="absolute inset-0"
        />
        <div className={cn(FRAME, 'absolute inset-0')}>
          <div ref={innerRef} className="relative h-full">
            {/* What you see until the drawing is ready, or if it never is. */}
            <div
              aria-hidden="true"
              className={cn(
                'absolute inset-x-0 bottom-6 flex h-3/5 items-end gap-0.5 transition-opacity duration-700 md:gap-1',
                drawn && 'opacity-0',
              )}
            >
              {weeks.slice(start, start + count).map(({ from, minutes }, index) => (
                <span
                  key={from}
                  className={cn(
                    'min-h-0.5 flex-1 rounded-t-[2px]',
                    start + index === shown ? 'bg-primary' : 'bg-border-interactive',
                  )}
                  style={{ height: `${(minutes / most) * 100}%` }}
                />
              ))}
            </div>
            {!still && (
              <Scrub
                label="Week of the year"
                says={`${formatWeek(week)}, ${week.minutes > 0 ? time : 'no sessions'}`}
                min={start}
                max={start + count - 1}
                value={chosen}
                onChange={choose}
                className="absolute inset-0"
              />
            )}
          </div>
        </div>
      </div>

      <div className={FRAME}>
        <div aria-hidden="true" className="text-muted-foreground relative mt-2 h-5 text-[13px]/5">
          {months.map(({ name, at }) => {
            const place = (at - start) / count;
            if (place < 0 || place > 0.95) return null;
            return (
              <span key={at} className="absolute" style={{ insetInlineStart: `${place * 100}%` }}>
                {name}
              </span>
            );
          })}
        </div>

        {!still && (
          <div className="flex items-center justify-between gap-5 pt-5 md:pt-6">
            <p className="flex min-h-21 min-w-0 flex-col gap-x-6 gap-y-0.5 tabular-nums md:min-h-11 md:flex-row md:flex-wrap md:items-baseline">
              <span className="font-medium md:text-[17px]">{formatWeek(week)}</span>
              <span className="text-[1.75rem] leading-[1.1] font-semibold tracking-[-0.02em]">
                {time}
              </span>
              <span className="text-muted-foreground text-[15px] md:text-base">
                {week.sessions === 0
                  ? 'No sessions'
                  : `${plural(week.sessions, 'session')} on ${plural(week.days, 'day')}`}
                {shown === fullest && compares && ', your fullest week'}
              </span>
            </p>
            <div className="flex shrink-0 gap-2.5">
              <Button
                variant="secondary"
                size="icon"
                aria-label="Earlier week"
                className="max-md:size-11"
                disabled={chosen <= first}
                onClick={() => step(-1)}
              >
                <ChevronLeftIcon />
              </Button>
              <Button
                variant="secondary"
                size="icon"
                aria-label="Later week"
                className="max-md:size-11"
                disabled={chosen >= last}
                onClick={() => step(1)}
              >
                <ChevronRightIcon />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
