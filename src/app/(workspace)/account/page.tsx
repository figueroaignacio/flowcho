import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AccountScreen } from '@/features/account/account-screen';
import { getAccount } from '@/features/account/session';

export const metadata: Metadata = { title: 'Account' };

// AppShell draws this page in the browser only, so Next cannot check it on the server.
export const instant = false;

async function Account() {
  return <AccountScreen account={await getAccount()} />;
}

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[calc(100svh-1.25rem)]" />}>
      <Account />
    </Suspense>
  );
}
