import type { Metadata } from 'next';
import { StartScreen } from '@/features/account/start-screen';

export const metadata: Metadata = { title: 'With or without an account' };

export default function Page() {
  return <StartScreen />;
}
