'use client';

import Link from 'next/link';
import * as React from 'react';
import { CheckIcon } from '@/components/icons/check';
import { cn } from '@/lib/cn';
import { Picture } from '../landing/picture';
import type { ForkInput } from '../landing/three/fork';
import { ButtonLink } from '../workspace/button-link';
import { Mark } from '../workspace/mark';

const FRAME = 'mx-auto w-full max-w-[82.5rem] px-5 md:px-15';
const CELL = 'border-border border-b py-3 pe-6 text-start font-normal';

const Included = () => (
  <span className="flex items-center gap-2.5">
    <CheckIcon size={18} />
    Included
  </span>
);

const ROWS: { label: string; free: React.ReactNode; account: React.ReactNode }[] = [
  { label: 'Timer, modes and sound', free: <Included />, account: <Included /> },
  { label: 'This week and the last 12 weeks', free: <Included />, account: <Included /> },
  {
    label: 'Your whole year and your best hours',
    free: <span className="text-muted-foreground">Not included</span>,
    account: <Included />,
  },
  {
    label: 'Where your sessions are kept',
    free: 'This browser',
    account: 'Your account, on every device',
  },
  { label: 'Where mixes and settings are kept', free: 'This browser', account: 'This browser' },
];

export function StartScreen() {
  const [side, setSide] = React.useState<ForkInput['side']>('free');
  const input = React.useMemo(() => ({ side }), [side]);
  const door = (to: ForkInput['side'], className?: string) => (
    <ButtonLink
      href={to === 'free' ? '/focus' : '/sign-up'}
      variant={to === 'free' ? 'default' : 'secondary'}
      size="lg"
      className={cn('max-md:h-12 max-md:w-full', className)}
      onPointerEnter={() => setSide(to)}
      onFocus={() => setSide(to)}
    >
      {to === 'free' ? 'Use without an account' : 'Create an account'}
    </ButtonLink>
  );

  return (
    <div className="flex min-h-svh flex-col overflow-x-clip">
      <header className={cn(FRAME, 'flex items-center justify-between gap-4 py-5 md:py-6')}>
        <Link
          href="/"
          className="focus-visible:ring-ring flex items-center gap-2.5 rounded-sm text-[17px] font-semibold outline-none focus-visible:ring-2 max-md:min-h-11"
        >
          <Mark />
          Flowcho
        </Link>
        <ButtonLink href="/sign-in" variant="ghost" className="max-md:h-11">
          Sign in
        </ButtonLink>
      </header>

      <main className="flex flex-1 flex-col">
        <div className={cn(FRAME, 'flex flex-1 flex-col justify-end gap-3 pt-4 md:gap-5')}>
          <h1 className="text-[clamp(2.75rem,7.4vw,6.625rem)] leading-[0.96] font-semibold tracking-[-0.045em] text-balance">
            An account is optional
          </h1>
          <p className="text-muted-strong text-[17px] text-pretty md:text-[19px]">
            The timer, the sound and your last 12 weeks work either way.
          </p>
        </div>
        <Picture name="fork" input={input} className="h-42 md:h-[28svh] md:max-h-80 md:min-h-55" />

        <div className={cn(FRAME, 'pb-8 max-md:hidden')}>
          <table className="w-full table-fixed border-separate border-spacing-0">
            <thead>
              <tr className="text-[17px]">
                <th scope="col" className={cn(CELL, 'text-muted-foreground w-[36%]')}>
                  What you get
                </th>
                <th scope="col" className={cn(CELL, 'font-medium')}>
                  Without an account
                </th>
                <th scope="col" className={cn(CELL, 'font-medium')}>
                  With an account
                </th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map(({ label, free, account }) => (
                <tr key={label}>
                  <th scope="row" className={cn(CELL, 'text-muted-strong')}>
                    {label}
                  </th>
                  <td className={CELL}>{free}</td>
                  <td className={CELL}>{account}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td />
                <td className="pe-6 pt-6 pb-1">{door('free')}</td>
                <td className="pe-6 pt-6 pb-1">{door('account')}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className={cn(FRAME, 'flex flex-col gap-8 pt-6 pb-10 md:hidden')}>
          <section className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1">
              <h2 className="text-[17px] font-medium">Without an account</h2>
              <p className="text-muted-foreground text-pretty">
                Sessions, mixes and settings stay in this browser.
              </p>
            </div>
            {door('free')}
          </section>
          <section className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1">
              <h2 className="text-[17px] font-medium">With an account</h2>
              <p className="text-muted-foreground text-pretty">
                The same, plus your whole year and your best hours. Your sessions follow you to
                every device.
              </p>
            </div>
            {door('account')}
          </section>
        </div>
      </main>
    </div>
  );
}
