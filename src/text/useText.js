import { createContext, use } from "react";

export const TextContext = createContext(null);

/** Contoh: const { t, fill } = useText(); lalu fill(t.pantau.hari, { n: 3 }). */
export function useText() {
  return use(TextContext);
}
