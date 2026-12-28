import { clamp } from "./numbers.js";

export const MAX_MINUTES = 10_080; // satu minggu
export const MAX_DEPTH = 300; // cm

/** Titik di lingkaran: total titik, dan berapa yang menyala. Nilainya sebanding dengan menit sebelum dan sesudah. */
export function proofDots(before, after) {
  const total = clamp(Math.round(before ?? 0), 60, 110);
  if (before === null || after === null) return { total, lit: 0 };
  return { total, lit: clamp(Math.round((after / before) * total), 1, total) };
}

/** Rincian satu hasil ukur: tanggal, tempat, dan dalamnya genangan kalau diisi. */
export const proofDetail = (entry, date, { t, fill, number }) =>
  [date(entry.date), entry.place, entry.depth !== null && fill(t.bukti.dalam, { n: number(entry.depth, 1) })].filter(Boolean).join(", ");
