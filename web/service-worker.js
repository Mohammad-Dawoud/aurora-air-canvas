// Bump the revision whenever app-shell files change.
const VERSION = '1.2.0-r1';
const scope = self.registration.scope;
const prefix = 'air-canvas:' + scope + ':';
const cacheName = prefix + VERSION;
const precache = [
    'index.html',
    'manifest.webmanifest',
    'style.css?v=ui-contrast',
    'i18n.js?v=ui-contrast',
    'app.js?v=ui-polish',
    'pwa.js',
    'assets/logo.svg',
    'assets/gestures.svg',
    'assets/palestine.svg',
    'assets/cairo.ttf',
    'assets/pwa/icon-192.png',
    'assets/pwa/icon-512.png',
    'assets/pwa/maskable-192.png',
    'assets/pwa/maskable-512.png',
    'vendor/lucide/lucide.min.js',
    'vendor/mediapipe/hands.js',
    'vendor/mediapipe/hands.binarypb',
    'vendor/mediapipe/hands_solution_packed_assets.data',
    'vendor/mediapipe/hands_solution_packed_assets_loader.js',
    'vendor/mediapipe/hands_solution_simd_wasm_bin.js',
    'vendor/mediapipe/hands_solution_simd_wasm_bin.wasm',
    'vendor/mediapipe/hands_solution_wasm_bin.js',
    'vendor/mediapipe/hands_solution_wasm_bin.wasm',
    'vendor/mediapipe/hand_landmark_full.tflite',
    'vendor/mediapipe/hand_landmark_lite.tflite'
].map(path => new URL(path, scope).href);
const allowed = new Set(precache);
const index = precache[0];
const byPath = new Map(precache.map(href => [new URL(href).pathname, href]));

function development(url) {
    return ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
        && url.searchParams.get('dev') === '1';
}

async function appWindows() {
    return (await self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
        .filter(client => client.url.startsWith(scope) && !development(new URL(client.url)));
}

async function complete() {
    if (!(await caches.has(cacheName))) return false;
    const cache = await caches.open(cacheName);
    const responses = await Promise.all(precache.map(url => cache.match(url)));
    return responses.every((response, i) => {
        if (!response) return false;
        const type = response.headers.get('Content-Type') || '';
        return precache[i] === index ? type.includes('text/html') : !type.includes('text/html');
    });
}

async function prepare() {
    const cache = await caches.open(cacheName);
    // addAll commits the batch together. A missing or non-successful resource
    // rejects installation without changing the running revision's cache.
    await cache.addAll(precache.map(url => new Request(url, { cache: 'reload', redirect: 'error' })));
    if (!(await complete())) throw Error('Offline resources failed validation');
}

self.addEventListener('install', event => {
    event.waitUntil((async () => {
        if (self.registration.active && await complete()) throw Error('Offline revision already in use');
        await prepare();
    })().catch(async error => {
        if (!(await complete())) await caches.delete(cacheName);
        for (const client of await appWindows()) client.postMessage({ type: 'OFFLINE_INSTALL_FAILED' });
        throw error;
    }));
});

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        await self.clients.claim();
        if (await complete()) {
            for (const key of await caches.keys()) {
                if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
            }
        }
    })());
});

self.addEventListener('fetch', event => {
    const { request } = event;
    if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
    const url = new URL(request.url);
    if (development(url)) {
        event.respondWith(fetch(request, { cache: 'no-store' }));
        return;
    }
    const navigation = request.mode === 'navigate' && (url.pathname === new URL(scope).pathname
        || url.pathname === new URL(index).pathname);
    const key = navigation ? index : allowed.has(url.href) ? url.href : byPath.get(url.pathname);
    if (!key) return;
    event.respondWith((async () => {
        if (event.clientId) {
            const client = await self.clients.get(event.clientId);
            if (client && development(new URL(client.url))) return fetch(request, { cache: 'no-store' });
        }
        const cache = await caches.open(cacheName);
        return await cache.match(key) || fetch(request);
    })());
});

self.addEventListener('message', event => {
    const reply = event.ports[0];
    if (!reply) return;
    event.waitUntil((async () => {
        if (event.data === 'CHECK_OFFLINE') {
            reply.postMessage(await complete());
        } else if (event.data === 'REPAIR_OFFLINE') {
            if (!(await complete())) await prepare();
            reply.postMessage(await complete());
        } else if (event.data === 'APPLY_UPDATE') {
            if ((await appWindows()).some(client => client.id !== event.source?.id)) {
                reply.postMessage('other-windows');
            } else if (await complete()) {
                reply.postMessage('accepted');
                await self.skipWaiting();
            } else {
                reply.postMessage('failed');
            }
        }
    })().catch(() => reply.postMessage(false)));
});
