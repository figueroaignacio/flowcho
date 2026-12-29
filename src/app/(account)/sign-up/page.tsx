import type { Metadata } from 'next';
import { AccountForm } from '@/features/account/account-form';

export const metadata: Metadata = { title: 'Create your account' };

export default function Page() {
  return <AccountForm mode="sign-up" />;
}
