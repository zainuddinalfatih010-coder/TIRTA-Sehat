import { expect, test } from "vitest";
import { addDays, toDay } from "../../src/logic/dates.js";
import { calendarFile, nextCheck } from "../../src/logic/schedule.js";

const days = (start, rains) => rains.map((rain, index) => ({ date: addDays(start, index), rain }));

test("belum pernah cek berarti hari ini", () => {
  expect(nextCheck({ lastCheck: null, days: [], today: "2026-12-24" })).toMatchObject({ date: "2026-12-24", late: false });
});

test("hujan di bawah 20 mm tidak mengubah jadwal, cek diulang 7 hari kemudian", () => {
  const result = nextCheck({ lastCheck: "2026-12-24", days: days("2026-12-24", [5, 19, 0]), today: "2026-12-24" });
  expect(result).toEqual({ date: "2026-12-31", late: false, afterRain: false });
});

test("cek dimajukan ke sehari setelah rangkaian hujan 20 mm", () => {
  const result = nextCheck({ lastCheck: "2026-12-24", days: days("2026-12-24", [0, 25, 40, 3, 0]), today: "2026-12-24" });
  expect(result).toEqual({ date: "2026-12-27", late: false, afterRain: true });
});

test("hujan yang sudah lewat tetap dihitung sampai pengguna mengecek", () => {
  const rain = days("2026-12-24", [0, 30, 0, 0]);
  expect(nextCheck({ lastCheck: "2026-12-24", days: rain, today: "2026-12-27" })).toMatchObject({ date: "2026-12-27", late: true });
  expect(nextCheck({ lastCheck: "2026-12-26", days: rain, today: "2026-12-26" })).toMatchObject({ date: "2027-01-02", late: false });
});

test("tanggal memakai kalender pengguna, juga saat pergantian tahun", () => {
  expect(toDay(new Date(2026, 11, 31, 23, 59))).toBe("2026-12-31");
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
});

test("berkas kalender berisi satu acara sehari penuh", () => {
  const file = calendarFile({ title: "Cek jentik, SMA 1", note: "Bak; ember", date: "2026-12-31" });
  expect(file).toContain("DTSTART;VALUE=DATE:20261231");
  expect(file).toContain("DTEND;VALUE=DATE:20270101");
  expect(file).toContain("SUMMARY:Cek jentik\\, SMA 1");
});
