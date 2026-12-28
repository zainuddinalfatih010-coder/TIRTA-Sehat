import { addDays, daysBetween } from "./dates.js";

const WEEKS = 4;

/** Jawaban mana yang berarti masalah: genangan "ya", jentik "ya", tutup rapat "tidak". Urutan ini dipakai di pertanyaan, layar, dan laporan. */
const isProblem = (question, answer) => (question === "lid" ? answer === false : answer === true);
export const problemsOf = (check) => ["puddle", "larvae", "lid"].filter((question) => isProblem(question, check[question]));

const byDate = (a, b) => a.date.localeCompare(b.date);

/** Hari Senin di minggu yang sama. */
function mondayOf(day) {
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
  return addDays(day, -((weekday + 6) % 7));
}

/** Empat minggu kalender, M1 sampai M4. M4 adalah minggu ini. Hasil terakhir di minggu itu yang dipakai. */
export function fourWeeks(checks, today) {
  const first = addDays(mondayOf(today), -7 * (WEEKS - 1));
  return Array.from({ length: WEEKS }, (_, index) => {
    const start = addDays(first, index * 7);
    const end = addDays(start, 6);
    const last = checks.filter((check) => check.date >= start && check.date <= end).sort(byDate).at(-1);
    const state = !last ? "empty" : problemsOf(last).length > 0 ? "issue" : "safe";
    return { label: `M${index + 1}`, start, end, state };
  });
}

/**
 * Status lokasi dari hasil cek:
 * risky (Rawan): cek terakhir menemukan masalah.
 * due (Perlu Cek): belum pernah dicek, atau sudah 7 hari sejak cek terakhir.
 * improving (Membaik): cek terakhir aman, tetapi ada masalah dalam empat minggu ini.
 * safe (Aman): cek terakhir aman dan tidak ada masalah dalam empat minggu ini.
 */
export function siteStatus(checks, today) {
  const sorted = [...checks].sort(byDate);
  const last = sorted.at(-1);
  if (!last) return "due";
  if (problemsOf(last).length > 0) return "risky";
  if (addDays(last.date, 7) <= today) return "due";
  const [{ start }] = fourWeeks(checks, today);
  return sorted.some((check) => check.date >= start && problemsOf(check).length > 0) ? "improving" : "safe";
}

/** Hari sampai cek berikutnya. 0 berarti hari ini, negatif berarti terlewat, null berarti belum pernah dicek. */
export function daysToCheck(checks, today) {
  const last = [...checks].sort(byDate).at(-1);
  return last ? daysBetween(today, addDays(last.date, 7)) : null;
}
