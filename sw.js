// Offline copy of the app, plus reminders while it's closed. Change VERSION whenever any file changes.
const VERSION = 'gym-11';
const FILES = ['./', 'index.html', 'styles.css', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/badge.png', ...['app', 'backup', 'bar', 'bests', 'bodymap', 'calc', 'charts', 'code', 'core', 'data', 'doses', 'drafts', 'figures', 'fix', 'gps', 'leon', 'lock', 'log', 'measure', 'month', 'muscles', 'music', 'pace', 'planner', 'plates', 'player', 'pplul', 'schedule', 'share', 'start', 'store', 'summary', 'superset', 'supps', 'track', 'trends', 'update', 'video'].map((f) => `js/${f}.js`)];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('gym-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true })).catch(() => null).then((r) => r || fetch(e.request)));
});

// Android wakes installed apps now and then. If today is a gym day, say so, once.
async function gymDay() {
  const box = await caches.open('reminders'), saved = await box.match('days.json');
  if (!saved) return;
  const d = new Date(), today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const list = (await saved.json()).filter((x) => x.date === today), told = await box.match('told');
  if (!list.length || (told && (await told.text()) === today)) return;
  await self.registration.showNotification('Gym day', { body: list.map((x) => x.text).join(', '), tag: 'gym-day', icon: 'icons/icon-192.png', badge: 'icons/badge.png' });
  await box.put('told', new Response(today));
}
self.addEventListener('periodicsync', (e) => { if (e.tag === 'gym-day') e.waitUntil(gymDay()); });
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => (l[0] ? l[0].focus() : self.clients.openWindow('./'))));
});
