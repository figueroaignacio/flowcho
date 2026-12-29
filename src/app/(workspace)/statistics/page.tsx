import type { Metadata } from 'next';
import { StatisticsScreen } from '@/features/statistics/statistics-screen';

export const metadata: Metadata = { title: 'Statistics' };

export default function Page() {
  return <StatisticsScreen />;
}
