import { useCallback, useEffect, useState } from "react";

const SECONDS = 8;

/** Satu pesan kecil di bawah layar, misalnya "Atap dihapus." dengan tombol Urungkan, atau tombol lain lewat label. */
export function useToast() {
  const [toast, setToast] = useState(null);
  const show = useCallback((text, action, label) => setToast({ text, action, label, key: Date.now() }), []);
  const close = useCallback(() => setToast(null), []);
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(close, SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [toast, close]);
  return { toast, show, close };
}
