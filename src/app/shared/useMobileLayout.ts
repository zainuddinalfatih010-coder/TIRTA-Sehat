/**
 * TIRTA uses the mobile UI on every screen size, so screens always take their mobile branch.
 *
 * It used to follow `(max-width: 760px)` live, which swapped the whole app to the old desktop UI
 * the moment a window got a few pixels wider. Kept as a hook so existing callers need no change.
 */
export function useMobileLayout(): boolean {
  return true;
}
