// Crash v2.1.10
// Crash service worker: makes the app installable and lets local play and the
// scoreboard work offline. Pages and code are fetched network-first, so players
// always get the latest version when online; the cache is only a fallback.
const CACHE = 'crash-v2.1.10';
const CORE = [
  '/',
  '/manifest.json',
  '/assets/css/crash.css',
  '/assets/css/refresh.css',
  '/assets/css/casino.css',
  '/assets/js/socket-shim.js',
  '/assets/js/crash.js',
  '/assets/js/casino.js',
  '/assets/js/app.js',
  '/assets/img/CPU1.jpg',
  '/assets/img/CPU2.jpg',
  '/assets/img/CPU3.jpg',
  '/assets/img/CPU4.jpg',
  '/assets/img/icon-192.png?v=2',
  '/assets/img/CrashScoreKeeper.jpg'
];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Fonts rarely change: serve from cache first
  if (FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
        return res;
      }))
    );
    return;
  }

  // Never cache the live multiplayer endpoints
  if (url.origin !== location.origin || url.pathname === '/ws' || url.pathname === '/ping') return;

  event.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok && !res.redirected) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true })
        .then(hit => hit || (req.mode === 'navigate' ? caches.match('/') : Response.error())))
  );
});
