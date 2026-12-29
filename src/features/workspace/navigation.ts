import {
  ChartNoAxesColumn,
  Layers,
  type LucideIcon,
  Settings2,
  SlidersVertical,
  Timer,
} from 'lucide-react';

export const NAVIGATION: { href: string; label: string; short: string; icon: LucideIcon }[] = [
  { href: '/focus', label: 'Focus', short: 'Focus', icon: Timer },
  { href: '/sound', label: 'Sound', short: 'Sound', icon: SlidersVertical },
  { href: '/modes', label: 'Modes', short: 'Modes', icon: Layers },
  { href: '/statistics', label: 'Statistics', short: 'Stats', icon: ChartNoAxesColumn },
  { href: '/settings', label: 'Settings', short: 'Settings', icon: Settings2 },
];
