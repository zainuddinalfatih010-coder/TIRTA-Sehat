import { addDays, formatDay } from "./dates.js";
import { problemsOf } from "./monitor.js";
import { clearedIssue, waitOf, weekState } from "./rounds.js";

/** Pertanyaan saat mencatat hasil cek. Tutup hanya ditanyakan untuk tangki. */
export const questionsFor = (kind) => (kind === "tank" ? ["puddle", "larvae", "lid"] : ["puddle", "larvae"]);

/** Kalimat dari masalah yang ditemukan, misalnya "Ada jentik, tutup tidak rapat". Kosong kalau tidak ada. */
export function findingsText(check, t) {
  const text = problemsOf(check).map((question) => t.pantau.temuan[question]).join(", ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Yang harus dikerjakan untuk hasil cek itu: lid, larvae, atau puddle. */
export function actionFor(check) {
  const found = problemsOf(check);
  return found.join() === "lid" ? "lid" : found.includes("larvae") ? "larvae" : "puddle";
}

/**
 * Penjelasan di bawah status: hasil, yang harus dikerjakan, dan kapan cek lagi.
 * Telur menjadi nyamuk dewasa dalam sekitar 7 sampai 10 hari (CDC, lihat data/sources.js).
 */
export function statusReason({ site, status, today, t, fill, locale }) {
  if (status === "done" || status === "waiting") return "";
  const p = t.pantau;
  const short = (day) => formatDay(day, locale, { day: "numeric", month: "short" });
  if (status === "risky") {
    const last = [...site.checks].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
    const wait = waitOf(site, today);
    return `${findingsText(last, t)}. ${fill(wait <= 0 ? p.cekUlangSekarang : p.cekUlang, { lakukan: p.tindakan[actionFor(last)], tanggal: short(addDays(today, wait)) })}`;
  }
  const { count, isLogged, next } = weekState(site, today);
  if (status === "due") return `${count > 0 ? p.takTahuLagi : p.takTahu} ${p.siklusNyamuk}`;
  const issue = clearedIssue(site);
  const values = { n: count, m: count + 1, tanggal: isLogged ? short(next.start) : "" };
  const can = fill(p.bolehCatat, { n: count + 1 });
  if (!issue) return isLogged ? fill(p.tercatat, values) : can;
  const found = problemsOf(issue);
  return `${p.sudah[found.length === 1 ? found[0] : "semua"]}. ${isLogged ? fill(p.mingguMulai, values) : can} ${p.siklusNyamuk}`;
}
