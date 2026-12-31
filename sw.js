// Keeps a complete copy of one version of the site. A new version waits until the person taps Update, so files never mix.
const NAME = 'chartcraft-0c82ad06b370', FILES = ["./","manifest.webmanifest","style.css","engine.js","history.js","sealed.js","weekly.js","ict.js","scenarios.js","chart.js","content.js","words.js","points.js","drills.js","desk.js","patterns.js","coach.js","review.js","backup.js","pwa.js","app.js","icon-180.png","icon-192.png","icon-512.png"];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('chartcraft-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'update') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(NAME).then(async c => await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }) || fetch(e.request)));
});
