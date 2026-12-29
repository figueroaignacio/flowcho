import type { Metadata } from 'next';
import { SoundScreen } from '@/features/sound/sound-screen';

export const metadata: Metadata = { title: 'Sound' };

export default function Page() {
  return <SoundScreen />;
}
