import { STATUS_KEYS } from "../data/sites.js";
import { addDays, formatDay, formatRange } from "./dates.js";
import { findingsText } from "./findings.js";
import { readNote } from "./rainNotes.js";
import { rainResult } from "./rainReport.js";
import { safeWeeks, statusOf, waitOf, weeklyResults } from "./rounds.js";
import { siteName } from "./sites.js";

/** Isi laporan Pantau Bebas Jentik untuk reportHtml. fromPlan berisi id tempat yang berasal dari rencana, waiting yang belum terpasang, rainNotes catatan Siaga Hujan. */
export function watchReport({ sites, fromPlan, waiting = [], rainNotes = [], today }, { t, fill, locale, language }) {
  const p = t.pantau;
  const date = (day) => formatDay(day, locale, { dateStyle: "long" });
  const name = (site) => siteName(sites, site, t);
  const result = (check) => (findingsText(check, t) || p.minggu_done).toLowerCase();

  const row = (site) => {
    const isLater = waiting.includes(site.id);
    const status = isLater ? "waiting" : statusOf(site, today);
    const last = [...site.checks].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
    const next = status === "done" ? (site.stopped ? fill(p.berhentiSejak, { tanggal: date(site.stopped) }) : p.selesai) : isLater ? p.setelahPasang : date(addDays(today, waitOf(site, today) ?? 0));
    return [
      fromPlan.includes(site.id) ? `${name(site)} (${p.dariRencana.toLowerCase()})` : name(site),
      isLater || status === "done" ? p[STATUS_KEYS[status].long] : `${p[STATUS_KEYS[status].long]}, ${fill(p.hitungan, { n: safeWeeks(site) })}`,
      last ? `${date(last.date)}, ${result(last)}` : p.belumAda,
      next,
    ];
  };
  const weekOf = ({ state, count, start, end }) => {
    if (state === "issue") return p.hitungUlang;
    const range = formatRange({ start, end }, locale);
    return state === "done" ? `${fill(p.minggu, { n: count })}, ${range}` : range;
  };
  const weeks = sites.flatMap((site) => weeklyResults(site).map((row) => [name(site), weekOf(row), row.check ? date(row.date) : "-", row.check ? result(row.check) : p.minggu_missed]));

  return {
    language,
    title: p.judulLaporan,
    subtitle: fill(t.laporan.dibuat, { tanggal: date(today) }),
    blocks: [
      { title: p.daftar, head: [p.namaTempat, t.paket.status, p.terakhir, p.berikut], rows: sites.map(row) },
      ...(weeks.length > 0 ? [{ title: p.tiapMinggu, head: [p.namaTempat, p.mingguKe, p.tanggal, p.hasil], rows: weeks, lines: [p.artiHitungan] }] : []),
      ...(rainNotes.length > 0 ? [{ title: p.catatanSiaga, rows: rainNotes.map(readNote).map((note) => [date(note.date), rainResult(note, t)]) }] : []),
    ],
    note: p.batas,
  };
}
