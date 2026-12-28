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

/** Rentang hari untuk minggu ke-n sejak hari patokan, cocok dengan weekSince. */
const weekRange = (anchor, week) => ({ start: week === 0 ? anchor : addDays(anchor, 7 * week - 1), end: addDays(anchor, 7 * week + 5) });

/**
 * Hasil tiap minggu, dari yang terlama. Setiap baris: { date, state, count, round, check, start, end }.
 * start dan end adalah rentang minggunya. Temuan tidak punya rentang, karena minggunya mulai lagi setelah aman.
 * done: aman. issue: ada temuan, hitungannya kembali ke 0. missed: minggu yang tidak dicek, tidak dihitung aman.
 * Beberapa cek aman di minggu yang sama menjadi satu baris. count: jumlah minggu aman sampai baris itu.
 * site.from: jumlah cek sebelum putaran sekarang, jadi round benar untuk cek sesudahnya.
 */
export const weeklyResults = (site) => timeline(site).rows;

function timeline({ checks, from = 0 }) {
  const rows = [];
  let anchor = null;
  let week = 0;
  let count = 0;
  [...checks].sort(byDate).forEach((check, index) => {
    const { date } = check;
    const round = index >= from;
    if (index === from) { anchor = null; count = 0; }
    const now = anchor === null ? 0 : weekSince(anchor, date);
    for (let missed = week + 1; anchor !== null && missed < now; missed += 1) rows.push({ date: addDays(anchor, 7 * missed), state: "missed", count, round, ...weekRange(anchor, missed) });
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
    if (count > 0) Object.assign(rows.at(-1), weekRange(anchor, week));
  });
  return { rows, anchor, week };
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

/** Pengguna memilih berhenti setelah selesai, jadi pengingatnya ikut mati. Tempat dan hasilnya tetap ada. */
export const stopSite = (site, today) => ({ ...site, stopped: today, remind: false });

/** Melanjutkan pantauan, atau memulainya lagi setelah berhenti. Hitungannya mulai dari 0, hasil lama tetap ada. */
export const startRound = (site) => ({ ...site, stopped: null, from: site.checks.length });

/** Temuan terakhir di putaran ini, kalau cek sesudahnya sudah aman. */
export function clearedIssue(site) {
  const rows = roundOf(site);
  return rows.at(-1)?.count > 0 ? rows.findLast((row) => row.state === "issue")?.check ?? null : null;
}

/**
 * Minggu yang sedang berjalan. count: minggu aman sejauh ini. isLogged: minggu ini sudah tercatat, jadi cek lagi hanya mengubah hasilnya.
 * next: rentang minggu berikutnya yang ditunggu, null kalau hitungannya belum mulai atau sudah selesai. Minggu yang terlewat dilompati.
 */
export function weekState(site, today) {
  const count = safeWeeks(site);
  if (count === 0 || count === GOAL) return { count, isLogged: false, next: null };
  const { anchor, week } = timeline(site);
  const now = weekSince(anchor, today);
  return { count, isLogged: now <= week, next: weekRange(anchor, Math.max(week + 1, now)) };
}

/** Mencatat hasil cek. Hasil di hari yang sama yang tadinya aman diganti, bukan ditambah. Temuan tetap disimpan sebagai riwayat. */
export function logCheck(site, check) {
  const last = roundOf(site).at(-1);
  const isChange = last?.state === "done" && last.date === check.date;
  return { ...site, checks: isChange ? site.checks.map((other) => (other === last.check ? check : other)) : [...site.checks, check] };
}

/** Tempat yang sudah dicek dalam 7 hari ini, dari semua yang masih dipantau. */
export function checkedPlaces(sites, waiting, today) {
  const places = sites.filter((site) => !waiting.includes(site.id) && !site.stopped);
  return { done: places.filter((site) => (daysToCheck(site.checks, today) ?? 0) > 0).length, total: places.length };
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
 * state tiap minggu: done (aman), issue (temuan terakhir, hitungannya mulai lagi), now (sudah waktunya dicek), next (belum waktunya).
 * start dan end hanya ada kalau hitungannya sudah mulai.
 */
export function dayCycle(site, today) {
  const { count, isLogged, next } = weekState(site, today);
  const rows = roundOf(site);
  const safe = count > 0 ? rows.filter((row) => row.state === "done").slice(-count) : [];
  const isRisky = rows.at(-1)?.state === "issue";
  const weeks = Array.from({ length: GOAL }, (_, index) => {
    const week = index + 1;
    if (safe[index]) return { week, state: "done", date: safe[index].date, start: safe[index].start, end: safe[index].end };
    const later = 7 * (index - count);
    const range = next ? { start: addDays(next.start, later), end: addDays(next.end, later) } : {};
    const isCurrent = index === count && !isLogged;
    return { week, state: isCurrent ? (isRisky ? "issue" : "now") : "next", ...range };
  });
  const wait = waitOf(site, today);
  const since = count === 0 || count === GOAL ? 0 : Math.min(6, Math.max(0, 6 - wait));
  return { filled: 7 * count + since, weeks };
}
