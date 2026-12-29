import type { Metadata } from 'next';
import { ModesScreen } from '@/features/modes/modes-screen';

export const metadata: Metadata = { title: 'Modes' };

export default function Page() {
  return <ModesScreen />;
}
