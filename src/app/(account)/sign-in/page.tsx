import type { Metadata } from 'next';
import { AccountForm } from '@/features/account/account-form';

export const metadata: Metadata = { title: 'Sign in' };

export default function Page() {
  return <AccountForm mode="sign-in" />;
}
