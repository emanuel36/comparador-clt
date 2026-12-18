const CACHE_NAME = 'comparador-clt-v1';

const ASSETS = [
  '/comparador-clt/',
  '/comparador-clt/index.html',
  '/comparador-clt/manifest.json',
  '/comparador-clt/icon-192.png',
  '/comparador-clt/icon-512.png',
  '/comparador-clt/assets/theme.js',
  '/comparador-clt/assets/calc.js',
];

// Install: pre-cache all assets
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// Activate: remove old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch: network-first, so updates show up right away; the cache only serves offline
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request).then(response => {
      if (response && response.status === 200) {
        const clone = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
      }
      return response;
    }).catch(() =>
      caches.match(event.request).then(cached =>
        cached || (event.request.mode === 'navigate'
          ? caches.match('/comparador-clt/')
          : undefined))
    )
  );
});
