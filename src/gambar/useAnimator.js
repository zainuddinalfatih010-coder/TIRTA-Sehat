import { useEffect, useRef } from "react";
import { Animator } from "./animator.js";

/**
 * Menghubungkan kanvas dengan nilai dari React. draw(ctx, frame, props, memory) dipanggil tiap bingkai;
 * memory menyimpan nilai yang sedang bergerak. Selama ready masih false, kanvas dibiarkan kosong.
 */
export function useAnimator(ready, draw, props, start) {
  const canvas = useRef(null);
  const latest = useRef(props);
  const animator = useRef(null);

  useEffect(() => {
    latest.current = props;
    animator.current?.wake();
  });

  useEffect(() => {
    if (!ready) return undefined;
    const memory = start();
    animator.current = new Animator(canvas.current, (context, frame) => draw(context, frame, latest.current, memory));
    animator.current.wake();
    return () => { animator.current.stop(); animator.current = null; };
  }, [ready, draw, start]);

  return canvas;
}
