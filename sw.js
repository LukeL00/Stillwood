// Stillwood service worker: offline support. build.sh stamps VERSION from the built page.
const VERSION = 'stillwood-80c103763e';
const FONTS = 'stillwood-fonts';
const CORE = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('stillwood-') && k !== VERSION && k !== FONTS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // App page: network first so updates arrive, cache as fallback for offline use.
  if (req.mode === 'navigate') {
    // Skip the browser cache so updates arrive straight away; on a slow connection fall back after 3 seconds.
    const net = fetch(req.url, {cache: 'no-cache'}).then(r => { if (r.ok && !r.redirected) { const c = r.clone(); caches.open(VERSION).then(x => x.put('./index.html', c)); } return r; });
    const slow = new Promise(res => setTimeout(res, 3000)).then(() => caches.match('./index.html')).then(hit => hit || net);
    e.respondWith(Promise.race([net, slow]).catch(() => caches.match('./index.html')));
    return;
  }
  // Same-origin assets and Google Fonts: cache first, refresh in background.
  if (url.origin === location.origin || url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(caches.match(req).then(hit => {
      const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(url.origin === location.origin ? VERSION : FONTS).then(x => x.put(req, c)); } return r; }).catch(() => hit);
      return hit || net;
    }));
  }
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type: 'window'}).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow('./')));
});
