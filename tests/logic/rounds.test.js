import { expect, test } from "vitest";
import { addDays } from "../../src/logic/dates.js";
import { statusReason } from "../../src/logic/findings.js";
import { firstNotes, nextNotes } from "../../src/logic/rainNotes.js";
import { reportHtml } from "../../src/logic/reportFile.js";
import { byUrgency, dayCycle, isFinished, safeWeeks, startRound, statusOf, stopSite, waitOf, weeklyResults } from "../../src/logic/rounds.js";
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
  expect(view(site(safe(0)), 0)).toEqual([7, "done", "now", "next", "next"]);
  expect(view(site(safe(0)), 3)).toEqual([9, "done", "now", "next", "next"]);
  expect(view(site(safe(0), issue(7)), 7)).toEqual([7, "issue", "now", "next", "next"]);
  expect(view(finished, 40)).toEqual([28, "done", "done", "done", "done"]);
  expect(dayCycle(finished, addDays(START, 40)).weeks[3].date).toBe(addDays(START, 21));
  expect(dayCycle(site(safe(0)), addDays(START, 7)).weeks[1].today).toBe(true);
});

test("tempat yang selesai tidak mendahului yang perlu dicek", () => {
  const sites = [{ ...finished, id: "selesai" }, { ...site(), id: "baru" }, { ...site(safe(60)), id: "aman" }];
  expect(byUrgency(sites, addDays(START, 60)).map(({ id }) => id)).toEqual(["baru", "aman", "selesai"]);
});

test("alasan tetap dicek mengikuti temuannya, di dua bahasa", () => {
  const larvae = { date: START, larvae: true, puddle: false };
  const reason = (place, language) => statusReason({ site: place, status: "improving", ...textTools(language) });
  expect(reason(site(larvae, safe(7)), "id")).toMatch(/^Jentik sudah hilang, cek terus sampai 4 minggu aman/);
  expect(reason(site({ ...larvae, puddle: true }, safe(7)), "id")).toMatch(/^Sudah aman/);
  expect(reason(site(issue(0), safe(7)), "en")).toMatch(/^Now dry, keep checking until 4 safe weeks/);
  expect(reason(site(safe(0)), "id")).toBe("");
});

test("Siaga Hujan yang selesai menjadi catatan bertanggal", () => {
  const all = [0, 1, 2, 3];
  const day = (date, done) => ({ date, done });
  expect(nextNotes([], day(START, [0, 1, 2]), day(START, all))).toEqual([START]);
  expect(nextNotes([START], day(START, all), day(START, []))).toEqual([START]);
  expect(nextNotes([START], day(START, [0, 1, 2]), day(START, all))).toEqual([START]);
  expect(nextNotes([START], day(START, all), day(START, [0, 1, 3]))).toEqual([]);
  expect(nextNotes([START], day(START, all), day("2026-12-05", [0]))).toEqual([START]);
  expect(nextNotes([START], day("2026-12-05", [0, 1, 2]), day("2026-12-05", all))).toEqual([START, "2026-12-05"]);
  // Data versi lama hanya punya langkah terakhir.
  expect([firstNotes(null), firstNotes(day(START, [0])), firstNotes(day(START, all))]).toEqual([[], [], [START]]);
});

test("laporan memuat hasil tiap minggu, Selesai, dan catatan Siaga Hujan, juga dari data lama", () => {
  const old = { id: "b", kind: "tank", name: "<Belakang>", checks: [{ date: START, larvae: true }] };
  const sites = [stopSite(finished, addDays(START, 21)), old, { ...site(safe(0), safe(14)), id: "c", kind: "well" }];
  for (const language of ["id", "en"]) {
    const html = reportHtml(watchReport({ sites, fromPlan: ["b"], rainNotes: [START], today: addDays(START, 22) }, textTools(language)));
    const parts = language === "id" ? ["Selesai, berhenti 22 Desember 2026", "Hasil tiap minggu", "tidak dicek", "2 dari 4 minggu aman", "Catatan Siaga Hujan", "ada jentik", "1 Desember 2026"] : ["Done, stopped 22 December 2026", "Weekly results", "not checked", "After-rain notes"];
    for (const part of [...parts, "&#60;Belakang&#62;"]) expect(html).toContain(part);
    expect(html).not.toMatch(/undefined|null|NaN/);
  }
  expect(reportHtml(watchReport({ sites: [], fromPlan: [], today: START }, textTools("id")))).not.toContain("Catatan Siaga Hujan");
});
