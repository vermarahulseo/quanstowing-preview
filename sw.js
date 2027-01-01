// Keeps the phone number and key pages available when the signal drops.
// Network first: people always get the newest page when they're online.
var CACHE = 'quans-7560c090';
var BASE = new URL('./', self.location).pathname;
var CORE = ['', 'offline/', 'contact/', 'guides/highway-breakdown/', 'guides/slid-into-ditch/', 'guides/car-stuck-in-snow/', 'guides/car-wont-start-in-cold/', 'assets/css/style.css?v=7560c090', 'assets/css/home.css?v=7560c090', 'assets/css/locate.css?v=7560c090', 'assets/js/site.js?v=7560c090', 'assets/js/locate.js?v=7560c090', 'assets/fonts/archivo-wide-700.woff2', 'assets/fonts/archivo-400-700.woff2', 'assets/img/logo-304.webp'].map(function (p) { return BASE + p; });

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  // Only this site's own caches: other sites can share the same origin (e.g. GitHub Pages).
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('quans-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin) return;
  e.respondWith(fetch(r).then(function (res) {
    if (res.ok) { var copy = res.clone(); e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(r, copy); })); }
    return res;
  }).catch(function () {
    return caches.open(CACHE).then(function (c) {
      return c.match(r, { ignoreSearch: r.mode === 'navigate' }).then(function (hit) {
        return hit || (r.mode === 'navigate' ? c.match(BASE + 'offline/') : Response.error());
      });
    });
  }));
});
