// Service Worker — SiagaGempa Jateng (SKPL-SC-08)
// Mendukung Mode Luring (Offline_Cached) untuk panduan mitigasi, kontak darurat, & aset utama

const CACHE_NAME = 'siagagempa-jateng-v1';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/icon.svg',
  './css/styles.css',
  './js/data/bmkgFallbackData.js',
  './js/data/titikKumpulData.js',
  './js/data/mitigasiData.js',
  './js/data/edukasiData.js',
  './js/entities/models.js',
  './js/storage/localDb.js',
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

  // Network-first untuk data BMKG agar selalu terbaru, fallback ke cache saat offline
  if (req.url.includes('bmkg') || req.url.includes('api/')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Cache-first untuk aset aplikasi & panduan mitigasi offline
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return res;
        })
        .catch(() => caches.match('./index.html'));
    })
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
