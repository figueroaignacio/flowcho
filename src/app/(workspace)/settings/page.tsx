import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AccountRow } from '@/features/account/account-row';
import { SettingsScreen } from '@/features/settings/settings-screen';

export const metadata: Metadata = { title: 'Settings' };

// AppShell draws this page in the browser only, so Next cannot check it on the server.
// The account row waits on its own, behind Suspense.
export const instant = false;

export default function Page() {
  return (
    <SettingsScreen
      account={
        <Suspense fallback={<div className="h-19" />}>
          <AccountRow />
        </Suspense>
      }
    />
  );
}
