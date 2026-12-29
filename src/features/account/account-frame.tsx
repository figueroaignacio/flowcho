'use client';

import Link from 'next/link';
import * as React from 'react';
import { Picture } from '../landing/picture';
import type { LaneInput } from '../landing/three/lane';
import { ButtonLink } from '../workspace/button-link';
import { Mark } from '../workspace/mark';

const REST: LaneInput = {
  start: 0.12,
  pins: [0.25, 0.78],
  gate: 0.9,
  ready: false,
  down: 0,
  phase: 'filling',
};

interface AccountDesk {
  /** Kept here so it survives going from one form to the other. */
  email: string;
  setEmail: (email: string) => void;
  setLane: React.Dispatch<React.SetStateAction<LaneInput>>;
}

const AccountContext = React.createContext<AccountDesk | null>(null);

export function useAccountDesk() {
  const desk = React.use(AccountContext);
  if (!desk) throw new Error('useAccountDesk must be used within AccountFrame');
  return desk;
}

/** The page around both forms. Each page fills the rows above and below the lane. */
export function AccountFrame({ children }: { children: React.ReactNode }) {
  const [email, setEmail] = React.useState('');
  const [lane, setLane] = React.useState(REST);
  const desk = React.useMemo(() => ({ email, setEmail, setLane }), [email]);

  return (
    <AccountContext value={desk}>
      <div className="flex min-h-svh flex-col overflow-x-clip">
        <header className="mx-auto flex w-full max-w-[82.5rem] items-center justify-between gap-4 px-5 py-5 md:px-15 md:py-6">
          <Link
            href="/"
            className="focus-visible:ring-ring flex items-center gap-2.5 rounded-sm text-[17px] font-semibold outline-none focus-visible:ring-2 max-md:min-h-11 max-md:min-w-11"
          >
            <Mark />
            <span className="max-[22.5rem]:sr-only">Momentum</span>
          </Link>
          <ButtonLink href="/focus" variant="secondary" className="max-md:h-11">
            Use without an account
          </ButtonLink>
        </header>
        <main className="grid flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[auto_auto_1fr] md:grid-rows-[1fr_auto_auto]">
          <div className="row-start-2 h-40 md:h-[36svh] md:max-h-104 md:min-h-60">
            <Picture name="lane" input={lane} />
          </div>
          {children}
        </main>
      </div>
    </AccountContext>
  );
}
