// Semua tanggal memakai teks "2026-12-30", supaya tidak bergeser karena zona waktu.

export function toDay(date) {
  const pad = (number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDays(day, count) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

/** Jumlah hari dari a ke b. Negatif kalau b lebih dulu. */
export function daysBetween(a, b) {
  return Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);
}

export function formatDay(day, locale, options) {
  return new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options }).format(new Date(`${day}T12:00:00Z`));
}

/** Rentang tanggal pendek tanpa tahun, misalnya "28 Des–2 Jan" atau "3–9 Jan". */
export function formatRange({ start, end }, locale) {
  const last = formatDay(end, locale, { day: "numeric", month: "short" });
  const first = start.slice(0, 7) === end.slice(0, 7) ? formatDay(start, locale, { day: "numeric" }) : formatDay(start, locale, { day: "numeric", month: "short" });
  return `${first}–${last}`;
}
