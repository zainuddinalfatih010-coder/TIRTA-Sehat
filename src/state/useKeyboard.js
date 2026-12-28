import { useEffect, useState } from "react";

/** true selama papan ketik HP terbuka: ada isian yang aktif dan tinggi layar yang terlihat menyusut banyak. */
export function useKeyboard() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return undefined;
    let width = view.width;
    let tallest = view.height;
    const check = () => {
      // Layar diputar berarti ukuran penuhnya juga baru. Layar yang diperbesar dengan jari bukan papan ketik.
      if (view.width !== width && view.scale === 1) { width = view.width; tallest = 0; }
      tallest = Math.max(tallest, view.height);
      setOpen(view.scale === 1 && tallest - view.height > 150 && document.activeElement.matches("input, textarea, select"));
    };
    view.addEventListener("resize", check);
    return () => view.removeEventListener("resize", check);
  }, []);
  return open;
}
