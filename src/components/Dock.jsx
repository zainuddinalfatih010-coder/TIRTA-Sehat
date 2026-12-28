import { useEffect, useLayoutEffect, useRef } from "react";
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
  // Firefox tidak menggulir ke tombol yang sudah terlihat sebagian, padahal sisanya bisa tertutup dok.
  useEffect(() => {
    const reveal = ({ target }) => {
      const dock = slot.current.closest(".dock");
      if (!dock.checkVisibility() || !target.closest("main") || target.closest("dialog") || !target.matches(":focus-visible")) return;
      const covered = target.getBoundingClientRect().bottom - dock.getBoundingClientRect().top;
      if (covered > 0) window.scrollBy(0, covered + 14);
    };
    document.addEventListener("focusin", reveal);
    return () => document.removeEventListener("focusin", reveal);
  }, []);
  return (
    <div className={`dock ${keyboard ? "is-away" : ""}`}>
      <div className="dock-action"><section ref={slot} aria-label={t.umum.tindakan} /></div>
      {children}
    </div>
  );
}
