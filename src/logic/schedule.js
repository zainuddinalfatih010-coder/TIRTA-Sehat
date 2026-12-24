import { addDays } from "./dates.js";

export const CHECK_RAIN = 20;
const WEEK = 7;

/** Hari terakhir dari setiap rangkaian hujan minimal 20 mm per hari. */
function rainSpellEnds(days) {
  return days.filter((day, index) => day.rain >= CHECK_RAIN && !(days[index + 1]?.rain >= CHECK_RAIN)).map((day) => day.date);
}

/**
 * Tanggal cek berikutnya: 7 hari setelah cek terakhir, atau sehari setelah hujan
 * minimal 20 mm reda, mana yang lebih dulu. Belum pernah cek berarti hari ini.
 */
export function nextCheck({ lastCheck, days, today }) {
  if (!lastCheck) return { date: today, late: false, afterRain: false };
  const weekly = addDays(lastCheck, WEEK);
  const afterRain = rainSpellEnds(days)
    .filter((date) => date >= lastCheck)
    .map((date) => addDays(date, 1))[0];
  const due = afterRain && afterRain < weekly ? afterRain : weekly;
  return { date: due < today ? today : due, late: due < today, afterRain: due === afterRain };
}

/** Isi berkas kalender (.ics) untuk satu acara sehari penuh. */
export function calendarFile({ title, note, date }) {
  const compact = (day) => day.replaceAll("-", "");
  const safe = (text) => text.replace(/[\\;,]/g, (char) => `\\${char}`).replace(/\r?\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TIRTA Sehat//ID",
    "BEGIN:VEVENT",
    `UID:tirta-${compact(date)}@tirta-sehat`,
    `DTSTAMP:${compact(date)}T000000Z`,
    `DTSTART;VALUE=DATE:${compact(date)}`,
    `DTEND;VALUE=DATE:${compact(addDays(date, 1))}`,
    `SUMMARY:${safe(title)}`,
    `DESCRIPTION:${safe(note)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
