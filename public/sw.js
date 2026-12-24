// Mode offline. Selalu mencoba versi terbaru dulu, dan memakai simpanan hanya kalau internet mati.
const CACHE = "tirta-sehat";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

/** Menyimpan berkas yang sudah dimuat halaman, supaya langsung bisa offline sejak kunjungan pertama. */
self.addEventListener("message", (event) => {
  const { scope } = self.registration;
  const files = event.data.filter((url) => url.startsWith(scope));
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll([scope, ...new Set(files)])));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  // Prakiraan cuaca punya simpanan sendiri di logic/forecast.js.
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(latestOrSaved(request));
});

async function latestOrSaved(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch (error) {
    const saved = await cache.match(request, { ignoreSearch: true, ignoreVary: true });
    if (saved) return saved;
    throw error;
  }
}
