var CACHE_NAME = 'challan-alert-v16';
var URLS_TO_CACHE = [
  '/challan-alert/',
  '/challan-alert/index.html',
  '/challan-alert/js/app.js',
  '/challan-alert/js/data.js'
];

self.addEventListener('install', function(e) {
  e.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(URLS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function(e) {
  e.waitUntil(
    caches.keys().then(function(names) {
      return Promise.all(
        names.filter(function(n) { return n !== CACHE_NAME; })
          .map(function(n) { return caches.delete(n); })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function(e) {
  if (e.request.url.indexOf('nominatim') > -1 || e.request.url.indexOf('photon') > -1 ||
      e.request.url.indexOf('tile') > -1) {
    return;
  }
  e.respondWith(
    fetch(e.request).catch(function() {
      return caches.match(e.request);
    })
  );
});
