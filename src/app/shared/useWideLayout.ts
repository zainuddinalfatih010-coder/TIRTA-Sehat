import { useCallback, useSyncExternalStore } from "react";

export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (notify: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", notify);
      return () => media.removeEventListener("change", notify);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}

/** Same condition as the two-column layout in 20-desktop.css, but only when there is height to spare. */
export const useWideLayout = (): boolean => useMediaQuery("(min-width: 1000px) and (min-height: 600px)");
