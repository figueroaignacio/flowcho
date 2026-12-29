'use client';

import * as React from 'react';
import { Button } from '@/components/button';
import { cn } from '@/lib/cn';
import { ButtonLink } from '../workspace/button-link';
import { formatClock } from '../workspace/data';
import { Mark } from '../workspace/mark';
import { NoiseField } from './noise-field';
import { Picture } from './picture';

const TOTAL = 25 * 60;

export function Hero({ account }: { account: React.ReactNode }) {
  const [quiet, setQuiet] = React.useState(false);
  const [left, setLeft] = React.useState(TOTAL);
  const [drawn, setDrawn] = React.useState(false);
  const stopRef = React.useRef<HTMLButtonElement>(null);
  const startRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    document.documentElement.classList.toggle('overflow-hidden', quiet);
    if (!quiet) return;
    const end = Date.now() + TOTAL * 1000;
    const id = setInterval(() => setLeft(Math.max(0, (end - Date.now()) / 1000)), 250);
    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && setQuiet(false);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearInterval(id);
      window.removeEventListener('keydown', onKeyDown);
      document.documentElement.classList.remove('overflow-hidden');
    };
  }, [quiet]);

  const elapsed = Math.floor(TOTAL - left);
  const fieldInput = React.useMemo(
    () => ({ quiet, progress: quiet ? elapsed / TOTAL : 0 }),
    [quiet, elapsed],
  );

  const chrome = cn('transition-[opacity,visibility] duration-500', quiet && 'invisible opacity-0');

  return (
    <section className="relative flex min-h-svh flex-col">
      <header
        className={cn(
          'mx-auto flex w-full max-w-[82.5rem] items-center justify-between px-5 py-5 md:px-15 md:py-6',
          chrome,
        )}
      >
        <span className="flex items-center gap-2.5 text-[17px] font-semibold">
          <Mark />
          Momentum
        </span>
        <div className="flex items-center gap-2 md:gap-4">
          {account}
          <ButtonLink href="/focus" variant="secondary" className="max-md:h-11">
            <span>
              Open<span className="max-[24.5rem]:sr-only"> Momentum</span>
            </span>
          </ButtonLink>
        </div>
      </header>

      <div
        className={cn(
          'mx-auto flex w-full max-w-[82.5rem] flex-1 flex-col justify-center gap-7 px-5 pt-10 pb-4 md:px-15',
          chrome,
        )}
      >
        <h1 className="text-[clamp(3.1rem,9.4vw,8.5rem)] leading-[0.94] font-semibold tracking-[-0.045em]">
          Find your flow.
          <br />
          Stay in it.
        </h1>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-6">
          <p className="text-muted-strong max-w-[27rem] text-lg leading-normal text-pretty md:text-[19px]">
            A quiet timer and a sound mixer for deep work. Press start and this page gets out of
            your way.
          </p>
          <Button
            ref={startRef}
            className="h-12 px-7 text-[17px] max-sm:w-full"
            onClick={() => {
              setLeft(TOTAL);
              setQuiet(true);
              requestAnimationFrame(() => stopRef.current?.focus({ preventScroll: true }));
            }}
          >
            Start 25 minutes
          </Button>
        </div>
      </div>

      <div
        className={cn(
          'absolute inset-x-0 top-0 bottom-60 flex flex-col items-center justify-center gap-8 transition-[opacity,visibility] duration-900 md:bottom-[38svh]',
          quiet ? 'delay-200' : 'invisible opacity-0',
        )}
      >
        <span
          role="timer"
          className="text-[clamp(7rem,25vw,22rem)] leading-[0.86] tracking-[-0.035em] tabular-nums"
        >
          {formatClock(left)}
        </span>
        <Button
          ref={stopRef}
          variant="ghost"
          className="text-muted-foreground hover:text-foreground h-11 text-base"
          onClick={() => {
            setQuiet(false);
            requestAnimationFrame(() => startRef.current?.focus({ preventScroll: true }));
          }}
        >
          Bring the page back
        </Button>
      </div>

      <div className="relative h-64 md:h-[42svh] md:min-h-72">
        <NoiseField
          quiet={quiet}
          progress={1 - left / TOTAL}
          className={cn('absolute inset-x-0 bottom-0', drawn && 'opacity-0')}
        />
        <Picture
          name="field"
          input={fieldInput}
          onReady={() => setDrawn(true)}
          className="absolute inset-0"
        />
      </div>
    </section>
  );
}
