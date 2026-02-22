// Custom service worker for push notifications
// This file is imported by the vite-plugin-pwa generated SW

self.addEventListener('push', (event) => {
  let data = { title: 'Done', body: 'You have a new notification' };

  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body || data.message || '',
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    data: {
      url: data.url || '/',
      related_id: data.related_id,
      notification_type: data.notification_type,
    },
    vibrate: [200, 100, 200],
    tag: data.tag || 'done-notification',
    renotify: true,
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'Done', options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const url = event.notification.data?.url || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Focus existing window if available
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.navigate(url);
          return client.focus();
        }
      }
      // Otherwise open new window
      return clients.openWindow(url);
    })
  );
});
