export const newId = () => Math.random().toString(36).slice(2, 10);

export const totalSize = (areas) => areas.reduce((sum, area) => sum + area.size, 0);

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Angka berpemisah ribuan seperti yang ditampilkan layar: 1.500,5 di Indonesia dan 1,500.5 di Inggris.
const THOUSANDS = { id: /^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/, en: /^[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/ };

/**
 * Menerima "12,5" maupun "12.5". Hasilnya null kalau bukan angka.
 * "1.500" berarti 1500 dalam bahasa Indonesia dan 1,5 dalam bahasa Inggris, sama dengan yang ditampilkan.
 */
export function readNumber(text, language = "id") {
  const clean = String(text).trim();
  if (THOUSANDS[language].test(clean)) return Number(clean.replace(language === "id" ? /\./g : /,/g, "").replace(",", "."));
  return /^\d+([.,]\d+)?$/.test(clean) ? Number(clean.replace(",", ".")) : null;
}

/** Satuan yang ikut diketik di belakang angka dibuang, misalnya "80 m2" di isian m². */
export function withoutUnit(text, unit) {
  const clean = String(text).trim();
  const tail = [unit, unit?.replace("²", "2").replace("³", "3")].find((word) => word && clean.toLowerCase().endsWith(word.toLowerCase()));
  return tail ? clean.slice(0, -tail.length).trim() : clean;
}

/**
 * Rupiah selalu bulat, jadi titik, koma, dan spasi di antara tiap tiga angka adalah pemisah ribuan.
 * Yang meragukan, misalnya "500.00", hasilnya null.
 */
export function readRupiah(text) {
  const clean = String(text).trim().replace(/^rp\.?\s*/i, "");
  return /^(\d+|[1-9]\d{0,2}([.,\s])\d{3}(\2\d{3})*)$/.test(clean) ? Number(clean.replace(/\D/g, "")) : null;
}
