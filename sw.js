
/* CACHE CONFIGURATION */

const CACHE_PREFIX = 'staging-maple-protein-';
const CACHE = CACHE_PREFIX + '1e8b873cad6e4c5e7f39695114e236c5cf2846d2';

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

self.addEventListener('install', event => {
  const requests = FILES.map(path =>
    new Request(new URL(path, self.registration.scope), {
      cache: 'reload'
    })
  );

  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(requests))
  );
});


/* ACTIVATE SERVICE WORKER */

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys
        .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE)
        .map(key => caches.delete(key))
    ))
  );
});


/* SERVE THE ACTIVE RELEASE */

async function serve(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);

  if (cached) return cached;

  if (request.mode === 'navigate') {
    const page = await cache.match('./index.html');

    if (page) return page;
  }

  return fetch(request);
}


self.addEventListener('fetch', event => {
  const { request } = event;

  if (
    request.method === 'GET' &&
    request.url.startsWith(self.registration.scope)
  ) {
    event.respondWith(serve(request));
  }
});
