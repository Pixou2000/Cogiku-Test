const PREFIX = 'cogiku-test-';
const CACHE_NAME = PREFIX + '2.7.0-test3b.4';
const ASSETS = ["./", "./index.html", "./records.js?v=2.7.0-test3b.4", "./update.js?v=2.7.0-test3a", "./records.css?v=2.7.0-test1.1", "./statistics.js?v=2.7.0-test3b.4", "./profiles.js?v=2.6.2-test7", "./sync.js?v=2.7.0-test3a", "./partages.js?v=2.7.0-test1.1", "./partages-grilles.js?v=2.7.0-test1.1", "./partages-campagnes.js?v=2.7.0-test1.1", "./partages-notifications.js?v=2.7.0-test1.1", "./defis.js?v=2.7.0-test3b.3", "./firebase-defis-test.js?v=2.7.0-test2c", "./defis-jeu.js?v=2.7.0-test3b.4", "./campagnes.json", "./manifest.webmanifest", "./cogiku-icon-192.png", "./cogiku-icon-512.png", "./grilles/2x3.json", "./grilles/3x3.json", "./grilles/3x4.json", "./grilles/4x4.json", "./grilles/4x5.json", "./grilles/5x5.json", "./grilles/5x6.json", "./grilles/3x2.json", "./grilles/4x3.json", "./grilles/5x4.json"];
self.addEventListener('install', event => {
 event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
 event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
 const url = new URL(event.request.url);
 if (event.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
 // Le manifeste de version n'est jamais servi depuis le cache.
 if (url.pathname === new URL('version.json', self.registration.scope).pathname) {
  event.respondWith(fetch(event.request, {cache:'no-store'}));return;
 }
 event.respondWith((async () => {
  const cache = await caches.open(CACHE_NAME);
  // Bibliothèques immuables pour cette version du jeu, déjà préchargées.
  // Une nouvelle version renouvelle le cache ; aucun résultat serveur n'est caché ici.
  const path = url.href.slice(self.registration.scope.length);
  if (/^(grilles\/\d+x\d+\.json|campagnes\.json)$/.test(path)) {
    const cached = await cache.match(event.request);
    if (cached) return cached;
  }
  try { const response = await fetch(event.request); if (response.ok) await cache.put(event.request, response.clone()); return response; }
  catch (error) { const cached = await cache.match(event.request); if (cached) return cached; if (event.request.mode === 'navigate') { const page = await cache.match(new URL('index.html', self.registration.scope).href); if (page) return page; } throw error; }
 })());
});
