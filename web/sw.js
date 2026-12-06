// JXMod web terminó: la 4.0 es la app nativa hecha en Rust. Este service worker reemplaza al que guardaba el juego WebGL:
// al activarse borra todo lo guardado, se da de baja y recarga las pestañas abiertas, que pasan a ver el aviso con la descarga.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.map((k) => caches.delete(k))))
    .then(() => self.registration.unregister())
    .then(() => self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
    .then((L) => Promise.all(L.map((c) => c.navigate(c.url).catch(() => null)))));
});
