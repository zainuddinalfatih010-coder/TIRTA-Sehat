import { expect, test } from "vitest";
import { byUrgency, dayCycle, daysToCheck, fourWeeks, siteStatus } from "../../src/logic/monitor.js";

// 27 Desember 2026 adalah hari Minggu, jadi minggunya mulai Senin 21 Desember.
const today = "2026-12-27";
const safe = (date) => ({ date, larvae: false, puddle: false });
const issue = (date) => ({ date, larvae: true, puddle: false });
const states = (checks) => fourWeeks(checks, today).map((week) => week.state);

test("M4 adalah minggu ini, dan setiap minggu mulai hari Senin", () => {
  const weeks = fourWeeks([], today);
  expect(weeks.map((week) => week.label)).toEqual(["M1", "M2", "M3", "M4"]);
  expect(weeks[0]).toMatchObject({ start: "2026-11-30", end: "2026-12-06" });
  expect(weeks[3]).toMatchObject({ start: "2026-12-21", end: "2026-12-27" });
  expect(fourWeeks([], "2026-12-28")[3]).toMatchObject({ start: "2026-12-28", end: "2027-01-03" });
});

test("minggu yang terlewat tetap kosong", () => {
  expect(states([safe("2026-12-01"), issue("2026-12-20"), safe("2026-12-21")])).toEqual(["safe", "empty", "issue", "safe"]);
});

test("hasil terakhir di satu minggu yang dipakai, urutan data tidak berpengaruh", () => {
  expect(states([safe("2026-12-25"), issue("2026-12-22")])[3]).toBe("safe");
});

test("empat status lokasi", () => {
  expect(siteStatus([], today)).toBe("due");
  expect(siteStatus([safe("2026-12-21")], today)).toBe("safe");
  expect(siteStatus([safe("2026-12-20")], today)).toBe("due");
  expect(siteStatus([issue("2026-12-14"), safe("2026-12-22")], today)).toBe("improving");
  expect(siteStatus([issue("2026-11-20"), safe("2026-12-22")], today)).toBe("safe");
  expect(siteStatus([safe("2026-12-20"), issue("2026-12-26")], today)).toBe("risky");
});

test("masalah yang belum dicek ulang tetap Rawan walaupun sudah lewat 7 hari", () => {
  expect(siteStatus([issue("2026-12-01")], today)).toBe("risky");
  expect(siteStatus([{ ...safe("2026-12-26"), lid: false }], today)).toBe("risky");
});

const on = (date, larvae = false) => ({ date, larvae });

test("cek pertama langsung menutup Minggu 1, lalu menunggu Minggu 2", () => {
  expect(dayCycle([], "2026-12-27").weeks.map((week) => week.state)).toEqual(["now", "next", "next", "next"]);
  const cycle = dayCycle([on("2026-12-27")], "2026-12-27");
  expect(cycle.filled).toBe(7);
  expect(cycle.weeks.map((week) => week.state)).toEqual(["done", "now", "next", "next"]);
});

test("siklus mencatat jentik, minggu yang terlewat, dan mulai lagi setelah 28 hari", () => {
  const checks = [on("2026-12-01"), on("2026-12-15", true)];
  expect(dayCycle(checks, "2026-12-20").weeks.map((week) => week.state)).toEqual(["done", "missed", "issue", "now"]);
  const next = dayCycle(checks, "2026-12-24");
  expect(next.filled).toBe(1);
  expect(next.weeks.map((week) => week.state)).toEqual(["now", "next", "next", "next"]);
});

test("hari ke cek berikutnya dan urutan yang paling perlu perhatian", () => {
  const today = "2026-12-27";
  expect([[], [on("2026-12-27")], [on("2026-12-20")], [on("2026-12-15")]].map((checks) => daysToCheck(checks, today))).toEqual([null, 7, 0, -5]);
  const sites = [{ id: "aman", checks: [on("2026-12-26")] }, { id: "cek", checks: [] }, { id: "rawan", checks: [on("2026-12-26", true)] }, { id: "telat", checks: [on("2026-12-10")] }];
  expect(byUrgency(sites, today).map((site) => site.id)).toEqual(["rawan", "telat", "cek", "aman"]);
});
