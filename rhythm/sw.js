// Minimal service worker: it makes the app installable (Chrome requires an
// active worker with a fetch handler) and lets the app shell load offline.
// Network-first for same-origin GETs, so updates show up without bumping a
// cache version; the cache is only a fallback when offline. All user data
// lives in localStorage and never passes through here.

const CACHE_NAME = 'rhythm-shell-v64';
const SHELL_ASSETS = ['./rhythm.html', './rhythm.css', './js/core.js', './js/today.js', './js/fooddb.js', './js/foods.js', './js/sheets.js', './js/craft-link.js', './js/story.js', './js/scene.js', './js/cycle.js', './js/visuals.js', './js/charts.js', './js/share.js', './js/events.js',
  './craft.html', './couple.html', './manifest.json', './icon-v2-192.png', './icon-v2-512.png', './icon-v2-maskable-512.png',
  './shortcut-checkin.png', './shortcut-idea.png', './shortcut-quick.png'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)));
});

self.addEventListener('activate', (event) => {
  // Drop caches from older shell versions, then take control of open pages.
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('rhythm-shell-') && k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === 'navigate' ? caches.match('./rhythm.html') : undefined)))
  );
});
