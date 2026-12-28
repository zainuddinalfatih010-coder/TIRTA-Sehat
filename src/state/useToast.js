import { useCallback, useEffect, useState } from "react";

// Yang punya tombol Urungkan tampil lebih lama.
const SECONDS = { action: 8, text: 4 };

/** Satu pesan kecil di bawah layar, misalnya "Atap dihapus." dengan tombol Urungkan. */
export function useToast() {
  const [toast, setToast] = useState(null);
  const show = useCallback((text, action) => setToast({ text, action, key: Date.now() }), []);
  const close = useCallback(() => setToast(null), []);
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(close, SECONDS[toast.action ? "action" : "text"] * 1000);
    // Pesan halaman sebelumnya tidak ikut terbawa. Yang baru saja muncul memang untuk halaman yang dituju.
    const leave = () => { if (Date.now() - toast.key > 1000) close(); };
    window.addEventListener("hashchange", leave);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("hashchange", leave);
    };
  }, [toast, close]);
  return { toast, show, close };
}
