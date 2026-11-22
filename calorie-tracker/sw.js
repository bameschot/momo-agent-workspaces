// Minimal service worker: it makes the app installable (Chrome requires an
// active worker with a fetch handler) and lets the app shell load offline.
// Network-first for same-origin GETs, so updates show up without bumping a
// cache version; the cache is only a fallback when offline. All user data
// lives in localStorage and never passes through here.

const CACHE_NAME = 'calorie-tracker-shell-v1';
const SHELL_ASSETS = ['./calorie-tracker.html', './manifest.json'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }))
  );
});
