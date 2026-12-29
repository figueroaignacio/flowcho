import { Suspense } from 'react';
import { SignInLink } from '@/features/account/sign-in-link';
import { Landing } from '@/features/landing/landing';

export default function Page() {
  return (
    <Landing
      account={
        <Suspense fallback={null}>
          <SignInLink />
        </Suspense>
      }
    />
  );
}
