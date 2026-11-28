/* BTS Rilievo – service worker: l'app funziona anche senza rete in cantiere */
const VERSION = 'bts-rilievo-1.11.0';
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./favicon-32.png", "./source-sans-3.woff2", "./ibm-plex-mono-400.woff2", "./ibm-plex-mono-500.woff2", "./ibm-plex-mono-600.woff2", "./jspdf.umd.min.js"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    // pagina: prima la rete (per ricevere gli aggiornamenti); senza campo, la copia salvata
    e.respondWith((async () => {
      const cache = await caches.open(VERSION);
      const net = fetch(req).then(r => { if (r.ok) cache.put('./index.html', r.clone()); return r; });
      const timeout = new Promise(res => setTimeout(res, 3500));
      const first = await Promise.race([net.catch(() => null), timeout]);
      if (first) return first;
      const cached = await cache.match('./index.html');
      return cached || net;
    })());
    return;
  }
  e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(req, cp)); }
    return res;
  })));
});
