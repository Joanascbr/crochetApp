// Permite abrir a app sem internet. Vai primeiro à rede, para apanhar as tuas alterações.
const NOME = 'cantinho-v3';
const FICHEIROS = ['./', 'index.html', 'estilo.css', 'desenhos.js', 'dados.js', 'recorte.js', 'app.js', 'manifest.webmanifest', 'icone-180.png', 'icone-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(NOME).then(c => c.addAll(FICHEIROS))));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copia = r.clone(); caches.open(NOME).then(c => c.put(e.request, copia)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
