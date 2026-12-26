// 인터넷이 없어도 앱이 열리게 함. 일당 기록은 여기가 아니라 IndexedDB에 저장됨
const CACHE = 'ildang-app-v1';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('ildang-app-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  // 새 버전을 먼저 받고, 3초 안에 안 되거나 오프라인이면 저장해 둔 앱을 엶
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), key = e.request.mode === 'navigate' ? './index.html' : e.request;
    const net = fetch(e.request).then(r => { if (r.ok) cache.put(key, r.clone()); return r; });
    net.catch(() => {});
    const saved = await cache.match(key);
    if (!saved) return net;
    const slow = new Promise(ok => setTimeout(ok, 3000, saved));
    return Promise.race([net.then(r => r.ok ? r : saved, () => saved), slow]);
  })());
});
