// Service Worker — SiagaGempa Jateng v2 (SKPL-SC-08)
// Strategi network-first agar pembaruan UI langsung tampil, dengan fallback cache penuh saat offline.

const CACHE_NAME = 'siagagempa-jateng-v2';
const STATIC_ASSETS = [
  './',
  './index.html',
  './mockup.html',
  './manifest.json',
  './assets/icon.svg',
  './css/styles.css',
  './js/ui/icons.js',
  './js/data/bmkgFallbackData.js',
  './js/data/titikKumpulData.js',
  './js/data/mitigasiData.js',
  './js/data/edukasiData.js',
  './js/storage/localDb.js',
  './js/entities/models.js',
  './js/controllers/GempaController.js',
  './js/controllers/AlertController.js',
  './js/controllers/EvakuasiController.js',
  './js/controllers/MitigasiController.js',
  './js/controllers/EdukasiController.js',
  './js/controllers/ProfilController.js',
  './js/controllers/SafetyController.js',
  './js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  // Network-first: selalu ambil versi terbaru saat online, fallback ke cache lokal saat offline
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      if (clients.length > 0) {
        clients[0].focus();
        clients[0].postMessage({ type: 'OPEN_EMERGENCY_ALERT' });
      } else {
        self.clients.openWindow('./index.html');
      }
    })
  );
});
