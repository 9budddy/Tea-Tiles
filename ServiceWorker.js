const cacheName = "Desire-Tea Tiles-1.033";
const contentToCache = [
    "Build/Builds.loader.js",
    "Build/Builds.framework.js.unityweb",
    "Build/Builds.data.unityweb",
    "Build/Builds.wasm.unityweb",
    "TemplateData/style.css"

];

self.addEventListener('install', function (e) {
    console.log('[Service Worker] Install');
    
    e.waitUntil((async function () {
      const cache = await caches.open(cacheName);
      console.log('[Service Worker] Caching all: app shell and content');
      await cache.addAll(contentToCache);
    })());
});

// Old versions' copies get deleted once a new version takes over
self.addEventListener('activate', function (e) {
    e.waitUntil((async function () {
      const names = await caches.keys();
      await Promise.all(names.filter(n => n !== cacheName).map(n => caches.delete(n)));
    })());
});

self.addEventListener('fetch', function (e) {
    const url = new URL(e.request.url);
    // Only keep copies of our own game files. Login and Cloud Save always go to the internet.
    if (e.request.method !== 'GET' || url.origin !== self.location.origin) {
        return;   // not handled here: the browser does a normal download
    }
    e.respondWith((async function () {
      const cache = await caches.open(cacheName);   // this version's copies only
      let response = await cache.match(e.request);
      if (response) { return response; }
      response = await fetch(e.request);
      if (response.ok) { cache.put(e.request, response.clone()); }
      return response;
    })());
});
