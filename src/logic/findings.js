import { fourWeeks, problemsOf } from "./monitor.js";

/** Pertanyaan saat mencatat hasil cek. Tutup hanya ditanyakan untuk tangki. */
export const questionsFor = (kind) => (kind === "tank" ? ["larvae", "puddle", "lid"] : ["larvae", "puddle"]);

/** Kalimat dari masalah yang ditemukan, misalnya "Ada jentik, tutup tidak rapat". Kosong kalau tidak ada. */
export function findingsText(check, t) {
  const text = problemsOf(check).map((question) => t.pantau.temuan[question]).join(", ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Penjelasan di bawah status: apa yang ditemukan di cek terakhir, atau yang membuat statusnya baru Membaik. */
export function statusReason({ checks, status, today, t, fill }) {
  const sorted = [...checks].sort((a, b) => a.date.localeCompare(b.date));
  if (status === "risky") return findingsText(sorted.at(-1), t);
  if (status !== "improving") return "";
  const [{ start }] = fourWeeks(checks, today);
  const issue = sorted.filter((check) => check.date >= start && problemsOf(check).length > 0).at(-1);
  return fill(t.pantau.tadinya, { temuan: findingsText(issue, t).toLowerCase() });
}
