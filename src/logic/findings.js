import { problemsOf } from "./monitor.js";
import { clearedIssue } from "./rounds.js";

/** Pertanyaan saat mencatat hasil cek. Tutup hanya ditanyakan untuk tangki. */
export const questionsFor = (kind) => (kind === "tank" ? ["larvae", "puddle", "lid"] : ["larvae", "puddle"]);

/** Kalimat dari masalah yang ditemukan, misalnya "Ada jentik, tutup tidak rapat". Kosong kalau tidak ada. */
export function findingsText(check, t) {
  const text = problemsOf(check).map((question) => t.pantau.temuan[question]).join(", ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Penjelasan di bawah status: apa yang ditemukan di cek terakhir, atau kenapa tetap perlu dicek walaupun sudah bersih.
 * Telur menjadi nyamuk dewasa dalam sekitar 7 sampai 10 hari (CDC, lihat data/sources.js).
 */
export function statusReason({ site, status, t, fill }) {
  if (status === "risky") return findingsText([...site.checks].sort((a, b) => a.date.localeCompare(b.date)).at(-1), t);
  const issue = status === "done" ? null : clearedIssue(site);
  if (!issue) return "";
  const found = problemsOf(issue);
  return fill(t.pantau.cekTerus, { sudah: t.pantau.sudah[found.length === 1 ? found[0] : "semua"] });
}
