import { addDays } from "./dates.js";

/**
 * Isi berkas kalender (.ics): acara sehari penuh yang berulang setiap 7 hari.
 * id adalah id tempatnya, supaya pengingat dua tempat tidak saling menimpa.
 */
export function calendarFile({ id, title, note, date }) {
  const compact = (day) => day.replaceAll("-", "");
  const safe = (text) => text.replace(/[\\;,]/g, (char) => `\\${char}`).replace(/\r?\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TIRTA Sehat//ID",
    "BEGIN:VEVENT",
    `UID:${id}@tirta-sehat`,
    `DTSTAMP:${compact(date)}T000000Z`,
    `DTSTART;VALUE=DATE:${compact(date)}`,
    `DTEND;VALUE=DATE:${compact(addDays(date, 1))}`,
    "RRULE:FREQ=WEEKLY",
    `SUMMARY:${safe(title)}`,
    `DESCRIPTION:${safe(note)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
