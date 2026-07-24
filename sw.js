// Service Worker untuk PWA support
const CACHE_NAME = 'mp3-player-v1';
const ASSETS = [
    '/',
    '/index.html',
    '/style.css',
    '/script.js',
    '/public/favicon.ico',
    '/public/manifest.json',
    '/assets/images/default-album.jpg',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
    'https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.1.1/crypto-js.min.js'
];

// Install Service Worker
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('Caching assets...');
                return cache.addAll(ASSETS);
            })
            .then(() => self.skipWaiting())
    );
});

// Activate Service Worker
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        })
        .then(() => self.clients.claim())
    );
});

// Fetch Strategy: Cache First, then Network
self.addEventListener('fetch', event => {
    const url = new URL(event.request.url);
    
    // Skip API calls dan external requests
    if (url.origin !== location.origin) {
        // CORS requests - just fetch
        event.respondWith(fetch(event.request));
        return;
    }
    
    // For HTML, use network first
    if (event.request.headers.get('accept').includes('text/html')) {
        event.respondWith(
            fetch(event.request)
                .then(response => {
                    const clone = response.clone();
                    caches.open(CACHE_NAME).then(cache => {
                        cache.put(event.request, clone);
                    });
                    return response;
                })
                .catch(() => caches.match(event.request))
        );
        return;
    }
    
    // For other assets, use cache first
    event.respondWith(
        caches.match(event.request)
            .then(cachedResponse => {
                if (cachedResponse) {
                    // Update cache in background
                    fetch(event.request)
                        .then(response => {
                            caches.open(CACHE_NAME).then(cache => {
                                cache.put(event.request, response);
                            });
                        })
                        .catch(() => {});
                    return cachedResponse;
                }
                return fetch(event.request)
                    .then(response => {
                        const clone = response.clone();
                        caches.open(CACHE_NAME).then(cache => {
                            cache.put(event.request, clone);
                        });
                        return response;
                    });
            })
    );
});

// Handle background sync for offline playlist
self.addEventListener('sync', event => {
    if (event.tag === 'sync-playlist') {
        event.waitUntil(syncPlaylist());
    }
});

async function syncPlaylist() {
    try {
        const cache = await caches.open(CACHE_NAME);
        const response = await cache.match('/playlist.json');
        if (response) {
            const playlist = await response.json();
            // Send to server if needed
            await fetch('/api/sync-playlist', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(playlist)
            });
        }
    } catch (error) {
        console.error('Sync failed:', error);
    }
}

// Push notification
self.addEventListener('push', event => {
    const data = event.data.json();
    const options = {
        body: data.body || 'Music is playing!',
        icon: '/public/icon-192.png',
        badge: '/public/icon-192.png',
        vibrate: [200, 100, 200],
        actions: [
            { action: 'play', title: 'Play' },
            { action: 'pause', title: 'Pause' },
            { action: 'next', title: 'Next' }
        ]
    };
    
    event.waitUntil(
        self.registration.showNotification(data.title || 'Online MP3 Player', options)
    );
});

self.addEventListener('notificationclick', event => {
    event.notification.close();
    
    if (event.action === 'play') {
        // Send play command to client
        self.clients.matchAll().then(clients => {
            clients.forEach(client => {
                client.postMessage({ action: 'play' });
            });
        });
    } else if (event.action === 'pause') {
        self.clients.matchAll().then(clients => {
            clients.forEach(client => {
                client.postMessage({ action: 'pause' });
            });
        });
    } else if (event.action === 'next') {
        self.clients.matchAll().then(clients => {
            clients.forEach(client => {
                client.postMessage({ action: 'next' });
            });
        });
    } else {
        // Focus the app
        event.waitUntil(
            clients.matchAll().then(clientList => {
                if (clientList.length > 0) {
                    return clientList[0].focus();
                }
                return clients.openWindow('/');
            })
        );
    }
});