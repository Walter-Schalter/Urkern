// Fasst nur den Cache an, niemals den Spielstand (IndexedDB).
const CACHE = 'urkern-__VERSION__';
const FILES = '__FILES__';
self.addEventListener('install', (e) => {
  // cache: 'reload' umgeht den HTTP-Cache, damit nie alte und neue Dateien gemischt werden
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', ...FILES].map((f) => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('urkern-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => { if (e.data === 'jetzt') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(e.request, { ignoreSearch: true }) ?? (e.request.mode === 'navigate' ? await c.match('./') : undefined);
    return hit ?? fetch(e.request);
  }));
});
