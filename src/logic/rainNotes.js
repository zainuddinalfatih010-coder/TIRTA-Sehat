import { GUIDE_STEPS } from "../data/guide.js";

/** Catatan lama hanya berisi tanggal. Yang baru: { date, issues }, issues adalah nomor langkah yang bermasalah. */
export const readNote = (note) => (typeof note === "string" ? { date: note, issues: null } : note);

/** Benar kalau keempat langkah Siaga Hujan sudah dijawab. steps: { date, done, issues }. */
const isComplete = (steps) => steps?.done?.length === GUIDE_STEPS.length;

const noteOf = ({ date, issues = [] }) => ({ date, issues });

/** Catatan pertama untuk data versi lama: Siaga Hujan terakhir yang selesai, kalau ada. */
export const firstNotes = (steps) => (isComplete(steps) ? [noteOf(steps)] : []);

/** Menjawab satu langkah, atau mengubah jawabannya. */
export function answerStep(steps, index, isSafe) {
  const without = (list = []) => list.filter((other) => other !== index);
  return { ...steps, done: [...without(steps.done), index], issues: isSafe ? without(steps.issues) : [...without(steps.issues), index].sort() };
}

/** Catatan Siaga Hujan, satu untuk tiap hari: hasil terakhir saat keempat langkahnya sudah dijawab. Tetap ada saat langkahnya dimulai lagi. */
export function nextNotes(notes, after) {
  if (!isComplete(after)) return notes;
  return [...notes.map(readNote).filter((note) => note.date !== after.date), noteOf(after)].sort((a, b) => a.date.localeCompare(b.date));
}
