// Damit die App auch ohne Internet startet. Mit Internet kommt immer die neueste Fassung,
// ohne Internet die zuletzt geladene. Anfragen an Intervals.icu werden nie angefasst oder gespeichert.
const CACHE = 'app';
const FILES = [
  './', 'manifest.webmanifest', 'css/style.css', 'css/glass.css', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'fonts/manrope.woff2', 'images/berge-dunkel.jpg', 'images/berge-hell.jpg',
  'js/api.js', 'js/app.js', 'js/builder.js', 'js/calendar.js', 'js/carbs-ui.js', 'js/carbs.js', 'js/dom.js', 'js/edit.js', 'js/install.js',
  'js/library-ui.js', 'js/library.js', 'js/model.js', 'js/plan.js', 'js/profile.js', 'js/shell.js', 'js/templates.js',
  'js/theme.js', 'js/workout.js',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request.url, { cache: 'no-cache' });
      if (response.ok) event.waitUntil(cache.put(request.url, response.clone()));
      return response;
    } catch (error) {
      const saved = await cache.match(request.url, { ignoreSearch: true });
      if (saved) return saved;
      throw error;
    }
  })());
});
