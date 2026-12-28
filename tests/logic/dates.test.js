import { expect, test } from "vitest";
import { addDays, formatRange, toDay } from "../../src/logic/dates.js";

test("tanggal memakai kalender pengguna, juga saat pergantian tahun", () => {
  expect(toDay(new Date(2026, 11, 31, 23, 59))).toBe("2026-12-31");
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
});

test("rentang tanggal pendek, juga saat bulan dan tahunnya berganti", () => {
  expect(formatRange({ start: "2026-12-28", end: "2027-01-02" }, "id-ID")).toBe("28 Des–2 Jan");
  expect(formatRange({ start: "2027-01-03", end: "2027-01-09" }, "id-ID")).toBe("3–9 Jan");
  expect(formatRange({ start: "2026-12-28", end: "2027-01-02" }, "en-GB")).toBe("28 Dec–2 Jan");
});
