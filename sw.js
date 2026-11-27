// RestoServe app shell. Live data (calls, orders, sales) always comes from the network;
// only the dashboard page and icons are cached so the app opens even on a weak signal.
const CACHE = 'restoserve-v1';
const SHELL = ['/dashboard.html', '/manifest.json', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return; // API calls go straight to the server
  if (req.mode === 'navigate') {
    // Network first so owners always get the newest dashboard; fall back to the cached copy offline.
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put('/dashboard.html', copy)).catch(() => {});
      return res;
    }).catch(() => caches.match('/dashboard.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
