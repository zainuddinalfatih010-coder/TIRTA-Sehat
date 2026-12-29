import { useEffect, useRef, useState } from "react";
import { glide } from "../gambar/animator.js";
import { STILL, useMedia } from "../state/useMedia.js";

/** Angka yang menghitung ke nilai baru sekitar setengah detik. Pembaca layar hanya mendapat nilai akhirnya. */
export function BigNumber({ value, format, className = "" }) {
  const still = useMedia(STILL);
  const [shown, setShown] = useState(value);
  const current = useRef(value);

  useEffect(() => {
    if (still) return undefined;
    let last = performance.now();
    let frame = 0;
    const step = (now) => {
      const next = glide(current.current, value, Math.min(0.05, (now - last) / 1000), 9);
      last = now;
      current.current = Math.abs(next - value) < Math.max(1e-4, Math.abs(value) * 5e-4) ? value : next;
      setShown(current.current);
      if (current.current !== value) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, still]);

  return (
    <span className={`big-number ${format(value).length > 7 ? "is-long" : ""} ${className}`} style={{ "--chars": format(value).length }}>
      <span aria-hidden="true">{format(still ? value : shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}
