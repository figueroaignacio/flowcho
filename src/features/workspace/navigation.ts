import {
  ChartNoAxesColumn,
  CircleUser,
  Layers,
  type LucideIcon,
  Settings2,
  SlidersVertical,
  Timer,
} from 'lucide-react';

type Place = { href: string; label: string; short: string; icon: LucideIcon };

export const NAVIGATION: Place[] = [
  { href: '/focus', label: 'Focus', short: 'Focus', icon: Timer },
  { href: '/sound', label: 'Sound', short: 'Sound', icon: SlidersVertical },
  { href: '/modes', label: 'Modes', short: 'Modes', icon: Layers },
  { href: '/statistics', label: 'Statistics', short: 'Stats', icon: ChartNoAxesColumn },
  { href: '/settings', label: 'Settings', short: 'Settings', icon: Settings2 },
];

/** At the foot of the sidebar. On a phone it opens from Settings and Statistics. */
export const ACCOUNT: Place = {
  href: '/account',
  label: 'Account',
  short: 'Account',
  icon: CircleUser,
};
