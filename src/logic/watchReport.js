import { formatDay, addDays } from "./dates.js";
import { problemsOf, siteStatus } from "./monitor.js";
import { siteName } from "./sites.js";
import { STATUS_KEYS } from "../data/sites.js";

/** Isi laporan Pantau Bebas Jentik untuk reportHtml. */
export function watchReport(sites, today, { t, fill, locale, language }) {
  const date = (day) => formatDay(day, locale, { dateStyle: "long" });
  const row = (site) => {
    const last = [...site.checks].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
    return [
      siteName(sites, site, t),
      t.pantau[STATUS_KEYS[siteStatus(site.checks, today)].long],
      last ? `${date(last.date)}, ${problemsOf(last).length > 0 ? t.pantau.minggu_issue : t.pantau.minggu_done}` : t.pantau.belumAda,
      last ? date(addDays(last.date, 7)) : date(today),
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
