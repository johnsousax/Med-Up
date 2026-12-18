/* MedUp — service worker: cache só de arquivos do próprio site (o banco nunca é cacheado) */
const V = 'medup-v17';
const FILES = ['./', 'index.html', 'css/app.css', 'js/config.js', 'js/nativo.js', 'som/medup-toque.m4a', 'js/base.js', 'js/assistant.js', 'js/patient.js', 'js/doctor.js', 'js/admin.js', 'js/bulas.js', 'js/receita.js', 'js/signup.js', 'js/video.js', 'js/login.js', 'js/main.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'favicon.svg', 'apple-touch-icon.png', 'fonts/pjs-latin-400.woff2', 'fonts/pjs-latin-500.woff2', 'fonts/pjs-latin-600.woff2', 'fonts/pjs-latin-700.woff2', 'fonts/pjs-latin-800.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;   // API nunca vai para o cache
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)).catch(() => {}); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
