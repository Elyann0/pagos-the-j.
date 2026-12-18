/* SISTEMA THE J. — service worker: la app abre sin conexión.
   Estrategia: responde al instante con lo guardado y, en segundo plano,
   revisa si hay una versión nueva para la próxima vez que se abra. */
var V = 'thej-v9';
var CORE = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(V)
      .then(function (c) { return Promise.all(CORE.map(function (u) { return c.add(u).catch(function () {}); })); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (ks) {
        return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (u.origin !== self.location.origin) return;

  var net = fetch(r, { cache: 'no-cache' })
    .then(function (res) {
      if (res && res.status === 200 && res.type === 'basic') {
        var cp = res.clone();
        return caches.open(V)
          .then(function (c) { return c.put(r, cp); })
          .catch(function () {})
          .then(function () { return res; });
      }
      return res;
    })
    .catch(function () { return null; });

  e.waitUntil(net);
  e.respondWith(
    caches.match(r, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return net.then(function (res) {
        return res || caches.match('./index.html').then(function (m) { return m || Response.error(); });
      });
    })
  );
});
