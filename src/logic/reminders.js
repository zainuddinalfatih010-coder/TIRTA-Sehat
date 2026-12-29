import { byUrgency, isFinished, waitOf } from "./rounds.js";

/** Pengingat di dalam TIRTA, satu untuk tiap tempat. Berakhir sendiri setelah pantauannya selesai. */
export const hasReminder = (site) => site.remind === true && !isFinished(site);

/** Tempat berpengingat yang sudah waktunya dicek, yang paling mendesak di depan. Harinya sama dengan tanggal cek berikutnya di layar. */
export function dueReminders(sites, waiting, today) {
  const isDue = (site) => (waitOf(site, today) ?? 0) <= 0;
  return byUrgency(sites.filter((site) => hasReminder(site) && !waiting.includes(site.id) && isDue(site)), today);
}
