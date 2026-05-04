/**
 * Service Worker – Genişletilmiş Önbellek
 * gelistirme.txt §2.3: Tüm sayfa HTML dosyaları ve JS modülleri eklendi
 * Dinamik önbellekleme stratejisi ile offline mod iyileştirildi
 */
const CACHE_NAME = 'ilanup-v3';


// gelistirme.txt §2.3: ASSETS_TO_CACHE dizisi genişletildi
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './css/styles.css',
  './js/api.js',
  './js/nav.js',
  './js/i18n.js',
  './js/regions.js',
  './manifest.json',
  // Tüm sayfa HTML dosyaları
  './pages/add-listing.html',
  './pages/admin.html',
  './pages/edit-listing.html',
  './pages/favorites.html',
  './pages/forgot-password.html',
  './pages/listing-detail.html',
  './pages/listings.html',
  './pages/login.html',
  './pages/messages.html',
  './pages/my-listings.html',
  './pages/profile.html',
  './pages/register.html',
  './pages/verify-email.html',
  './pages/reset-password.html'
];

// Dinamik olarak önbelleğe alınacak kaynak türleri
const DYNAMIC_CACHE_NAME = 'ilanup-dynamic-v2';
const CACHEABLE_EXTENSIONS = ['.js', '.css', '.html', '.json', '.png', '.jpg', '.jpeg', '.webp', '.svg', '.ico', '.woff', '.woff2'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS_TO_CACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME && cache !== DYNAMIC_CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    })
  );
  return self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // API isteklerini her zaman ağdan al (önbelleğe alma)
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(fetch(event.request));
    return;
  }

  // Statik dosyalar: Network first, cache fallback + dinamik önbellekleme
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Başarılı yanıtı dinamik önbelleğe al
        if (response.ok && isCacheableRequest(url)) {
          const responseClone = response.clone();
          caches.open(DYNAMIC_CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return response;
      })
      .catch(() => {
        // Ağ hatası → önbellekten dene
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;

          // HTML sayfaları için offline fallback
          if (event.request.headers.get('accept')?.includes('text/html')) {
            return caches.match('./index.html');
          }

          return new Response('Offline – İçerik yüklenemedi', {
            status: 503,
            statusText: 'Service Unavailable'
          });
        });
      })
  );
});

function isCacheableRequest(url) {
  const isHttpProtocol = url.protocol === 'http:' || url.protocol === 'https:';
  return isHttpProtocol && CACHEABLE_EXTENSIONS.some((ext) => url.pathname.endsWith(ext));
}
