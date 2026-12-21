// MEI DRIVE AFRICA — production PWA service worker
// Cache only the application shell and static CDN assets. Never cache user data.
const CACHE_NAME = 'mei-drive-v7';
const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.json',
  '/js/supabase.js',
  '/about.html',
  '/journal.html',
  '/login.html',
  '/register.html',
  '/dashboard.html',
  '/learner-handbook.html',
  '/course-detail.html',
  '/quiz.html',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-512-maskable.png'
];
const CDN_HOSTS = new Set([
  'cdn.jsdelivr.net',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'cdnjs.cloudflare.com'
]);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.allSettled(APP_SHELL.map(async path => {
      try {
        const response = await fetch(path, { cache: 'reload' });
        if (response.ok) await cache.put(path, response);
      } catch (error) {
        console.warn('[MEI Drive PWA] App-shell item skipped:', path, error);
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith('mei-drive-') && name !== CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never intercept authentication, database, storage, payment, or backend API traffic.
  if (url.pathname.startsWith('/api/') ||
      url.hostname.endsWith('.supabase.co') ||
      url.hostname.endsWith('.onrender.com')) return;

  const sameOrigin = url.origin === self.location.origin;
  const isCdn = CDN_HOSTS.has(url.hostname);

  // Always fetch HTML and the shared API wrapper from the network. A stale
  // offline shell can otherwise keep showing an obsolete configuration error
  // after a successful production deployment.
  if (sameOrigin && (
      request.mode === 'navigate' ||
      request.headers.get('accept')?.includes('text/html') ||
      url.pathname === '/js/supabase.js' ||
      url.pathname.endsWith('.js')
  )) {
    event.respondWith(fetch(request, { cache: 'no-store' }).catch(async () => {
      if (request.mode === 'navigate' ||
          request.headers.get('accept')?.includes('text/html')) {
        return (await caches.match('/index.html')) ||
          new Response('MEI Drive is offline. Reconnect and reopen the app.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
      }
      return Response.error();
    }));
    return;
  }
  if (!sameOrigin && !isCdn) return;

  if (sameOrigin && (request.mode === 'navigate' ||
      request.headers.get('accept')?.includes('text/html'))) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        return (await caches.match(request)) ||
          (await caches.match('/index.html')) ||
          new Response('You are offline. Reconnect to use live courses, accounts and payments.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
      }
    })());
    return;
  }

  if (sameOrigin) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      const refresh = fetch(request).then(response => {
        if (response.ok) cache.put(request, response.clone());
        return response;
      }).catch(() => cached || Response.error());
      return cached || await refresh;
    })());
    return;
  }

  // Cache only approved CDN resources (for example, the versioned Supabase JS library).
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  })());
});

self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; }
  catch { data = { body: event.data ? event.data.text() : '' }; }
  event.waitUntil(self.registration.showNotification(data.title || 'MEI DRIVE AFRICA', {
    body: data.body || 'New training material available.',
    icon: data.icon || '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    data: { url: data.url || '/' }
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async clients => {
    const existing = clients.find(client => client.url === target);
    if (existing) return existing.focus();
    return self.clients.openWindow ? self.clients.openWindow(target) : undefined;
  }));
});
