const cacheName = "Desire-Tea Tiles-1.042";
const contentToCache = [
    "Build/Builds.loader.js",
    "Build/Builds.framework.js.unityweb",
    "Build/Builds.data.unityweb",
    "Build/Builds.wasm.unityweb",
    "TemplateData/style.css"

];

self.addEventListener('install', function (e) {
    console.log('[Service Worker] Install');
    self.skipWaiting();   // a new version takes over immediately instead of waiting

    e.waitUntil((async function () {
      const cache = await caches.open(cacheName);
      console.log('[Service Worker] Caching all: app shell and content');
      await cache.addAll(contentToCache);
    })());
});

// Old versions' copies get deleted, and the new worker takes control of open pages right away
self.addEventListener('activate', function (e) {
    e.waitUntil((async function () {
      const names = await caches.keys();
      await Promise.all(names.filter(n => n !== cacheName).map(n => caches.delete(n)));
      await self.clients.claim();
    })());
});

self.addEventListener('fetch', function (e) {
    const url = new URL(e.request.url);
    // Login, Cloud Save and anything not from our site: always straight to the internet
    if (e.request.method !== 'GET' || url.origin !== self.location.origin) {
        return;
    }

    // The page and its manifest: internet first, so a new upload is seen on the next launch
    const isPage = e.request.mode === 'navigate' || url.pathname.endsWith('/') ||
                   url.pathname.endsWith('.html') || url.pathname.endsWith('.webmanifest');
    if (isPage) {
        e.respondWith((async function () {
          const cache = await caches.open(cacheName);
          try {
            const fresh = await fetch(e.request, { cache: 'no-store' });
            if (fresh.ok) { cache.put(e.request, fresh.clone()); }   // keep a copy for offline
            return fresh;
          } catch (err) {
            return (await cache.match(e.request)) || Response.error();   // offline: use the saved page
          }
        })());
        return;
    }

    // Game files: saved copy first (safe, because their names change every build)
    e.respondWith((async function () {
      const cache = await caches.open(cacheName);
      let response = await cache.match(e.request);
      if (response) { return response; }
      response = await fetch(e.request);
      if (response.ok) { cache.put(e.request, response.clone()); }
      return response;
    })());
});
