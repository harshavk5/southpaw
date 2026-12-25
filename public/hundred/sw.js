// Always tries for the newest version first, and falls back to the saved copy when offline.
const CACHE = 'hundred-1', FILES = ['./', 'style.css', 'core.js', 'life.js', 'ops.js', 'media.js', 'play.js', 'app.js', 'anek.woff2', 'icon.svg', 'manifest.webmanifest'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('hundred-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); } return r; }).catch(() => caches.open(CACHE).then(c => c.match(e.request, {ignoreSearch: true}))));
});
