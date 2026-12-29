import * as React from 'react';

export type Permission = NotificationPermission | 'unsupported';

const listeners = new Set<() => void>();

const read = (): Permission =>
  'Notification' in window && 'serviceWorker' in navigator
    ? Notification.permission
    : 'unsupported';

function subscribe(listener: () => void) {
  listeners.add(listener);
  // People also change this from the browser's own menu, then come back.
  window.addEventListener('focus', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('focus', listener);
  };
}

export const useNotificationPermission = () =>
  React.useSyncExternalStore(subscribe, read, () => 'default' as const);

export async function askToNotify(): Promise<Permission> {
  if (read() === 'default') await Notification.requestPermission();
  if (read() === 'granted') await navigator.serviceWorker.register('/sw.js');
  for (const listener of listeners) listener();
  return read();
}

export async function notify(title: string, body: string) {
  if (read() !== 'granted') return;
  if (document.visibilityState === 'visible' && document.hasFocus()) return;
  // Phones only show notifications that come from a service worker.
  await navigator.serviceWorker.register('/sw.js');
  const registration = await navigator.serviceWorker.ready;
  await registration.showNotification(title, { body, tag: 'momentum', silent: true });
}
