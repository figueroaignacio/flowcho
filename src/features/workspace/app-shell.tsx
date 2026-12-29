'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as React from 'react';
import { browser } from 'react-dom';
import { PanelLeftIcon } from '@/components/icons/panel-left';
import { Kbd } from '@/components/kbd';
import { Sidebar } from '@/components/sidebar';
import { Toast } from '@/components/toast';
import { Tooltip } from '@/components/tooltip';
import { cn } from '@/lib/cn';
import { Mark } from './mark';
import { ACCOUNT, NAVIGATION } from './navigation';
import { startRuntime } from './runtime';
import { useWorkspace } from './workspace';

const SIDEBAR = { '--sidebar-width': '13.5rem' } as React.CSSProperties;

type FrameProps = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  quiet?: boolean;
  className?: string;
  children?: React.ReactNode;
};

function Frame({ open = false, onOpenChange, quiet = false, className, children }: FrameProps) {
  const pathname = usePathname();

  return (
    <Sidebar.Provider
      open={open}
      onOpenChange={onOpenChange}
      openMobile={false}
      shortcut={quiet ? undefined : 'mod+b'}
      style={SIDEBAR}
      className={cn('app-shell', className)}
    >
      <Sidebar
        collapsible="icon"
        label="Main navigation"
        inert={quiet || undefined}
        className={cn('max-md:hidden', quiet && 'pointer-events-none opacity-0')}
      >
        <Sidebar.Header className="relative h-16 px-3 py-4">
          <Link
            href="/"
            aria-label="Flowcho home"
            className="focus-visible:ring-ring flex h-8 w-fit items-center gap-2.5 rounded-sm px-1.5 text-[1.0625rem] font-semibold outline-none focus-visible:ring-2"
          >
            <Mark />
            {open && <span aria-hidden="true">Flowcho</span>}
          </Link>
          <div
            className={cn(
              'bg-background absolute top-4 flex rounded-md',
              open
                ? 'end-2'
                : 'start-3 opacity-0 transition-opacity focus-within:opacity-100 hover:opacity-100',
            )}
          >
            <Tooltip>
              <Tooltip.Trigger asChild>
                <Sidebar.Trigger>
                  <PanelLeftIcon size={16} />
                </Sidebar.Trigger>
              </Tooltip.Trigger>
              <Tooltip.Content side={open ? 'bottom' : 'right'}>
                {open ? 'Close sidebar' : 'Open sidebar'} <Kbd shape="plain">Ctrl B</Kbd>
              </Tooltip.Content>
            </Tooltip>
          </div>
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
        <Sidebar.Rail />
      </Sidebar>

      <Sidebar.Inset
        className={cn(!quiet && 'max-md:pb-[calc(4.25rem+env(safe-area-inset-bottom))]')}
      >
        <div aria-hidden="true" className="app-frame">
          <div />
        </div>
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
  const { sessionMode, session, status, settings, updateSettings } = useWorkspace();
  React.useEffect(startRuntime, []);

  const quiet =
    status === 'running' &&
    session?.kind === 'focus' &&
    sessionMode!.hideInterface &&
    pathname === '/focus';
  return (
    <Frame
      open={settings.sidebarOpen && !quiet}
      onOpenChange={(sidebarOpen) => updateSettings({ sidebarOpen })}
      quiet={quiet}
    >
      {children}
    </Frame>
  );
}

/** Both states, and CSS shows the one that was left: the server cannot know which. */
function FirstPaint() {
  return (
    <>
      <Frame className="in-data-[sidebar=open]:hidden" />
      <Frame open className="not-in-data-[sidebar=open]:hidden" />
    </>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <Toast.Provider>
      <React.Suspense fallback={<FirstPaint />}>
        <Workspace>{children}</Workspace>
      </React.Suspense>
    </Toast.Provider>
  );
}
