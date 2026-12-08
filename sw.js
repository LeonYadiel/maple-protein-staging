
const CACHE_PREFIX = 'staging-maple-protein-';
const CACHE = CACHE_PREFIX + 'v1.4';

const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k =>
          k.startsWith(CACHE_PREFIX) &&
          k !== CACHE
        ).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (
    e.request.method !== 'GET' ||
    !e.request.url.startsWith(self.registration.scope)
  ) return;

  e.respondWith(
    fetch(e.request).catch(() =>
      caches.open(CACHE)
        .then(c => c.match(e.request))
        .then(r => r || (
          e.request.mode === 'navigate'
            ? caches.open(CACHE)
                .then(c => c.match('./index.html'))
            : Response.error()
        ))
    )
  );
});
