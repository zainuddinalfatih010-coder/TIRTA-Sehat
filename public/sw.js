// Mode luring. Daftar berkas dan nomor versinya diisi oleh vite.config.js saat build.
const VERSION = "dev";
const FILES = [];
const PREFIX = "tirta-sehat";
const CACHE = `${PREFIX}-${VERSION}`;
const PATIENCE = 2000;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: "reload" })))));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

// Versi baru menunggu sampai pengguna menekan Muat ulang.
self.addEventListener("message", (event) => {
  if (event.data === "update") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(request.mode === "navigate" ? pageFirst(request) : savedFirst(request));
});

/** Halaman: jaringan dulu, tetapi paling lama 2 detik kalau simpanannya ada. */
async function pageFirst(request) {
  const saved = await caches.match("./", { cacheName: CACHE });
  const network = fetch(request).then((response) => (response.ok || !saved ? response : saved));
  if (!saved) return network;
  const wait = new Promise((resolve) => { setTimeout(resolve, PATIENCE, saved); });
  return Promise.race([network.catch(() => saved), wait]);
}

/** Gambar, huruf, dan kode: simpanan dulu. */
async function savedFirst(request) {
  return (await caches.match(request, { cacheName: CACHE, ignoreVary: true })) ?? fetch(request);
}
