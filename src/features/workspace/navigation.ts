import type * as React from 'react';
import { BarChartIcon } from '@/components/icons/bar-chart';
import { ClockIcon } from '@/components/icons/clock';
import { LayersIcon } from '@/components/icons/layers';
import { MusicIcon } from '@/components/icons/music';
import { SettingsIcon } from '@/components/icons/settings';
import { UserCircleIcon } from '@/components/icons/user-circle';

type Place = { href: string; label: string; short: string; icon: React.ComponentType<{ size?: number }> };

export const NAVIGATION: Place[] = [
  { href: '/focus', label: 'Focus', short: 'Focus', icon: ClockIcon },
  { href: '/sound', label: 'Sound', short: 'Sound', icon: MusicIcon },
  { href: '/modes', label: 'Modes', short: 'Modes', icon: LayersIcon },
  { href: '/statistics', label: 'Statistics', short: 'Stats', icon: BarChartIcon },
  { href: '/settings', label: 'Settings', short: 'Settings', icon: SettingsIcon },
];

/** At the foot of the sidebar. On a phone it opens from Settings and Statistics. */
export const ACCOUNT: Place = {
  href: '/account',
  label: 'Account',
  short: 'Account',
  icon: UserCircleIcon,
};
