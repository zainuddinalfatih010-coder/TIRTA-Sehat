import { expect, test } from "vitest";
import { addDays } from "../../src/logic/dates.js";
import { statusReason } from "../../src/logic/findings.js";
import { dueReminders, hasReminder } from "../../src/logic/reminders.js";
import { answerStep, firstNotes, nextNotes } from "../../src/logic/rainNotes.js";
import { rainReport } from "../../src/logic/rainReport.js";
import { reportHtml } from "../../src/logic/reportFile.js";
import { byUrgency, checkedPlaces, dayCycle, isFinished, logCheck, safeWeeks, startRound, statusOf, stopSite, waitOf, weekState, weeklyResults } from "../../src/logic/rounds.js";
import { watchReport } from "../../src/logic/watchReport.js";
import { textTools } from "../../src/text/textTools.js";

const START = "2026-12-01";
const safe = (day) => ({ date: addDays(START, day), larvae: false, puddle: false });
const issue = (day) => ({ date: addDays(START, day), larvae: false, puddle: true });
const site = (...checks) => ({ id: "a", kind: "pot", name: "", checks });
const states = (place) => weeklyResults(place).map((row) => row.state);
const finished = site(safe(0), safe(7), safe(14), safe(21));

test("empat cek mingguan yang aman menyelesaikan pantauan", () => {
  expect([0, 1, 2, 3, 4].map((n) => safeWeeks(site(...finished.checks.slice(0, n))))).toEqual([0, 1, 2, 3, 4]);
  expect(statusOf(finished, addDays(START, 21))).toBe("done");
  expect(statusOf(finished, addDays(START, 90))).toBe("done");
});

test("batas minggu: hari ke-6 sampai ke-12 adalah minggu berikutnya, beberapa cek seminggu dihitung sekali", () => {
  expect([1, 5, 6, 7, 12].map((day) => safeWeeks(site(safe(0), safe(day))))).toEqual([1, 1, 2, 2, 2]);
  expect(states(site(safe(0), safe(12)))).toEqual(["done", "done"]);
  expect(states(site(safe(0), safe(13)))).toEqual(["done", "missed", "done"]);
  expect(safeWeeks(site(safe(0), safe(0), safe(1), safe(2), safe(3)))).toBe(1);
  // Selalu telat sehari tetap empat minggu.
  expect(safeWeeks(site(safe(0), safe(8), safe(16), safe(24)))).toBe(4);
});

test("minggu yang terlewat tidak dihitung aman", () => {
  const place = site(safe(0), safe(14), safe(21));
  expect(states(place)).toEqual(["done", "missed", "done", "done"]);
  expect(isFinished(place)).toBe(false);
  expect(isFinished(site(...place.checks, safe(28)))).toBe(true);
  expect(states(site(issue(0), safe(21)))).toEqual(["issue", "missed", "missed", "done"]);
});

test("temuan baru membuat hitungan mulai lagi, dan minggunya dihitung dari cek aman pertama", () => {
  const place = site(safe(0), safe(7), safe(14), issue(21));
  expect(safeWeeks(place)).toBe(0);
  expect(safeWeeks(site(...place.checks, safe(22)))).toBe(1);
  expect(safeWeeks(site(...place.checks, safe(22), safe(27)))).toBe(1);
  expect(safeWeeks(site(...place.checks, safe(22), safe(29), safe(36), safe(43)))).toBe(4);
  expect(safeWeeks(site(...finished.checks, issue(28)))).toBe(0);
});

test("berhenti, lalu dipantau lagi: hasil lama tetap ada dan hitungannya dari 0", () => {
  const stopped = stopSite(finished, addDays(START, 21));
  expect(statusOf(stopped, addDays(START, 200))).toBe("done");
  const again = startRound(stopped);
  expect(isFinished(again)).toBe(false);
  expect(safeWeeks(again)).toBe(0);
  expect(again.checks).toHaveLength(4);
  // Dibuka lagi sebulan kemudian: waktunya cek, bukan terlambat.
  expect(waitOf(again, addDays(START, 60))).toBe(0);
  const next = { ...again, checks: [...again.checks, safe(60)] };
  expect(safeWeeks(next)).toBe(1);
  expect(states(next)).toEqual(["done", "done", "done", "done", "done"]);
  // Dibuka lagi di hari yang sama juga langsung dihitung.
  expect(safeWeeks({ ...again, checks: [...again.checks, safe(21)] })).toBe(1);
});

test("gambar siklus mengikuti hitungan yang sama", () => {
  const view = (place, day) => { const { filled, weeks } = dayCycle(place, addDays(START, day)); return [filled, ...weeks.map((week) => week.state)]; };
  expect(view(site(), 0)).toEqual([0, "now", "next", "next", "next"]);
  // Minggu 2 baru menyala saat sudah waktunya, bukan langsung setelah Minggu 1 dicatat.
  expect(view(site(safe(0)), 0)).toEqual([7, "done", "next", "next", "next"]);
  expect(view(site(safe(0)), 3)).toEqual([9, "done", "next", "next", "next"]);
  expect(view(site(safe(0)), 6)).toEqual([12, "done", "now", "next", "next"]);
  expect(view(site(safe(0), issue(7)), 7)).toEqual([0, "issue", "next", "next", "next"]);
  expect(view(finished, 40)).toEqual([28, "done", "done", "done", "done"]);
  expect(dayCycle(finished, addDays(START, 40)).weeks[3].date).toBe(addDays(START, 21));
});

test("rentang tiap minggu cocok dengan hitungannya, dan bergeser kalau ceknya terlambat", () => {
  const ranges = (place, day) => dayCycle(place, addDays(START, day)).weeks.map(({ start, end }) => start && [start.slice(5), end.slice(5)].join(" "));
  expect(ranges(site(), 0)).toEqual([undefined, undefined, undefined, undefined]);
  expect(ranges(site(issue(0)), 0)).toEqual([undefined, undefined, undefined, undefined]);
  expect(ranges(site(safe(0)), 0)).toEqual(["12-01 12-06", "12-07 12-13", "12-14 12-20", "12-21 12-27"]);
  // Minggu kedua terlewat: yang ditunggu adalah minggu berjalan.
  expect(ranges(site(safe(0)), 15)).toEqual(["12-01 12-06", "12-14 12-20", "12-21 12-27", "12-28 01-03"]);
  expect(ranges(site(safe(0), safe(15)), 15)).toEqual(["12-01 12-06", "12-14 12-20", "12-21 12-27", "12-28 01-03"]);
  // Setiap hari di dalam rentang Minggu 2 menambah hitungan, sehari sebelumnya tidak.
  const { start, end } = weekState(site(safe(0)), START).next;
  expect([addDays(start, -1), start, end].map((date) => safeWeeks(site(safe(0), { ...safe(0), date })))).toEqual([1, 2, 2]);
});

test("cek berulang di hari yang sama hanya mengubah hasil, tidak menambah minggu", () => {
  let place = site();
  for (let count = 0; count < 5; count += 1) place = logCheck(place, safe(0));
  expect(place.checks).toHaveLength(1);
  expect(weekState(place, START)).toMatchObject({ count: 1, isLogged: true });
  const wrong = logCheck(place, issue(0));
  expect([wrong.checks.length, safeWeeks(wrong), statusOf(wrong, START)]).toEqual([1, 0, "risky"]);
});

test("temuan lalu aman di hari yang sama: Minggu 1 mulai hari itu, dan temuannya tetap tercatat", () => {
  const place = logCheck(logCheck(site(), issue(0)), safe(0));
  expect(states(place)).toEqual(["issue", "done"]);
  expect(weekState(place, START)).toMatchObject({ count: 1, isLogged: true });
  expect(statusOf(place, START)).toBe("improving");
});

test("temuan berulang tiap minggu: tetap di Minggu 1, Minggu 2 tidak menyala", () => {
  let place = site();
  for (const day of [0, 7, 14, 21]) {
    place = logCheck(place, issue(day));
    expect(safeWeeks(place)).toBe(0);
    expect(dayCycle(place, addDays(START, day)).weeks.map((week) => week.state)).toEqual(["issue", "next", "next", "next"]);
  }
});

test("empat minggu aman berturut-turut maju satu minggu tiap kali dicek", () => {
  let place = site();
  [0, 7, 14, 21].forEach((day, index) => {
    place = logCheck(logCheck(place, safe(day)), safe(day));
    expect(safeWeeks(place)).toBe(index + 1);
  });
  expect(isFinished(place)).toBe(true);
});

test("pengingat muncul saat waktunya, pindah setelah dicek, dan berakhir saat selesai", () => {
  const at = (place, day) => dueReminders([{ ...place, remind: true }], [], addDays(START, day)).length;
  expect([at(site(), 0), at(site(safe(0)), 0), at(site(safe(0)), 6), at(site(safe(0)), 7), at(site(safe(0), safe(7)), 7), at(site(safe(0), safe(7)), 14)]).toEqual([1, 0, 0, 1, 0, 1]);
  // Temuan diingatkan mulai besoknya.
  expect([at(site(issue(0)), 0), at(site(issue(0)), 1)]).toEqual([0, 1]);
  expect(dueReminders([site()], [], START)).toEqual([]);
  expect(dueReminders([{ ...site(), remind: true }], ["a"], START)).toEqual([]);
  expect(at(finished, 60)).toBe(0);
  expect(hasReminder(startRound(stopSite({ ...finished, remind: true }, START)))).toBe(false);
});

test("tempat yang sudah dicek minggu ini dihitung tanpa yang belum terpasang dan yang berhenti", () => {
  const sites = [{ ...site(safe(0)), id: "a" }, { ...site(), id: "b" }, { ...site(), id: "c" }, { ...site(safe(-9)), id: "d" }, { ...finished, id: "e", stopped: START }];
  expect(checkedPlaces(sites, ["c"], START)).toEqual({ done: 1, total: 3 });
});

test("tempat yang selesai tidak mendahului yang perlu dicek", () => {
  const sites = [{ ...finished, id: "selesai" }, { ...site(), id: "baru" }, { ...site(safe(60)), id: "aman" }];
  expect(byUrgency(sites, addDays(START, 60)).map(({ id }) => id)).toEqual(["baru", "aman", "selesai"]);
});

test("alasan tetap dicek mengikuti temuannya, di dua bahasa", () => {
  const larvae = { date: START, larvae: true, puddle: false };
  const reason = (place, language) => statusReason({ site: place, status: "improving", today: addDays(START, 7), ...textTools(language) });
  expect(reason(site(larvae, safe(7)), "id")).toMatch(/^Jentik sudah hilang\. Minggu 2 mulai 14 Des\./);
  expect(reason(site({ ...larvae, puddle: true }, safe(7)), "id")).toMatch(/^Sudah aman/);
  expect(reason(site(issue(0), safe(7)), "en")).toMatch(/^Now dry\. Week 2 starts 14 Dec\./);
  expect(reason(site(safe(7)), "id")).toBe("Minggu 1 sudah tercatat. Minggu 2 mulai 14 Des.");
});

test("jawaban Siaga Hujan tersimpan sebagai catatan bertanggal, dan bisa diubah", () => {
  const all = [0, 1, 2, 3];
  const day = (date, done, issues = []) => ({ date, done, issues });
  expect(answerStep(day(START, [0]), 1, false)).toEqual(day(START, [0, 1], [1]));
  expect(answerStep(day(START, all, [1, 3]), 1, true)).toMatchObject({ issues: [3] });
  expect(nextNotes([], day(START, [0, 1, 2]))).toEqual([]);
  expect(nextNotes([], day(START, all, [1]))).toEqual([{ date: START, issues: [1] }]);
  // Hari yang sama diganti, dimulai lagi tidak menghapusnya.
  expect(nextNotes([{ date: START, issues: [1] }], day(START, all))).toEqual([{ date: START, issues: [] }]);
  expect(nextNotes([{ date: START, issues: [1] }], day(START, []))).toEqual([{ date: START, issues: [1] }]);
  // Catatan versi lama hanya berisi tanggal.
  expect(nextNotes([START], day("2026-12-05", all))).toEqual([{ date: START, issues: null }, { date: "2026-12-05", issues: [] }]);
  expect([firstNotes(null), firstNotes(day(START, [0])), firstNotes({ date: START, done: all })]).toEqual([[], [], [{ date: START, issues: [] }]]);
});

test("laporan Siaga Hujan memuat jawaban tiap langkah dan yang harus dikerjakan", () => {
  const html = reportHtml(rainReport({ date: START, done: [0, 1, 2, 3], issues: [1] }, textTools("id")));
  for (const part of ["Hasil Siaga Hujan", "Kuras wadah terbuka dan alas pot", "Ada masalah", "Kuras semua wadah", "1 Desember 2026"]) expect(html).toContain(part);
  expect(html).not.toMatch(/undefined|null|NaN/);
  const watch = reportHtml(watchReport({ sites: [], fromPlan: [], rainNotes: [START, { date: "2026-12-05", issues: [3] }], today: START }, textTools("id")));
  for (const part of ["empat langkah selesai", "Ada masalah: cek tutup tangki dan kasa nyamuk"]) expect(watch).toContain(part);
});

test("laporan memuat hasil tiap minggu, Selesai, dan catatan Siaga Hujan, juga dari data lama", () => {
  const old = { id: "b", kind: "tank", name: "<Belakang>", checks: [{ date: START, larvae: true }] };
  const sites = [stopSite(finished, addDays(START, 21)), old, { ...site(safe(0), safe(14)), id: "c", kind: "well" }];
  for (const language of ["id", "en"]) {
    const html = reportHtml(watchReport({ sites, fromPlan: ["b"], rainNotes: [START], today: addDays(START, 22) }, textTools(language)));
    const parts = language === "id" ? ["Selesai, berhenti 22 Desember 2026", "Hasil tiap minggu", "tidak dicek", "2 dari 4 minggu aman", "Minggu 1, 1–6 Des", "Minggu 2, 14–20 Des", "Catatan Siaga Hujan", "ada jentik", "1 Desember 2026"] : ["Done, stopped 22 December 2026", "Weekly results", "not checked", "After-rain notes"];
    for (const part of [...parts, "&#60;Belakang&#62;"]) expect(html).toContain(part);
    expect(html).not.toMatch(/undefined|null|NaN/);
  }
  expect(reportHtml(watchReport({ sites: [], fromPlan: [], today: START }, textTools("id")))).not.toContain("Catatan Siaga Hujan");
});
