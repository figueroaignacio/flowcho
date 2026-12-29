'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { Button } from '@/components/button';
import { ChevronLeftIcon } from '@/components/icons/chevron-left';
import { ToggleGroup } from '@/components/toggle-group';
import { cn } from '@/lib/cn';
import { ButtonLink } from '../workspace/button-link';
import { formatHour, formatMinutes, MODES, sum } from '../workspace/data';
import { startOfDay } from '../workspace/history';
import type { LogEntry } from '../workspace/session';
import { useNow, useWorkspace } from '../workspace/workspace';
import { BestHours } from './best-hours';
import { FRAME } from './frame';
import { keep } from './keeper';
import { MonthBars } from './month-bars';
import type { Account } from './session';
import { SignOut } from './sign-out';
import { formatDay, plural } from './words';
import { YearField } from './year-field';
import {
  calendarOf,
  calendarSoFar,
  inYear,
  longestBreak,
  mainMode,
  monthsOf,
  usualStart,
  yearsOf,
} from './year';

function Title({ children, big = false }: { children: React.ReactNode; big?: boolean }) {
  return (
    <h1
      className={cn(
        'font-semibold tracking-[-0.045em] text-balance tabular-nums',
        big
          ? 'text-[clamp(2.75rem,7.6vw,6.875rem)] leading-[0.98]'
          : 'text-[clamp(2.5rem,5vw,4.5rem)] leading-[1.02]',
      )}
    >
      {children}
    </h1>
  );
}

const Lead = ({ children }: { children: React.ReactNode }) => (
  <p className="text-muted-strong max-w-160 text-[17px] text-pretty md:text-[19px]">{children}</p>
);

function Who({ name, note, children }: { name: string; note: string; children?: React.ReactNode }) {
  return (
    <header className={cn(FRAME, 'flex flex-col gap-3 pt-3 md:pt-8')}>
      <Link
        href="/settings"
        className="text-muted-strong focus-visible:ring-ring -ms-1.5 flex min-h-11 items-center gap-1 self-start rounded-sm pe-2 text-[15px] outline-none focus-visible:ring-2 md:hidden"
      >
        <ChevronLeftIcon size={18} />
        Settings
      </Link>
      <div className="flex min-h-11 items-center justify-between gap-4">
        <p className="flex min-w-0 flex-col gap-0.5 text-[15px]">
          <span className="font-medium wrap-anywhere">{name}</span>
          <span className="text-muted-foreground text-sm">{note}</span>
        </p>
        {children}
      </div>
    </header>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd className="text-lg font-medium tabular-nums">{children}</dd>
    </div>
  );
}

/** Under this, a total in hours says too little. */
const TEN_HOURS = 600;

function Report({ log, now }: { log: LogEntry[]; now: number }) {
  const { weekStart } = useWorkspace().settings;
  const today = startOfDay(now);
  const thisYear = new Date(now).getFullYear();
  const years = React.useMemo(() => yearsOf(log, today), [log, today]);
  const [picked, setPicked] = React.useState<number | null>(null);
  // The first days of January open on the year that just ended.
  const latest = years.findLast((year) => inYear(log, year).length > 0) ?? thisYear;
  const year = picked !== null && years.includes(picked) ? picked : latest;
  const until = year === thisYear ? now : new Date(year + 1, 0, 1).getTime() - 1;

  const own = React.useMemo(() => inYear(log, year), [log, year]);
  const calendar = React.useMemo(
    () => calendarOf(log, today, weekStart, year),
    [log, today, weekStart, year],
  );
  const months = React.useMemo(
    () => monthsOf(own, year === thisYear ? new Date(today).getMonth() : 11),
    [own, year, thisYear, today],
  );

  const total = sum(own.map(({ seconds }) => seconds / 60));
  const focusDays = new Set(own.map(({ id }) => startOfDay(id))).size;
  const start = usualStart(own);
  const main = mainMode(own);
  const workdays = Math.round(total / 60 / 8);
  const first = own[0];

  return (
    <>
      <div className={cn(FRAME, 'flex flex-col gap-6 pt-8 md:gap-7 md:pt-12')}>
        {years.length > 1 && (
          <ToggleGroup
            type="single"
            required
            aria-label="Year"
            className="flex-wrap"
            value={String(year)}
            onValueChange={(value) => setPicked(Number(value))}
          >
            {years.map((option) => (
              <ToggleGroup.Item
                key={option}
                value={String(option)}
                className="px-3 tabular-nums max-md:h-10"
              >
                {option}
              </ToggleGroup.Item>
            ))}
          </ToggleGroup>
        )}
        <div className="flex flex-col gap-3 md:gap-4">
          <Title big>
            {!first
              ? `Nothing in ${year} yet`
              : total < TEN_HOURS
                ? `${formatMinutes(total)} in ${year}`
                : `${Math.floor(total / 60)} hours in ${year}`}
          </Title>
          <Lead>
            {!first
              ? 'Finish a session and its day stands up here.'
              : workdays >= 2
                ? `That is ${workdays} working days of 8 hours, in ${plural(own.length, 'session')}.`
                : `In ${plural(own.length, 'session')} since ${formatDay(first.id)}. The rest fills in as you go.`}
          </Lead>
        </div>
        {!first && (
          <ButtonLink href="/focus" size="lg" className="max-md:h-12 md:self-start">
            Go to the timer
          </ButtonLink>
        )}
        {first && (
          <dl className="flex flex-wrap gap-x-8 gap-y-3.5 md:gap-x-10">
            <Fact label="Days with a session">
              {focusDays} of {countDays(first.id, until)}
            </Fact>
            {start !== null && <Fact label="Usual first session">{formatHour(start)}</Fact>}
            <Fact label="Most of it in">
              {MODES.find(({ id }) => id === main.id)!.name}, {Math.round(main.share * 100)}%
            </Fact>
          </dl>
        )}
      </div>

      <YearField
        key={`${year}${weekStart}`}
        calendar={calendar}
        rest={first ? calendar.fullest : calendar.last}
        still={!first}
      />

      {first && (
        <div className={cn(FRAME, 'flex flex-col gap-20 pt-14 pb-14 md:gap-30 md:pt-18 md:pb-20')}>
          <MonthBars months={months} pause={longestBreak(own)} />
          <BestHours key={year} log={own} until={until} weekStart={weekStart} />
        </div>
      )}
    </>
  );
}

const countDays = (from: number, to: number) =>
  Math.round((startOfDay(to) - startOfDay(from)) / 86_400_000) + 1;

function Waiting() {
  return (
    <div role="status" className={cn(FRAME, 'flex flex-col gap-3 pt-8 md:gap-4 md:pt-12')}>
      <span className="sr-only">Getting your sessions</span>
      <div className="bg-surface-muted h-11 w-4/5 max-w-150 rounded-md md:h-27" />
      <div className="bg-surface-muted h-6 w-3/5 max-w-100 rounded-md" />
    </div>
  );
}

function WithAccount({ account }: { account: Exclude<Account, { status: 'signed-out' }> }) {
  const { log, keeping } = useWorkspace();
  const router = useRouter();
  const [trying, start] = React.useTransition();
  const now = useNow();
  const known = account.status === 'signed-in';
  const failed = !known || keeping === 'failed';
  const again = (
    <Button
      variant={log.length > 0 ? 'outline' : 'default'}
      className="shrink-0 max-md:h-11"
      loading={trying}
      onClick={() =>
        start(async () => {
          // Without knowing who it is, the page has to ask first.
          if (known) await keep();
          else router.refresh();
        })
      }
    >
      Try again
    </Button>
  );

  return (
    <>
      <Who
        name={known ? account.email : 'Your account'}
        note={log[0] ? `First session on ${formatDate(log[0].id, now)}` : 'No sessions yet'}
      >
        <SignOut />
      </Who>
      {failed && log.length > 0 && (
        <div className={cn(FRAME, 'pt-5')}>
          <div
            role="status"
            className="bg-surface-muted flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-md px-4 py-3"
          >
            <p className="text-[15px] text-pretty">
              Couldn&apos;t reach your account. This is what this browser has.
            </p>
            {again}
          </div>
        </div>
      )}
      {log.length > 0 || (!failed && keeping === 'kept') ? (
        <Report log={log} now={now} />
      ) : failed ? (
        <div className={cn(FRAME, 'flex flex-col items-start gap-4 pt-8 pb-12 md:pt-12')}>
          <Title>Couldn&apos;t load your year</Title>
          <Lead>
            The timer and the sound still work. New sessions are saved in this browser until your
            account is back.
          </Lead>
          {again}
        </div>
      ) : (
        <Waiting />
      )}
    </>
  );
}

const formatDate = (time: number, now: number) =>
  new Date(time).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    ...(new Date(time).getFullYear() !== new Date(now).getFullYear() && { year: 'numeric' }),
  });

function WithoutAccount() {
  const { log, settings } = useWorkspace();
  const today = startOfDay(useNow());
  const calendar = React.useMemo(
    () => calendarSoFar(log, today, settings.weekStart),
    [log, today, settings.weekStart],
  );
  const recent = calendar.weeks.findLastIndex(({ sessions }) => sessions > 0);
  const come =
    log.length === 0
      ? ''
      : log.length === 1
        ? ' If you create it, the session in this browser comes with you.'
        : ` If you create it, the ${log.length} sessions in this browser come with you.`;
  return (
    <>
      <Who name="No account" note="Your sessions are in this browser" />
      <div className={cn(FRAME, 'flex flex-col gap-3.5 pt-8 md:gap-4.5 md:pt-12')}>
        <Title>Add an account to see your whole year</Title>
        <Lead>Everything else works without one.{come}</Lead>
        <div className="flex flex-wrap gap-4 pt-1.5 max-sm:flex-col">
          <ButtonLink href="/sign-up" size="lg" className="max-md:h-12">
            Create an account
          </ButtonLink>
          <ButtonLink href="/sign-in" size="lg" variant="secondary" className="max-md:h-12">
            Sign in
          </ButtonLink>
        </div>
      </div>
      <YearField
        calendar={calendar}
        rest={recent < 0 ? calendar.last : recent}
        still={recent < 0}
      />
      <p className={cn(FRAME, 'text-muted-foreground pt-6 pb-12 text-pretty')}>
        {recent >= 0
          ? 'These are your last 12 weeks. An account shows every one.'
          : 'Each day with a session stands up here.'}
      </p>
    </>
  );
}

export function AccountScreen({ account }: { account: Account }) {
  return (
    <div className="flex flex-1 flex-col overflow-x-clip">
      {account.status === 'signed-out' ? <WithoutAccount /> : <WithAccount account={account} />}
    </div>
  );
}
