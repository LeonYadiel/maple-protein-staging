
/* CACHE CONFIGURATION */

const CACHE_PREFIX = 'staging-maple-protein-';
const CACHE = CACHE_PREFIX + '9e8a3c3cad03d46977c9db7b011de3d13265fef2';

const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './data/foods.json'
];


/* INSTALL SERVICE WORKER */

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});


/* ACTIVATE SERVICE WORKER */

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(k =>
              k.startsWith(CACHE_PREFIX) &&
              k !== CACHE
            )
            .map(k => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});


/* NETWORK AND OFFLINE HANDLING */

self.addEventListener('fetch', e => {

  if (
    e.request.method !== 'GET' ||
    !e.request.url.startsWith(self.registration.scope)
  ) {
    return;
  }

  e.respondWith(
    fetch(e.request)
      .catch(async () => {

        const cache = await caches.open(CACHE);

        const cached = await cache.match(e.request);

        if (cached) {
          return cached;
        }

        if (e.request.mode === 'navigate') {
          const fallback = await cache.match('./index.html');

          return fallback || Response.error();
        }

        return Response.error();

      })
  );

});
