/* Lets the app open without internet. Always tries for the newest version first, and falls back to the saved one. */
const SAVED = 'hall-2', CORE = ['./', 'config.js', 'manifest.webmanifest', 'gutka.json', 'jsqr.js', 'img/lit.jpg', 'img/fire.gif', 'img/strip.jpg', 'icons/icon-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SAVED).then(c => Promise.all(CORE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {}))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('hall-') && x !== SAVED).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), mine = u.origin === location.origin, font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (e.request.method !== 'GET' || !(mine || font)) return; // bookings always go straight to Google, never from a saved copy
  e.respondWith((async () => {
    const box = await caches.open(SAVED), old = await box.match(e.request, { ignoreSearch: mine });
    const get = (/\/$|\.(html|js|json|webmanifest)$/.test(u.pathname) && mine ? fetch(u.href, { cache: 'no-cache' }) : fetch(e.request)).then(r => { if (r.ok) box.put(e.request, r.clone()); return r; });
    if (!old) return get;
    get.catch(() => {});
    if (font || /\.(gif|jpg|png)$/.test(u.pathname)) return old; // pictures and letters: saved copy now, newer one next time
    return Promise.race([get.catch(() => old), new Promise(ok => setTimeout(() => ok(old), 2500))]);
  })());
});
