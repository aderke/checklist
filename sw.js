/* Офлайн-работа. Сначала берём свежую версию из сети, без сети или при медленной сети показываем сохранённую. */
const PREFIX = 'gapmap-', CACHE = PREFIX + 'v2';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'onest-cyrillic.woff2', 'onest-latin.woff2',
  'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope) || r.url.startsWith(self.registration.scope + 'diagnostyka/')) return;
  const key = r.mode === 'navigate' ? './' : r;
  const net = fetch(r.url, {cache: 'no-cache'}).then(async res => {
    if (res.ok) await (await caches.open(CACHE)).put(key, res.clone());
    return res;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const saved = await (await caches.open(CACHE)).match(key, {ignoreSearch: true});
    if (!saved) return net;
    const slow = new Promise(ok => setTimeout(ok, 2500, saved.clone()));
    return Promise.race([net.then(x => x.ok ? x : saved).catch(() => saved), slow]);
  })());
});
