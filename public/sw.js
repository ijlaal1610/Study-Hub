const STATIC_CACHE = 'study-hub-static-v14';
const OFFLINE_STORAGE_CACHE = 'study-hub-offline-v1';
const RUNTIME_API_CACHE = 'study-hub-runtime-v2';

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/style.css',
  '/app.js',
  '/apple-touch-icon.png',
  '/icon.png',
  '/assets/icons/icon-192.png',
  '/assets/icons/icon-512.png',
  '/libs/dompurify/purify.min.js',
  '/libs/marked/marked.min.js',
  '/libs/katex/katex.min.css',
  '/libs/katex/katex.min.js',
  '/libs/pdfjs/pdf.min.js',
  '/libs/pdfjs/pdf.worker.min.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then(async (cache) => {
      for (const url of STATIC_ASSETS) {
        try {
          const resp = await fetch(url, { credentials: 'include' });
          if (resp && resp.ok) await cache.put(url, resp);
        } catch (_) {}
      }
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((k) => k !== STATIC_CACHE && k !== OFFLINE_STORAGE_CACHE && k !== RUNTIME_API_CACHE)
          .map((k) => caches.delete(k))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Only handle same-origin requests
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      // 1. Check user-downloaded offline cache first (for books, PDFs, lesson files)
      const offlineStorage = await caches.open(OFFLINE_STORAGE_CACHE);
      const offlineMatch = await offlineStorage.match(req);
      if (offlineMatch) {
        return offlineMatch;
      }

      // 2. Check static asset cache ONLY (so /api/* always tries network first)
      const staticCache = await caches.open(STATIC_CACHE);
      const staticMatch = await staticCache.match(req);
      if (staticMatch) {
        return staticMatch;
      }

      // 3. For runtime API reads (materials, lessons, subjects), check runtime cache or network
      try {
        const netResp = await fetch(req);
        if (netResp && netResp.status === 200) {
          // Auto-cache successful API reads for offline resilience (excluding large download binaries unless user saved)
          if (url.pathname.startsWith('/api/subjects') || 
              url.pathname.startsWith('/api/notes/') ||
              url.pathname.startsWith('/api/notes-old/') ||
              url.pathname.startsWith('/api/qa-old/') ||
              url.pathname.startsWith('/api/qa/') ||
              url.pathname.startsWith('/api/mcq/') ||
              url.pathname.startsWith('/api/pyq/list') ||
              url.pathname.startsWith('/api/textbook/')) {
            const runtimeCache = await caches.open(RUNTIME_API_CACHE);
            runtimeCache.put(req, netResp.clone());
          }
        }
        return netResp;
      } catch (err) {
        // Network failed (offline)
        // Check runtime cache
        const runtimeCache = await caches.open(RUNTIME_API_CACHE);
        const runtimeMatch = await runtimeCache.match(req);
        if (runtimeMatch) {
          return runtimeMatch;
        }

        // If navigating to a page, serve the cached index.html shell
        if (req.mode === 'navigate') {
          const shell = await caches.match('/index.html');
          if (shell) return shell;
        }

        throw err;
      }
    })()
  );
});
