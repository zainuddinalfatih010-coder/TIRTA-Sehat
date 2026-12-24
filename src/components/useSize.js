import { useEffect, useRef, useState } from "react";

/** Ukuran elemen dalam piksel, diperbarui saat layar berubah. Pakai: const [ref, size] = useSize(); */
export function useSize() {
  const ref = useRef(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const element = ref.current;
    const observer = new ResizeObserver(() => setSize({ width: element.clientWidth, height: element.clientHeight }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, size];
}
