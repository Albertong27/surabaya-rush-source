// Keeps the whole game on the phone. VERSION is filled in by the build from the files' contents, __ART__ with the pictures.
// Pictures the phone already has are only checked, not downloaded a second time.
const VERSION = '__VERSION__', FILES = ['./', 'index.html', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', ...'__ART__'.split(' ').filter(Boolean)], NAME = 'surabaya-rush-' + VERSION;
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: f.startsWith('art/') ? 'no-cache' : 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('surabaya-rush-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.open(NAME).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
