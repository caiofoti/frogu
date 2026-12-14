// Rede primeiro (pega atualizações); sem servidor, usa o cache.
const CACHE = 'frogu-v40';

self.addEventListener('install', e => {
  e.waitUntil(fetch('arquivos.json').then(r => r.json())
    .then(lista => caches.open(CACHE).then(c => c.addAll(lista)))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/dados/') || url.pathname === '/pacotes.json') return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copia))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
