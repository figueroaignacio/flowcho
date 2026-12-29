// Shows notifications on phones and brings Momentum back when one is pressed.
// It stores nothing and does not touch requests.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const open = windows.find((client) => 'focus' in client);
      if (open) await open.focus();
      else await self.clients.openWindow('/focus');
    })(),
  );
});
