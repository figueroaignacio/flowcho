'use client';

import * as React from 'react';
import { Button } from '@/components/button';
import { Empty } from '@/components/empty';
import { ClockIcon } from '@/components/icons/clock';
import { ButtonLink } from '../workspace/button-link';
import {
  type Day,
  dayMinutes,
  formatMinutes,
  LAST_WEEK_SAME_POINT,
  sum,
  WEEK,
  WEEKS,
} from '../workspace/data';
import {
  fullWeeksSince,
  lastWeekSoFar,
  weekDays,
  type WeekTotal,
  weekTotals,
} from '../workspace/history';
import { PageHeader } from '../workspace/page-header';
import { useNow, useWorkspace } from '../workspace/workspace';
import { TwelveWeeks } from './twelve-weeks';
import { WeekRhythm } from './week-rhythm';

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd className="text-lg font-medium tabular-nums">{children}</dd>
    </div>
  );
}

type Report = {
  week: Day[];
  /** 12 of them, this one last. */
  weeks: WeekTotal[];
  /** How many full weeks there are to talk about. */
  full: number;
  /** Minutes by this point last week, or null with nothing to compare. */
  lastWeek: number | null;
};

const EXAMPLE: Report = { week: WEEK, weeks: WEEKS, full: 11, lastWeek: LAST_WEEK_SAME_POINT };

function comparison(minutes: number, before: number | null, day: string) {
  if (before === null) return 'focused this week';
  const difference = Math.round(minutes) - Math.round(before);
  if (difference === 0) return `focused this week, the same as last week by ${day}`;
  const more = difference > 0 ? 'more' : 'less';
  return `focused this week, ${formatMinutes(Math.abs(difference))} ${more} than last week by ${day}`;
}

function history(weeks: WeekTotal[], goal: number) {
  const [first] = weeks;
  if (!first) return 'Your first full week shows up here once it ends.';
  if (weeks.length === 1) {
    const days = `${first.days} ${first.days === 1 ? 'day' : 'days'}`;
    return `Last week you focused on ${days}, ${formatMinutes(first.minutes)} in all.`;
  }
  const steady = weeks.filter((week) => week.days >= goal).length;
  const average = sum(weeks.map((week) => week.minutes)) / weeks.length;
  const about = average < 10 ? average : Math.round(average / 5) * 5;
  const days = goal === 7 ? 'all 7 days' : goal === 1 ? 'at least 1 day' : `${goal} or more days`;
  return `You focused on ${days} in ${steady} of the last ${weeks.length} full weeks, about ${formatMinutes(about)} each.`;
}

export function StatisticsScreen() {
  const { log, settings } = useWorkspace();
  const { weekStart } = settings;
  const now = useNow();
  const [example, setExample] = React.useState(false);
  const mine = React.useMemo<Report>(
    () => ({
      week: weekDays(log, now, weekStart),
      weeks: weekTotals(log, now, weekStart),
      full: fullWeeksSince(log, now, weekStart),
      lastWeek: lastWeekSoFar(log, now, weekStart),
    }),
    [log, now, weekStart],
  );

  if (log.length === 0 && !example) {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-5 py-9 md:px-10 md:py-10">
        <PageHeader title="Statistics" description="How your focus is spread, not a score." />
        <Empty shape="plain" className="my-auto">
          <Empty.Header>
            <Empty.Media variant="icon">
              <ClockIcon />
            </Empty.Media>
            <Empty.Title as="h2">No sessions yet</Empty.Title>
            <Empty.Description>
              Finish your first session and it shows up here, on the hour you did it.
            </Empty.Description>
          </Empty.Header>
          <Empty.Content>
            <ButtonLink href="/focus" className="max-md:h-11">
              Go to the timer
            </ButtonLink>
            <Button variant="ghost" className="max-md:h-11" onClick={() => setExample(true)}>
              See an example
            </Button>
          </Empty.Content>
        </Empty>
      </div>
    );
  }

  const { week, weeks, full, lastWeek } = log.length === 0 ? EXAMPLE : mine;
  const sessions = week.flatMap((day) => day.sessions);
  const minutes = sum(week.map(dayMinutes));
  const past = week.filter((day) => !day.ahead);
  const focusDays = past.filter((day) => day.sessions.length > 0).length;
  const goalDays = past.filter((day) => dayMinutes(day) >= settings.dailyGoal * 60).length;
  const fullWeeks = full === 0 ? [] : weeks.slice(-1 - full, -1);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-5 py-9 md:gap-12 md:px-10 md:py-10">
      {log.length === 0 ? (
        <PageHeader
          title="Example statistics"
          description="These sessions are made up. Yours replace them after the first one."
        >
          <Button variant="secondary" className="max-md:h-11" onClick={() => setExample(false)}>
            Close example
          </Button>
        </PageHeader>
      ) : (
        <PageHeader title="Statistics" description="How your focus is spread, not a score.">
          <ButtonLink href="/account" variant="outline" className="max-md:h-11">
            See your year
          </ButtonLink>
        </PageHeader>
      )}

      <section aria-label="This week" className="flex flex-col gap-7">
        <div className="flex flex-wrap items-end justify-between gap-x-16 gap-y-6">
          <p className="flex flex-col gap-2">
            <span className="text-[3.25rem] leading-none tracking-[-0.04em] tabular-nums md:text-6xl">
              {formatMinutes(minutes)}
            </span>
            <span className="text-muted-strong text-base">
              {comparison(minutes, lastWeek, past.at(-1)!.name)}
            </span>
          </p>
          <dl className="flex flex-wrap gap-x-10 gap-y-4">
            <Fact label="Sessions completed">{sessions.length}</Fact>
            <Fact label="Average session">
              {sessions.length === 0 ? 'None yet' : formatMinutes(minutes / sessions.length)}
            </Fact>
            <Fact label="Focus days">
              {focusDays} of {past.length}
            </Fact>
            <Fact label="Daily goal met">
              {goalDays} of {past.length}
            </Fact>
          </dl>
        </div>
        <WeekRhythm week={week} />
      </section>

      <section
        aria-labelledby="weeks"
        className="grid gap-x-16 gap-y-6 md:grid-cols-[16rem_minmax(0,1fr)]"
      >
        <div className="flex flex-col gap-1.5">
          <h2 id="weeks" className="text-[17px] font-medium">
            Last {weeks.length} weeks
          </h2>
          <p className="text-muted-foreground text-base text-pretty">
            {history(fullWeeks, settings.daysGoal)}
          </p>
          <p className="text-muted-foreground mt-2 text-sm">
            Bars are hours. The marks under each one are the days you focused.
          </p>
        </div>
        <TwelveWeeks weeks={weeks} />
      </section>
    </div>
  );
}
