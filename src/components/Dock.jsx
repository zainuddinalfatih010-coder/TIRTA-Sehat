import { useLayoutEffect, useRef } from "react";
import { useKeyboard } from "../state/useKeyboard.js";
import { useText } from "../text/useText.js";

/**
 * Dok HP: satu kaca di bawah layar, berisi tombol utama halaman dan menu.
 * Tinggi tombolnya dicatat di --action, supaya setiap halaman menyisakan ruang yang pas di akhirnya.
 */
export function Dock({ onSlot, children }) {
  const { t } = useText();
  const slot = useRef(null);
  const keyboard = useKeyboard();
  useLayoutEffect(() => {
    const root = document.documentElement;
    const measure = () => root.style.setProperty("--action", `${slot.current.offsetHeight}px`);
    const observer = new ResizeObserver(measure);
    observer.observe(slot.current);
    onSlot(slot.current);
    measure();
    return () => { observer.disconnect(); root.style.removeProperty("--action"); };
  }, [onSlot]);
  return (
    <div className={`dock ${keyboard ? "is-away" : ""}`}>
      <div className="dock-action"><section ref={slot} aria-label={t.umum.tindakan} /></div>
      {children}
    </div>
  );
}
