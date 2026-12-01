// Minimal service worker whose only real job is to exist and control the page:
// Chrome's WebAPK minting (a real "Install app" that lands a standalone icon on
// the home screen, not just a browser-shortcut bookmark) requires an active
// service worker with a fetch handler as part of its installability criteria.
// Without one, "Install" can still appear to succeed but silently falls back to
// a plain home-screen shortcut that just opens the site in the browser.
//
// Caching strategy is deliberately network-first for the app shell (this file's
// own HTML/manifest/icon), never touching cross-origin requests at all. The
// cache is only a fallback for when the shell can't be reached at all (offline),
// and is always refreshed from the network first when online, so there's no
// manual "bump the cache version" step required to avoid serving a stale shell.

const CACHE_NAME = 'lumity-gallery-shell-v3';
const SHELL_ASSETS = ['./lumity-gallery.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)));
});

self.addEventListener('activate', (event) => {
  // Drop shells cached under older names, then take control of open pages.
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('lumity-gallery-shell-') && k !== CACHE_NAME).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // never intercept cross-origin requests
  if (url.pathname.includes('/models/')) return;   // AI model files: the page stores them itself (IndexedDB)

  event.respondWith(
    fetch(req)
      .then((res) => {
        // Clone synchronously, before the page starts reading the body —
        // cloning later inside the async cache callback can throw "body used".
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      // ignoreSearch so a URL with ?query still hits the cached shell offline.
      .catch(() => caches.match(req, { ignoreSearch: true }))
  );
});
