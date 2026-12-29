'use client';

import * as React from 'react';
import { ButtonLink } from '../workspace/button-link';
import { LOG_KEY, STATE_KEY } from '../workspace/storage';

function usedBefore() {
  try {
    return [LOG_KEY, STATE_KEY].some((key) => localStorage.getItem(key) !== null);
  } catch {
    return true;
  }
}
const never = () => () => {};

/** Opens the timer. The first time in a browser it says that an account is optional. */
export function OpenLink({
  variant,
  className = '',
  children,
}: {
  variant?: 'secondary';
  className?: string;
  children: React.ReactNode;
}) {
  const known = React.useSyncExternalStore(never, usedBefore, () => false);
  return (
    <ButtonLink href={known ? '/focus' : '/start'} variant={variant} className={className}>
      {children}
    </ButtonLink>
  );
}
