'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as React from 'react';
import { browser } from 'react-dom';
import { Sidebar } from '@/components/sidebar';
import { Toast } from '@/components/toast';
import { cn } from '@/lib/cn';
import { Mark } from './mark';
import { ACCOUNT, NAVIGATION } from './navigation';
import { startRuntime } from './runtime';
import { useWorkspace } from './workspace';

function Frame({ quiet = false, children }: { quiet?: boolean; children?: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <Sidebar.Provider open={false}>
      <Sidebar
        collapsible="icon"
        label="Main navigation"
        inert={quiet || undefined}
        className={cn(
          'transition-opacity duration-700 max-md:hidden',
          quiet && 'pointer-events-none opacity-0',
        )}
      >
        <Sidebar.Header className="items-center px-0 py-4">
          <Link
            href="/"
            aria-label="Momentum home"
            className="focus-visible:ring-ring grid size-8 place-items-center rounded-sm outline-none focus-visible:ring-2"
          >
            <Mark />
          </Link>
        </Sidebar.Header>
        <Sidebar.Content>
          <Sidebar.Group>
            <Sidebar.Menu className="gap-1.5">
              {NAVIGATION.map(({ href, label, icon: Icon }) => (
                <Sidebar.Item key={href} asChild active={pathname === href} icon={<Icon />}>
                  <Link href={href}>{label}</Link>
                </Sidebar.Item>
              ))}
            </Sidebar.Menu>
          </Sidebar.Group>
        </Sidebar.Content>
        <Sidebar.Footer className="pb-4">
          <Sidebar.Menu>
            <Sidebar.Item asChild active={pathname === ACCOUNT.href} icon={<ACCOUNT.icon />}>
              <Link href={ACCOUNT.href}>{ACCOUNT.label}</Link>
            </Sidebar.Item>
          </Sidebar.Menu>
        </Sidebar.Footer>
      </Sidebar>

      <Sidebar.Inset
        className={cn(!quiet && 'max-md:pb-[calc(4.25rem+env(safe-area-inset-bottom))]')}
      >
        {children}
      </Sidebar.Inset>

      <nav
        aria-label="Main"
        inert={quiet || undefined}
        className={cn(
          'bg-surface-muted fixed inset-x-0 bottom-0 z-40 flex px-1 pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-md transition-[translate,opacity] duration-500 md:hidden',
          quiet && 'translate-y-full opacity-0',
        )}
      >
        {NAVIGATION.map(({ href, label, short, icon: Icon }) => {
          const inside = href === '/settings' && pathname === ACCOUNT.href;
          const active = pathname === href || inside;
          return (
            <Link
              key={href}
              href={href}
              aria-label={label}
              aria-current={inside ? 'true' : active ? 'page' : undefined}
              className={cn(
                'text-muted-foreground focus-visible:ring-ring flex min-h-13 flex-1 flex-col items-center justify-center gap-1 rounded-md text-xs outline-none focus-visible:ring-2 focus-visible:ring-inset',
                active && 'text-foreground font-semibold',
              )}
            >
              <Icon size={20} aria-hidden="true" />
              {short}
            </Link>
          );
        })}
      </nav>
    </Sidebar.Provider>
  );
}

function Workspace({ children }: { children: React.ReactNode }) {
  React.use(browser('Sessions, presets and settings are kept in this browser.'));
  const pathname = usePathname();
  const { sessionMode, session, status } = useWorkspace();
  React.useEffect(startRuntime, []);

  const quiet =
    status === 'running' &&
    session?.kind === 'focus' &&
    sessionMode!.hideInterface &&
    pathname === '/focus';
  return <Frame quiet={quiet}>{children}</Frame>;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <Toast.Provider>
      <React.Suspense fallback={<Frame />}>
        <Workspace>{children}</Workspace>
      </React.Suspense>
    </Toast.Provider>
  );
}
