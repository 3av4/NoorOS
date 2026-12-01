const CACHE_VERSION = 'fedfcb4d01ddac83';
const ASSETS = ["./assets/index-CHBokgS-.js","./assets/main-BnU3gEcT.css","./assets/main-DqEEmFK4.js","./icon-192.png","./icon-512.png","./icon-maskable.png","./icon.svg","./index.html","./manifest.json","./recover.html"];
const CACHE_PREFIX = 'nova-' + encodeURIComponent(self.registration.scope) + '-';
const CACHE = CACHE_PREFIX + CACHE_VERSION;
const precachedUrls = new Set(ASSETS.map(asset => new URL(asset, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') void self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // The shell and build assets must stay matched to this worker's version.
  // Revalidating index.html independently can mix it with a different build.
  const scopePath = new URL(self.registration.scope).pathname;
  const isShell = request.mode === 'navigate' &&
    (url.pathname === scopePath || url.pathname === new URL('./index.html', self.registration.scope).pathname);
  if (isShell || precachedUrls.has(url.href)) {
    event.respondWith(caches.open(CACHE).then(async cache => {
      const cached = await cache.match(isShell ? './index.html' : request, { ignoreVary: true });
      return cached ?? fetch(request);
    }));
    return;
  }

  // Other same-origin GETs use stale-while-revalidate.
  const cachePromise = caches.open(CACHE);
  const update = cachePromise.then(async cache => {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  });
  event.waitUntil(update.then(() => undefined, () => undefined));
  event.respondWith(cachePromise.then(async cache => {
    const cached = await cache.match(request);
    if (cached) return cached;
    try { return await update; } catch { return Response.error(); }
  }));
});
