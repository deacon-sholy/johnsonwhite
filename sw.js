const CACHE_NAME = 'jw-cool-v11';
const STATIC_ASSETS = [
    '/',
    '/index.html',
    '/gallery.html',
    '/blog.html',
    '/styles.css',
    '/gallery-page.css',
    '/blog-page.css',
    '/script.js',
    '/blog-data.js',
    '/site.webmanifest',
    '/img/johnsonwhitelogo.webp',
    '/img/favicon.ico',
    '/img/favicon-16x16.png',
    '/img/favicon-32x32.png',
    '/img/apple-touch-icon.png',
    '/img/preloader-logo.png',
    '/img/gallery/project-05.jpeg',
    '/img/gallery/project-09.jpeg',
    '/img/gallery/project-18.jpeg',
    '/img/gallery/project-24.jpeg',
    '/img/gallery/project-06.jpeg',
    '/img/gallery/project-34.jpeg',
    '/img/partners/lg-logo.png',
    '/img/partners/hisense-logo.svg',
    '/img/partners/maxi-logo.png'
];

const EXTERNAL_ASSETS = [
    'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=Space+Grotesk:wght@400;500;600;700&display=swap',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css'
];

// Install - cache static assets
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll([...STATIC_ASSETS, ...EXTERNAL_ASSETS]);
        })
    );
    self.skipWaiting();
});

// Activate - clean old caches
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
            );
        })
    );
    self.clients.claim();
});

// Keep pages and code current; use the cache for offline fallback.
self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    // Skip non-GET requests
    if (request.method !== 'GET') return;

    // Skip FormSubmit and analytics
    if (url.hostname.includes('formsubmit.co') ||
        url.hostname.includes('googletagmanager.com') ||
        url.hostname.includes('google-analytics.com')) {
        return;
    }

    // HTML, CSS and JavaScript are network-first so edits cannot be masked by an old cache.
    if (url.origin === location.origin) {
        const freshContent = request.mode === 'navigate' || /\.(html|css|js|webmanifest)$/i.test(url.pathname);

        if (freshContent) {
            event.respondWith((async () => {
                const cache = await caches.open(CACHE_NAME);
                try {
                    const response = await fetch(request);
                    if (response.ok) await cache.put(request, response.clone());
                    return response;
                } catch (error) {
                    const cached = await cache.match(request);
                    if (cached) return cached;
                    if (request.mode === 'navigate') {
                        const homePage = await cache.match('/index.html');
                        if (homePage) return homePage;
                    }
                    return Response.error();
                }
            })());
            return;
        }

    // Cache-first for images and other static files.
        event.respondWith(
            caches.match(request).then((cached) => {
                if (cached) return cached;
                return fetch(request).then((response) => {
                    if (response.ok) {
                        const clone = response.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
                    }
                    return response;
                });
            })
        );
        return;
    }

    // Network-first for external resources (fonts, icons)
    event.respondWith(
        fetch(request).then((response) => {
            if (response.ok) {
                const clone = response.clone();
                caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
            }
            return response;
        }).catch(() => caches.match(request))
    );
});
