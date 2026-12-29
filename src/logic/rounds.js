import { addDays, daysBetween } from "./dates.js";
import { daysToCheck, problemsOf, siteStatus } from "./monitor.js";

/** Satu putaran pantauan selesai setelah empat minggu aman. */
export const GOAL = 4;

const byDate = (a, b) => a.date.localeCompare(b.date);

/**
 * Minggu ke berapa sejak cek pertama, mulai dari 1. Cek boleh sehari lebih awal dari jadwal 7 hari,
 * jadi hari ke-6 sampai ke-12 adalah Minggu 2.
 */
const weekOf = (anchor, day) => Math.floor((daysBetween(anchor, day) + 1) / 7) + 1;

/** Rentang hari Minggu ke-n, cocok dengan weekOf. */
const weekRange = (anchor, week) => ({ start: week === 1 ? anchor : addDays(anchor, 7 * week - 8), end: addDays(anchor, 7 * week - 2) });

/**
 * Hasil tiap minggu, dari yang terlama. Setiap baris: { date, state, week, count, round, check, start, end }.
 * week: nomor minggu sejak cek pertama di putaran itu. Nomornya terus berjalan, juga kalau ada temuan.
 * count: jumlah minggu aman sampai baris itu, terpisah dari nomor minggunya. Temuan mengembalikannya ke 0.
 * state: done (aman), issue (ada temuan), missed (minggu yang tidak dicek, tidak dihitung aman).
 * Beberapa cek aman di minggu yang sama menjadi satu baris. Temuan lalu aman di minggu yang sama tetap dua baris.
 * site.from: jumlah cek sebelum putaran sekarang, jadi round benar untuk cek sesudahnya.
 */
export const weeklyResults = (site) => timeline(site).rows;

function timeline({ checks, from = 0 }) {
  const rows = [];
  let anchor = null;
  let count = 0;
  [...checks].sort(byDate).forEach((check, index) => {
    const { date } = check;
    const round = index >= from;
    if (index === from) { anchor = null; count = 0; }
    const last = anchor === null ? null : rows.at(-1);
    anchor ??= date;
    const week = weekOf(anchor, date);
    for (let missed = (last?.week ?? week) + 1; missed < week; missed += 1) rows.push({ date: addDays(anchor, 7 * missed - 7), state: "missed", week: missed, count, round, ...weekRange(anchor, missed) });
    const isSafe = problemsOf(check).length === 0;
    if (isSafe && last?.state === "done" && last.week === week) {
      Object.assign(last, { date, check });
      return;
    }
    count = isSafe ? count + 1 : 0;
    rows.push({ date, state: isSafe ? "done" : "issue", week, count, round, check, ...weekRange(anchor, week) });
  });
  return { rows, anchor };
}

const roundOf = (site) => weeklyResults(site).filter((row) => row.round);

/** Jumlah minggu aman di putaran ini, 0 sampai 4. */
export const safeWeeks = (site) => Math.min(GOAL, roundOf(site).at(-1)?.count ?? 0);

export const isFinished = (site) => Boolean(site.stopped) || safeWeeks(site) === GOAL;

/** Status tempat untuk layar dan laporan: siteStatus, atau done kalau putarannya selesai. */
export const statusOf = (site, today) => (isFinished(site) ? "done" : siteStatus(site.checks, today));

/**
 * Hari sampai cek berikutnya, yaitu hari pertama minggu berikutnya. Semua tanggal cek di layar, pengingat, dan laporan memakai ini.
 * 0: sudah waktunya. Negatif: lewat lebih dari 7 hari sejak cek terakhir. null: belum pernah dicek.
 */
export function waitOf(site, today) {
  const late = daysToCheck(site.checks, today);
  const last = roundOf(site).at(-1);
  // Putaran baru yang belum dicek tidak dianggap terlambat.
  if (late === null || !last) return late === null ? null : Math.max(0, late);
  return late < 0 ? late : Math.max(0, daysBetween(today, addDays(last.end, 1)));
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
 * Minggu yang sedang berjalan. count: minggu aman sejauh ini. week: nomor minggu yang terakhir dicatat, 0 kalau belum ada.
 * isLogged: minggu ini sudah tercatat aman, jadi cek lagi hanya mengubah hasilnya.
 * next: { week, start, end } minggu berikutnya yang ditunggu, null kalau belum mulai atau sudah selesai. Minggu yang terlewat dilompati.
 */
export function weekState(site, today) {
  const count = safeWeeks(site);
  const last = roundOf(site).at(-1);
  if (!last || count === GOAL) return { count, week: last?.week ?? 0, isLogged: false, next: null };
  const { anchor } = timeline(site);
  const now = weekOf(anchor, today);
  const week = Math.max(last.week + 1, now);
  return { count, week: last.week, isLogged: last.state === "done" && now <= last.week, next: { week, ...weekRange(anchor, week) } };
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
 * Empat minggu untuk gambar gelembung, dengan nomor aslinya. Kalau perlu lebih dari empat minggu, yang tampil empat minggu terakhir
 * sampai cek berikutnya, misalnya Minggu 2 sampai 5.
 * state tiap minggu: done (aman), issue (hasil terakhirnya temuan), missed (tidak dicek), now (sudah waktunya dicek), next (belum waktunya).
 * filled: gelembung yang terisi dari 22. Tanda minggu ada di hari pertamanya, lalu enam gelembung hari menuju minggu berikutnya.
 */
export function dayCycle(site, today) {
  const { week: last, next } = weekState(site, today);
  const rows = roundOf(site);
  if (rows.length === 0) return { filled: 0, weeks: Array.from({ length: GOAL }, (_, index) => ({ week: index + 1, state: index === 0 ? "now" : "next" })) };
  const first = Math.max(1, (next?.week ?? last) - GOAL + 1);
  const { anchor } = timeline(site);
  const isTime = next !== null && next.start <= today;
  const stateOf = (week) => {
    const row = rows.findLast((other) => other.week === week);
    if (row) return row.state;
    if (next === null || week > next.week) return "next";
    if (week < next.week) return "missed";
    return isTime ? "now" : "next";
  };
  const weeks = Array.from({ length: GOAL }, (_, index) => ({ week: first + index, state: stateOf(first + index), ...weekRange(anchor, first + index) }));
  const marker = (week) => 7 * (week - first) + 1;
  if (next === null) return { filled: marker(last), weeks };
  // Berhenti tepat sebelum tanda minggu yang belum dicek.
  return { filled: Math.min(marker(next.week) - 1, marker(next.week - 1) + Math.max(0, daysBetween(weekRange(anchor, next.week - 1).start, today))), weeks };
}
