import { addDays, daysBetween } from "./dates.js";

const WEEKS = 4;

/** Jawaban mana yang berarti masalah: jentik "ya", genangan "ya", tutup rapat "tidak". */
const isProblem = (question, answer) => (question === "lid" ? answer === false : answer === true);
export const problemsOf = (check) => ["larvae", "puddle", "lid"].filter((question) => isProblem(question, check[question]));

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

const URGENCY = ["risky", "due", "improving", "safe"];

/** Tempat yang paling perlu perhatian ada di depan. Kalau statusnya sama, jadwal terdekat dulu. waiting: id yang belum terpasang, ditaruh terakhir. */
export function byUrgency(sites, today, waiting = []) {
  const order = (site) => (waiting.includes(site.id) ? URGENCY.length : URGENCY.indexOf(siteStatus(site.checks, today)));
  const wait = (site) => daysToCheck(site.checks, today) ?? 0;
  return [...sites].sort((a, b) => order(a) - order(b) || wait(a) - wait(b));
}

/**
 * Siklus 28 hari untuk gambar gelembung. Cek pertama jatuh di hari ke-7, supaya langsung menutup Minggu 1.
 * filled: jumlah hari yang sudah lewat. state tiap minggu:
 * done dan issue (sudah dicek), missed (lewat tanpa dicek), now (yang ditunggu), next (nanti).
 */
export function dayCycle(checks, today) {
  const sorted = [...checks].sort(byDate);
  if (sorted.length === 0) return { filled: 0, weeks: ["now", "next", "next", "next"].map((state, index) => ({ week: index + 1, state, today: index === 0 })) };
  const start = addDays(sorted[0].date, -7);
  const passed = Math.max(1, daysBetween(start, today));
  const cycleStart = addDays(start, 28 * Math.floor((passed - 1) / 28));
  const day = daysBetween(cycleStart, today);
  const checkedToday = sorted.at(-1).date === today;
  let waiting = false;
  const weeks = [1, 2, 3, 4].map((week) => {
    const from = addDays(cycleStart, 7 * week - 6);
    const to = addDays(cycleStart, 7 * week);
    const last = sorted.filter((check) => check.date >= from && check.date <= to).at(-1);
    if (last) return { week, state: problemsOf(last).length > 0 ? "issue" : "done", today: false };
    if (to < today) return { week, state: "missed", today: false };
    const state = waiting ? "next" : "now";
    waiting = true;
    return { week, state, today: to === today };
  });
  return { filled: Math.min(28, checkedToday ? day : day - 1), weeks };
}
