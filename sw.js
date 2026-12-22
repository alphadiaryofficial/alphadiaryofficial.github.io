// Offline support: the app opens without a connection, using the last copy it saw.
// Same-site files load fresh when online (network first) and from the cache when offline.
// Price history for past years never changes, so it is served from the cache first.
const CACHE = 'tj-v23';
const SHELL = ['./', 'index.html', 'config.js', 'nse-symbols.js', 'vendor/supabase.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-32.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // sign-in, sync, NAVs: straight to the network
  const m = url.pathname.match(/\/history\/(\d{4})\//);
  const pastYear = m && +m[1] < new Date().getFullYear();
  e.respondWith(pastYear ? cacheFirst(req) : networkFirst(req));
});
async function networkFirst(req) {
  const c = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.ok) c.put(stripSearch(req), res.clone());
    return res;
  } catch (err) {
    const hit = await c.match(stripSearch(req)) || (req.mode === 'navigate' && await c.match('./'));
    if (hit) return hit;
    throw err;
  }
}
async function cacheFirst(req) {
  const c = await caches.open(CACHE), hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) c.put(req, res.clone());
  return res;
}
// "./?src=twa" and "./" are the same page
function stripSearch(req) {
  const u = new URL(req.url);
  return req.mode === 'navigate' ? new Request(u.origin + u.pathname) : req;
}

// Tapping an alert notification opens the app on the Positions tab
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const go = e.notification.data?.go || 'pos';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    const c = cs.find((x) => x.url.startsWith(self.registration.scope));
    if (c) { c.postMessage({ go }); return c.focus(); }
    return self.clients.openWindow(new URL('./?src=notification#' + go, self.registration.scope).href);
  }));
});
