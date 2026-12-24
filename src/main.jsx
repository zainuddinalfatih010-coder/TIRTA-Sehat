import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Gaya dasar harus dimuat sebelum App, supaya gaya tiap halaman bisa menimpanya.
import "./styles/base.css";
import "./styles/parts.css";
import { App } from "./App.jsx";
import "./styles/print.css";

createRoot(document.getElementById("root")).render(<StrictMode><App /></StrictMode>);

// Mode offline hanya dipasang di versi jadi, supaya tidak mengganggu saat mengubah kode.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      await navigator.serviceWorker.register("./sw.js");
      const { active } = await navigator.serviceWorker.ready;
      await document.fonts.ready;
      // Kunjungan pertama belum lewat service worker, jadi daftar berkas yang sudah dimuat dikirim untuk disimpan.
      active.postMessage(performance.getEntriesByType("resource").map((entry) => entry.name));
    } catch {
      // Tanpa service worker aplikasi tetap jalan, hanya tidak bisa dibuka saat offline.
    }
  });
}
