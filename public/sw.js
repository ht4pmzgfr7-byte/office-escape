// WICHTIG: Bei jedem neuen Deployment CACHE_VERSION erhöhen (z.B. 'v2' -> 'v3'),
// damit bereits installierte PWAs auf dem iPhone das Update erhalten.
const CACHE_VERSION = 'office-escape-v5';
const CACHE_NAME = CACHE_VERSION;

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))
    )
  );
  self.clients.claim();
});

// Network-first: Online bekommst du immer die neueste Version,
// offline greift der Cache.
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then(networkResponse => {
        if (networkResponse && networkResponse.ok) {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return networkResponse;
      })
      .catch(() => caches.match(event.request))
  );
});
