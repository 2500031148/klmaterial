// Service Worker for PWA — KL Material
// Core shell precached on install; static assets use Stale-While-Revalidate; HTML uses Network-First
const CACHE_NAME = 'klmaterial-v29';

const urlsToCache = [
  '/',
  '/index.html',
  '/materials.html',
  '/subject.html',
  '/offline.html',
  '/shared.css',
  '/kl-liquid-glass.css',
  '/glass-components.css',
  '/icons.js',
  '/study-store.js',
  '/command-palette.js',
  '/ui.js',
  '/github-materials.js',
  '/nav-dropdown.js',
  '/theme-toggle.js',
  '/icon.svg',
  '/manifest.json',
];

// Hosts that should never be cached (live API calls & analytics)
const BYPASS_HOSTS = [
  'api.github.com',
  'media.githubusercontent.com',
  'raw.githubusercontent.com',
  'data.jsdelivr.com',
  'supabase.co',
  'supabase.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'cdn.jsdelivr.net',
];

// Install Service Worker
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(urlsToCache).catch((err) => {
        console.warn('[SW] Some core files failed to cache during install:', err);
      });
    })
  );
  self.skipWaiting();
});

// Activate — clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

function isStaticAsset(request, url) {
  return ['style', 'script', 'image', 'font', 'manifest'].includes(request.destination)
    || /\.(?:css|js|svg|png|jpg|jpeg|webp|woff2?|json)$/i.test(url.pathname);
}

// Fetch — Stale-While-Revalidate for static assets, Network-First for HTML navigations
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || BYPASS_HOSTS.some((host) => url.hostname.includes(host))) {
    return;
  }

  if (isStaticAsset(event.request, url)) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) => {
        return cache.match(event.request).then((cached) => {
          const networkFetch = fetch(event.request).then((response) => {
            if (response && response.status === 200 && response.type !== 'opaque') {
              cache.put(event.request, response.clone());
            }
            return response;
          }).catch(() => cached);

          return cached || networkFetch;
        });
      })
    );
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type !== 'opaque') {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return response;
      })
      .catch(() => {
        return caches.match(event.request).then((response) => {
          if (response) return response;
          if (event.request.mode === 'navigate') {
            return caches.match('/offline.html');
          }
        });
      })
  );
});

// Push notifications
self.addEventListener('push', (event) => {
  const options = {
    body: event.data ? event.data.text() : 'New update available!',
    icon: '/icon.svg',
    badge: '/icon.svg',
    vibrate: [200, 100, 200],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: 1,
    },
    actions: [
      { action: 'explore', title: 'View Materials' },
      { action: 'close', title: 'Close' },
    ],
  };
  event.waitUntil(
    self.registration.showNotification('KL Material', options)
  );
});

// Notification click handler
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (event.action === 'explore') {
    event.waitUntil(clients.openWindow('/materials.html'));
  }
});
