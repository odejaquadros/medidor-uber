// Guarda o app no aparelho para abrir sem internet. Mude a VERSAO a cada publicação.
var VERSAO = 'medidor-2026-12-26-1';
var ARQUIVOS = ['./', 'index.html', 'manifest.webmanifest', 'js/conta.js', 'js/categorias-dados.js', 'js/categorias.js', 'js/fipe.js', 'js/app.js',
  'fontes/barlow-latin-400-normal.woff2', 'fontes/barlow-latin-600-normal.woff2', 'fontes/barlow-latin-700-normal.woff2', 'fontes/barlow-semi-condensed-latin-700-normal.woff2',
  'icones/icone-192.png', 'icones/icone-512.png', 'icones/icone-mascara-512.png', 'icones/icone-apple-180.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSAO).then(function (c) { return c.addAll(ARQUIVOS.map(function (a) { return new Request(a, { cache: 'reload' }); })); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (l) {
    return Promise.all(l.filter(function (k) { return k.indexOf('medidor-') === 0 && k !== VERSAO; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('message', function (e) { if (e.data === 'atualizar') self.skipWaiting(); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; // A FIPE vai direto à internet.
  e.respondWith(caches.open(VERSAO).then(function (c) {
    return c.match(e.request, { ignoreSearch: true, ignoreVary: true }).then(function (r) {
      return r || (e.request.mode === 'navigate' ? c.match('index.html') : null) || fetch(e.request);
    }).then(function (r) { return r || fetch(e.request); });
  }));
});
