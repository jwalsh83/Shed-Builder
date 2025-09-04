const CACHE_NAME = 'shed-plan-ai-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/index.tsx',
  '/App.tsx',
  '/types.ts',
  '/services/geminiService.ts',
  '/services/googleApiService.ts',
  '/components/ShedBuilderForm.tsx',
  '/components/PlanDisplay.tsx',
  '/components/ImageUploader.tsx',
  '/components/icons/BlueprintIcon.tsx',
  '/components/icons/GithubIcon.tsx',
  '/components/icons/LoaderIcon.tsx',
  '/components/icons/ClipboardIcon.tsx',
  '/components/icons/CheckIcon.tsx',
  '/components/icons/WrenchIcon.tsx',
  '/components/icons/ListIcon.tsx',
  '/components/icons/RulerIcon.tsx',
  '/components/icons/AlertTriangleIcon.tsx',
  '/components/icons/ChevronDownIcon.tsx',
  '/components/icons/UploadIcon.tsx',
  '/components/icons/XIcon.tsx',
  '/components/icons/GoogleDocIcon.tsx',
  '/components/icons/GoogleSheetIcon.tsx',
  '/components/icons/DownloadIcon.tsx',
  '/components/icons/FrameIcon.tsx',
  '/manifest.json',
  '/icon.svg'
];

// Install event: Open cache and add all core files to it
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        return cache.addAll(urlsToCache);
      })
  );
});

// Fetch event: Serve from cache first, with a network fallback and cache update.
self.addEventListener('fetch', event => {
  // For navigation requests, use a network-first strategy to get the latest HTML.
  if (event.request.mode === 'navigate') {
      event.respondWith(
          fetch(event.request).catch(() => caches.match('/index.html'))
      );
      return;
  }
  
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Cache hit - return response
        if (response) {
          return response;
        }

        // Not in cache - fetch from network, cache, and return
        return fetch(event.request).then(
          response => {
            // Check if we received a valid response
            if (!response || response.status !== 200 || (response.type !== 'basic' && response.type !== 'cors')) {
              return response;
            }

            const responseToCache = response.clone();

            caches.open(CACHE_NAME)
              .then(cache => {
                cache.put(event.request, responseToCache);
              });

            return response;
          }
        );
      })
  );
});

// Activate event: Clean up old caches
self.addEventListener('activate', event => {
    const cacheWhitelist = [CACHE_NAME];
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheWhitelist.indexOf(cacheName) === -1) {
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
});