import texts from "./teks.json";

const LOCALES = { id: "id-ID", en: "en-GB" };

/** Setiap tulisan disimpan sebagai [Indonesia, Inggris]. Di sini dipilih satu bahasa saja. */
function pickLanguage(value, language) {
  if (Array.isArray(value)) return value[language === "en" ? 1 : 0];
  return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, pickLanguage(child, language)]));
}

/** Mengisi {nama} di dalam tulisan, misalnya fill("{n} hari", { n: 3 }). */
export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (all, key) => values[key] ?? all);

/** Tulisan dan format angka untuk satu bahasa. Dipakai layar dan berkas laporan. */
export function textTools(language) {
  const t = pickLanguage(texts, language);
  const locale = LOCALES[language];
  const number = (value, digits = 0) => new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(value);
  return {
    t,
    language,
    locale,
    fill,
    number,
    /** m³ dari hitungan menjadi liter bulat di layar. */
    litres: (volume) => number(volume * 1000),
    /** Koefisien selalu dua angka di belakang koma. */
    coefficient: (value) => new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value),
    money: (value) => {
      if (value >= 1_000_000) return `Rp${fill(t.umum.jutaan, { n: number(value / 1_000_000, 2) })}`;
      if (value >= 1000) return `Rp${fill(t.umum.ribuan, { n: number(value / 1000, 1) })}`;
      return `Rp${number(value)}`;
    },
  };
}
