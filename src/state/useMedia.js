import { useSyncExternalStore } from "react";

export const PHONE = "(max-width: 759px)";
export const STILL = "(prefers-reduced-motion: reduce)";

/** true selama aturan media CSS itu berlaku. */
export function useMedia(query) {
  return useSyncExternalStore(
    (notify) => {
      const list = matchMedia(query);
      list.addEventListener("change", notify);
      return () => list.removeEventListener("change", notify);
    },
    () => matchMedia(query).matches,
  );
}
