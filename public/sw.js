// Only shows alerts and opens the right page. It caches nothing.
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data.json(); } catch { /* an empty push still shows a notice */ }
  event.waitUntil(self.registration.showNotification(data.title || 'Toynique Admin', {
    body: data.body || '',
    icon: '/favicon/android-chrome-192x192.png',
    data: { url: data.url || '/dashboard/carts' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data.url, self.location.origin);
  if (url.origin !== self.location.origin) return;
  event.waitUntil(self.clients.openWindow(url.href));
});
