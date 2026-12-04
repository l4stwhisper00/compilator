/* Кеш Pyodide: сохраняет только файлы локального движка и пакеты,
   которые реально запросил пользователь. */
'use strict';

const RUNTIME_CACHE = 'pyodide-runtime-314.0.8-v2';
const RUNTIME_PATH = new URL('./pyodide/', self.registration.scope).pathname;

self.addEventListener('install', (event) => {
    event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(
            keys
                .filter((key) => key.startsWith('pyodide-runtime-') && key !== RUNTIME_CACHE)
                .map((key) => caches.delete(key))
        );
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET' || request.headers.has('range')) return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin || !url.pathname.startsWith(RUNTIME_PATH)) return;

    event.respondWith((async () => {
        const cache = await caches.open(RUNTIME_CACHE);
        const cached = await cache.match(request);
        if (cached) return cached;

        const response = await fetch(request);
        if (response.ok && response.type === 'basic') {
            try {
                await cache.put(request, response.clone());
            } catch (error) {
                // Квота кеша не должна мешать работе самого Python.
                console.warn('Не удалось сохранить файл Python в кеш:', error);
            }
        }
        return response;
    })().catch(async (error) => {
        const cache = await caches.open(RUNTIME_CACHE);
        const cached = await cache.match(request);
        if (cached) return cached;
        throw error;
    }));
});
