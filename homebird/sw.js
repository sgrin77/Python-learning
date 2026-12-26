// Offline support: use the network when there is one, the saved copy when not.
const CACHE = 'homebird-2';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'figtree.woff2', 'grandstander.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('homebird-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const { request } = e, { origin } = new URL(request.url);
  if (request.method !== 'GET') return;
  if (origin !== self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(request, { ignoreSearch: true });
    try {
      const fresh = await fetch(request);
      if (fresh.ok) e.waitUntil(cache.put(request, fresh.clone()));
      return fresh;
    } catch (err) {
      if (saved) return saved;
      if (request.mode === 'navigate') return cache.match('./');
      throw err;
    }
  })());
});
