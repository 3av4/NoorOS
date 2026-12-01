self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('nova-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(event.request);
    const update = fetch(event.request).then(response => {
      if (response.ok) void cache.put(event.request, response.clone());
      return response;
    });
    if (cached) { event.waitUntil(update.catch(() => undefined)); return cached; }
    try { return await update; }
    catch { return event.request.mode === 'navigate' ? (await cache.match('./index.html')) || Response.error() : Response.error(); }
  }));
});
