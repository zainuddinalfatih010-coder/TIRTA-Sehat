import { addDays, daysBetween } from "./dates.js";
import { daysToCheck, problemsOf, siteStatus } from "./monitor.js";

/** Satu putaran pantauan selesai setelah empat minggu aman. */
export const GOAL = 4;

const byDate = (a, b) => a.date.localeCompare(b.date);

/**
 * Minggu ke berapa sejak hari patokan, mulai dari 0. Cek boleh sehari lebih awal dari jadwal 7 hari,
 * jadi hari ke-6 sampai ke-12 adalah minggu 1.
 */
const weekSince = (anchor, day) => Math.floor((daysBetween(anchor, day) + 1) / 7);

/**
 * Hasil tiap minggu, dari yang terlama. Setiap baris: { date, state, count, round, check }.
 * done: aman. issue: ada temuan, hitungannya kembali ke 0. missed: minggu yang tidak dicek, tidak dihitung aman.
 * Beberapa cek aman di minggu yang sama menjadi satu baris. count: jumlah minggu aman sampai baris itu.
 * site.from: jumlah cek sebelum putaran sekarang, jadi round benar untuk cek sesudahnya.
 */
export function weeklyResults({ checks, from = 0 }) {
  const rows = [];
  let anchor = null;
  let week = 0;
  let count = 0;
  [...checks].sort(byDate).forEach((check, index) => {
    const { date } = check;
    const round = index >= from;
    if (index === from) { anchor = null; count = 0; }
    const now = anchor === null ? 0 : weekSince(anchor, date);
    for (let missed = week + 1; anchor !== null && missed < now; missed += 1) rows.push({ date: addDays(anchor, 7 * missed), state: "missed", count, round });
    if (problemsOf(check).length > 0) {
      count = 0;
      rows.push({ date, state: "issue", count, round, check });
    } else if (count > 0 && now === week) {
      Object.assign(rows.at(-1), { date, check });
      return;
    } else {
      count += 1;
      rows.push({ date, state: "done", count, round, check });
    }
    // Cek aman pertama setelah temuan menjadi patokan baru untuk minggu berikutnya.
    const restart = anchor === null || count <= 1;
    anchor = restart ? date : anchor;
    week = restart ? 0 : now;
  });
  return rows;
}

const roundOf = (site) => weeklyResults(site).filter((row) => row.round);

/** Jumlah minggu aman di putaran ini, 0 sampai 4. */
export const safeWeeks = (site) => Math.min(GOAL, roundOf(site).at(-1)?.count ?? 0);

export const isFinished = (site) => Boolean(site.stopped) || safeWeeks(site) === GOAL;

/** Status tempat untuk layar dan laporan: siteStatus, atau done kalau putarannya selesai. */
export const statusOf = (site, today) => (isFinished(site) ? "done" : siteStatus(site.checks, today));

/** Hari sampai cek berikutnya. Putaran baru yang belum dicek tidak dianggap terlambat. */
export function waitOf(site, today) {
  const wait = daysToCheck(site.checks, today);
  return wait !== null && roundOf(site).length === 0 ? Math.max(0, wait) : wait;
}

/** Pengguna memilih berhenti setelah selesai. Tempat dan hasilnya tetap ada. */
export const stopSite = (site, today) => ({ ...site, stopped: today });

/** Melanjutkan pantauan, atau memulainya lagi setelah berhenti. Hitungannya mulai dari 0, hasil lama tetap ada. */
export const startRound = (site) => ({ ...site, stopped: null, from: site.checks.length });

/** Temuan terakhir di putaran ini, kalau cek sesudahnya sudah aman. */
export function clearedIssue(site) {
  const rows = roundOf(site);
  return rows.at(-1)?.count > 0 ? rows.findLast((row) => row.state === "issue")?.check ?? null : null;
}

const URGENCY = ["risky", "due", "improving", "safe", "done"];

/** Tempat yang paling perlu perhatian ada di depan. Kalau statusnya sama, jadwal terdekat dulu. waiting: id yang belum terpasang, ditaruh terakhir. */
export function byUrgency(sites, today, waiting = []) {
  const order = (site) => (waiting.includes(site.id) ? URGENCY.length : URGENCY.indexOf(statusOf(site, today)));
  const wait = (site) => waitOf(site, today) ?? 0;
  return [...sites].sort((a, b) => order(a) - order(b) || wait(a) - wait(b));
}

/**
 * Empat minggu untuk gambar gelembung, tujuh gelembung kecil tiap minggu. filled: gelembung yang sudah terisi.
 * state tiap minggu: done (aman, dengan tanggalnya), issue (temuan terakhir), now (yang ditunggu), next (nanti).
 */
export function dayCycle(site, today) {
  const rows = roundOf(site);
  const count = safeWeeks(site);
  if (count === GOAL) {
    const weeks = rows.filter((row) => row.state === "done").slice(-GOAL).map(({ date }, index) => ({ week: index + 1, state: "done", today: false, date }));
    return { filled: 7 * GOAL, weeks };
  }
  const dates = count > 0 ? rows.filter((row) => row.state === "done").slice(-count).map((row) => row.date) : [];
  const isRisky = rows.at(-1)?.state === "issue";
  const closed = isRisky ? 1 : count;
  const wait = waitOf(site, today);
  const since = wait === null ? 0 : Math.min(6, Math.max(0, 6 - wait));
  const weeks = Array.from({ length: GOAL }, (_, index) => {
    const state = index < closed ? (isRisky ? "issue" : "done") : index === closed ? "now" : "next";
    return { week: index + 1, state, today: state === "now" && (wait === null || wait <= 0), ...(dates[index] ? { date: dates[index] } : {}) };
  });
  return { filled: 7 * closed + since, weeks };
}
