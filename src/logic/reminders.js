import { problemsOf } from "./monitor.js";
import { byUrgency, isFinished, statusOf } from "./rounds.js";

/** Pengingat di dalam TIRTA, satu untuk tiap tempat. Berakhir sendiri setelah pantauannya selesai. */
export const hasReminder = (site) => site.remind === true && !isFinished(site);

/** Tempat berpengingat yang sudah waktunya dicek, yang paling mendesak di depan. Temuan diingatkan mulai besoknya. */
export function dueReminders(sites, waiting, today) {
  const isDue = (site) => {
    const status = statusOf(site, today);
    return status === "due" || (status === "risky" && !site.checks.some((check) => check.date === today && problemsOf(check).length > 0));
  };
  return byUrgency(sites.filter((site) => hasReminder(site) && !waiting.includes(site.id) && isDue(site)), today);
}
