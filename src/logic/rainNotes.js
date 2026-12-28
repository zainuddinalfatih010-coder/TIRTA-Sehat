import { GUIDE_STEPS } from "../data/guide.js";

/** Benar kalau keempat langkah Siaga Hujan sudah dicentang. steps: { date, done }. */
const isComplete = (steps) => steps?.done?.length === GUIDE_STEPS.length;

/** Catatan pertama untuk data versi lama: Siaga Hujan terakhir yang selesai, kalau ada. */
export const firstNotes = (steps) => (isComplete(steps) ? [steps.date] : []);

/**
 * Catatan Siaga Hujan: daftar tanggal saat keempat langkahnya selesai, sekali untuk tiap hari.
 * Catatannya tetap ada saat langkahnya dimulai lagi. Yang membatalkannya hanya melepas satu centang di hari yang sama.
 */
export function nextNotes(notes, before, after) {
  const others = notes.filter((day) => day !== after.date);
  if (isComplete(after)) return [...others, after.date].sort();
  const isUnticked = isComplete(before) && before.date === after.date && after.done.length === GUIDE_STEPS.length - 1;
  return isUnticked ? others : notes;
}
