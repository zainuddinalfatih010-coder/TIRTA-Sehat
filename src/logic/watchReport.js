import { formatDay, addDays } from "./dates.js";
import { findingsText } from "./findings.js";
import { siteStatus } from "./monitor.js";
import { siteName } from "./sites.js";
import { STATUS_KEYS } from "../data/sites.js";

/** Isi laporan Pantau Bebas Jentik untuk reportHtml. fromPlan berisi id tempat yang berasal dari rencana, waiting yang belum terpasang. */
export function watchReport(sites, fromPlan, today, { t, fill, locale, language }, waiting = []) {
  const date = (day) => formatDay(day, locale, { dateStyle: "long" });
  const row = (site) => {
    const isLater = waiting.includes(site.id);
    const last = [...site.checks].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
    return [
      fromPlan.includes(site.id) ? `${siteName(sites, site, t)} (${t.pantau.dariRencana.toLowerCase()})` : siteName(sites, site, t),
      t.pantau[STATUS_KEYS[isLater ? "waiting" : siteStatus(site.checks, today)].long],
      last ? `${date(last.date)}, ${(findingsText(last, t) || t.pantau.minggu_done).toLowerCase()}` : t.pantau.belumAda,
      isLater ? t.pantau.setelahPasang : last ? date(addDays(last.date, 7)) : date(today),
    ];
  };
  return {
    language,
    title: t.pantau.judulLaporan,
    subtitle: fill(t.laporan.dibuat, { tanggal: date(today) }),
    blocks: [{ title: t.pantau.daftar, head: [t.pantau.namaTempat, t.paket.status, t.pantau.terakhir, t.pantau.berikut], rows: sites.map(row) }],
    note: t.pantau.batas,
  };
}
