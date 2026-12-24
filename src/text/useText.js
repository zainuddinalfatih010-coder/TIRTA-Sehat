import { createContext, use } from "react";

export const TextContext = createContext(null);

/** Contoh: const { t, litres } = useText(); lalu t.plan.title atau litres(1200). */
export function useText() {
  return use(TextContext);
}
