import { Suspense } from 'react';
import { AccountLink } from '@/features/account/account-link';
import { getAccount } from '@/features/account/session';
import { AppShell } from '@/features/workspace/app-shell';

async function SignedIn() {
  const account = await getAccount();
  // Out of reach is not signed out: leave things as they are.
  if (account.status === 'unknown') return null;
  return <AccountLink account={account.status === 'signed-in' ? account.id : null} />;
}

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppShell>{children}</AppShell>
      <Suspense fallback={null}>
        <SignedIn />
      </Suspense>
    </>
  );
}
