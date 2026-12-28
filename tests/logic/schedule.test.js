import { expect, test } from "vitest";
import { addDays, toDay } from "../../src/logic/dates.js";
import { calendarFile } from "../../src/logic/schedule.js";

test("tanggal memakai kalender pengguna, juga saat pergantian tahun", () => {
  expect(toDay(new Date(2026, 11, 31, 23, 59))).toBe("2026-12-31");
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
});

test("berkas kalender berisi acara sehari penuh yang berulang tiap minggu", () => {
  const file = calendarFile({ id: "sma-1", title: "Cek jentik, SMA 1", note: "Bak; ember", date: "2026-12-31" });
  expect(file).toContain("DTSTART;VALUE=DATE:20261231");
  expect(file).toContain("DTEND;VALUE=DATE:20270101");
  expect(file).toContain("RRULE:FREQ=WEEKLY");
  expect(file).toContain("UID:sma-1@tirta-sehat");
  expect(file).toContain("SUMMARY:Cek jentik\\, SMA 1");
});
