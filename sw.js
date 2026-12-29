
/* CACHE CONFIGURATION */

const CACHE_PREFIX = 'staging-maple-protein-';
const CACHE = CACHE_PREFIX + 'c5163579e953b7bbb1dc61363c16edbd8daa778a';

/* AUTOMATIC PRECACHE INVENTORY */

const FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./data/foods.json",
  "./css/themes.css",
  "./css/base.css",
  "./css/layout.css",
  "./css/components.css",
  "./js/modules/nutrition/calculator.js",
  "./js/core/storage.js",
  "./js/modules/nutrition/nutrition.js",
  "./js/modules/nutrition/presets.js",
  "./js/modules/nutrition/history.js",
  "./js/core/dom.js",
  "./js/core/settings.js",
  "./js/modules/nutrition/dashboard.js",
  "./js/modules/nutrition/food-library.js",
  "./js/core/records.js",
  "./js/core/backups.js",
  "./js/modules/nutrition/logging.js",
  "./js/app.js"
];

if (!Array.isArray(FILES) || FILES.length === 0) {
  throw new Error("Offline cache inventory is missing.");
}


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
