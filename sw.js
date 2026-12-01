const CACHE = 'cc-remote-v6';
const ASSETS = ['./manifest.json', './icon.svg', './marked.min.js', './dompurify.min.js'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // HTML 与导航请求：带时间戳请求，绕过 GitHub Pages CDN 的 10 分钟缓存
  if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html')) {
    const bust = url.href + (url.search ? '&' : '?') + '_=' + Date.now();
    event.respondWith(
      fetch(bust, { cache: 'no-store' }).catch(() => caches.match('./index.html'))
    );
    return;
  }

  // 其他静态资源：network-first，离线回退缓存
  event.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req))
  );
});
