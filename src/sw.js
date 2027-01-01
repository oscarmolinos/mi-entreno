// Guarda la app entera en el móvil y la sirve desde ahí. Los entrenamientos no pasan por aquí.
const CACHE = 'mi-entreno-__VERSION__';
const ARCHIVOS = __ARCHIVOS__;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS.map((f) => new Request(f, { cache: 'reload' })))));
});

// La versión nueva espera a que el usuario la acepte, para no recargar en mitad de una serie.
self.addEventListener('message', (e) => { if (e.data === 'actualizar') self.skipWaiting(); });

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // En este dominio pueden vivir otras webs: solo se borran las copias antiguas de esta.
    for (const k of await caches.keys()) if (k.startsWith('mi-entreno-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const guardado = await c.match(r.mode === 'navigate' ? './' : r, { ignoreSearch: true });
    return guardado ?? fetch(r);
  })());
});
