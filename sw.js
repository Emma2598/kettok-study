// 인터넷이 끊겨도 열리도록 파일을 보관한다. 연결되어 있으면 늘 새 파일을 먼저 받는다.
const CACHE = 'study-clock-26';
const FILES = ['./', 'style.css', 'app.js', 'core.js', 'pet.js', 'sun.js', 'breeds.js', 'pixel.js', 'bell.js', 'scene.js', 'weather.js', 'world.js', 'planet.js', 'i18n.js', 'opening.js', 'lang/en.js', 'lang/fr.js', 'lang/ru.js', 'lang/zh.js', 'lang/ja.js', 'lang/de.js', 'icons/ball.png', 'cloud.js', 'config.js', 'vendor/firebase.js', 'vendor/qrcode.js', 'vendor/jsqr.js', 'vendor/galmuri11-bold.woff2', 'manifest.webmanifest', 'icons/icon-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('study-clock-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok && !u.search) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window' }).then(w => w[0] ? w[0].focus() : clients.openWindow('./#me')));
});
