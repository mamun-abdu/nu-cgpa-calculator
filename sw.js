/* NU CGPA Calculator v4.6.1 — Offline-first Service Worker */
const CACHE = 'nu-cgpa-v4.6.1';
const ASSETS = [
  './',
  './index.html',
  './icon.svg',
  './og.png',
  './manifest.webmanifest',
  './css/style.css',
  './js/theme.js',
  './js/syllabus.js',
  './js/calc.js',
  './js/programs.js',
  './js/i18n.js',
  './js/card.js',
  './js/motion.js',
  './js/app.js',
  './fonts/hanken-grotesk.woff2',
  './fonts/literata.woff2',
  './fonts/solaimanlipi.woff2',
  './fonts/tiro-bangla.woff2',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.indexOf('nu-cgpa-') === 0 && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req).then((res) => {
      if (res && res.status === 200 && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
