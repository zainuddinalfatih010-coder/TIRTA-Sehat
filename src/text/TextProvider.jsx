import { useEffect, useMemo } from "react";
import { TextContext } from "./useText.js";
import en from "./en.js";
import id from "./id.js";

const WORDS = { id, en };
const LOCALES = { id: "id-ID", en: "en-GB" };

/** Menyediakan tulisan dan format angka sesuai bahasa untuk seluruh aplikasi. */
export function TextProvider({ language, children }) {
  const value = useMemo(() => {
    const t = WORDS[language];
    const locale = LOCALES[language];
    const number = (value, digits = 0) => new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(value);
    return {
      t,
      language,
      locale,
      number,
      // \u00a0 adalah spasi yang tidak bisa dipotong, supaya angka dan satuannya tidak terpisah baris.
      litres: (value) => `${number(value)}\u00a0${t.litres}`,
      money: (value) => `Rp${number(value)}`,
    };
  }, [language]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return <TextContext value={value}>{children}</TextContext>;
}
