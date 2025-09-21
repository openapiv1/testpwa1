// Service worker implementujący strategię "stale-while-revalidate".

const CACHE_NAME = 'gemini-pwa-cache-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon.png'
];

self.addEventListener('install', (event) => {
  console.log('Service Worker: Instalacja...');
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('Service Worker: Cachowanie powłoki aplikacji (app shell)');
      return cache.addAll(urlsToCache);
    }).catch(err => {
      console.error('Service Worker: Błąd podczas cachowania app shell', err);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('Service Worker: Aktywacja...');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Service Worker: Usuwanie starej pamięci podręcznej', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  return self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Obsługujemy tylko żądania GET.
  if (event.request.method !== 'GET') {
    return;
  }

  // Strategia Stale-While-Revalidate
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.match(event.request).then((cachedResponse) => {
        const fetchPromise = fetch(event.request).then((networkResponse) => {
          // Klonujemy odpowiedź, aby móc ją umieścić w cache i zwrócić do przeglądarki.
          const responseToCache = networkResponse.clone();
          cache.put(event.request, responseToCache);
          return networkResponse;
        });

        // Zwracamy odpowiedź z cache od razu, jeśli jest dostępna,
        // a w tle pobieramy nową wersję z sieci.
        return cachedResponse || fetchPromise;
      });
    })
  );
});
