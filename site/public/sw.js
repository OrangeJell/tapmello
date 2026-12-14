// Installed only after an explicit download. A completed pack has a single
// active pointer so an interrupted update never replaces a working game.
const meta = 'tapmelo-offline';
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== location.origin || event.request.method !== 'GET') return;
  const game = /^\/play\/(mahjong|screw-sort|marble-sort)\//.test(url.pathname);
  if (!game && event.request.mode !== 'navigate') return;
  event.respondWith(
    fetch(event.request).catch(async () => {
      const pointer = await (await caches.open(meta)).match('/offline-active');
      if (!pointer) return Response.error();
      const pack = await caches.open(await pointer.text());
      if (game) return (await pack.match(url.pathname)) || Response.error();
      return (await pack.match('/offline')) || Response.error();
    }),
  );
});
