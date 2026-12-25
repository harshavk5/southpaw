// Always tries for the newest version first, and falls back to the saved copy when offline.
const CACHE = 'southpaw-7', FILES = ['./', 'style.css', 'games.js', 'more.js', 'kit.js', 'shell.js', 'street.js', 'arcade.js', 'school.js', 'long.js', 'menu.js', 'app.js', 'baloo2.woff2', 'icon.svg', 'manifest.webmanifest'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); } return r; }).catch(() => caches.open(CACHE).then(c => c.match(e.request, {ignoreSearch: true}))));
});
