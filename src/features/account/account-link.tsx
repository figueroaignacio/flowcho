'use client';

import * as React from 'react';
import { follow } from './keeper';

/** Tells the browser whose sessions it is keeping. Draws nothing. */
export function AccountLink({ account }: { account: string | null }) {
  React.useEffect(() => follow(account), [account]);
  return null;
}
