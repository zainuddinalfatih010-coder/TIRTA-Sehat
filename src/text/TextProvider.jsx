import { useEffect, useMemo } from "react";
import { textTools } from "./textTools.js";
import { TextContext } from "./useText.js";

/** Menyediakan tulisan dan format angka sesuai bahasa untuk seluruh aplikasi. */
export function TextProvider({ language, children }) {
  const tools = useMemo(() => textTools(language), [language]);
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  return <TextContext value={tools}>{children}</TextContext>;
}
