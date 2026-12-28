import { useEffect, useState } from "react";

/** Memasang mode luring. Hasilnya fungsi muat ulang kalau versi baru sudah siap, atau null. */
export function useUpdate() {
  const [waiting, setWaiting] = useState(null);

  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("./sw.js").then((registration) => {
      // Pemasangan pertama bukan versi baru, jadi tidak perlu pesan.
      const ready = () => { if (registration.waiting && navigator.serviceWorker.controller) setWaiting(registration.waiting); };
      ready();
      registration.addEventListener("updatefound", () => registration.installing?.addEventListener("statechange", ready));
    }).catch(() => { /* Tanpa mode luring aplikasi tetap jalan. */ });
  }, []);

  if (!waiting) return null;
  return () => {
    navigator.serviceWorker.addEventListener("controllerchange", () => location.reload(), { once: true });
    waiting.postMessage("update");
  };
}
