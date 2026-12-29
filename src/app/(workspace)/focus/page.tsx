import type { Metadata } from 'next';
import { FocusScreen } from '@/features/focus/focus-screen';

export const metadata: Metadata = { title: 'Focus' };

export default function Page() {
  return <FocusScreen />;
}
