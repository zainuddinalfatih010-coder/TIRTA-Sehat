import { statusOf, waitOf } from "./rounds.js";

/** Ringkasan Pantau untuk Beranda, atau null kalau tidak ada yang dipantau. waiting: id yang belum terpasang. next: hari sampai cek terdekat. */
export function watchSummary(sites, waiting, today) {
  const places = sites.filter((site) => !waiting.includes(site.id));
  if (places.length === 0) return null;
  const count = (status) => places.filter((site) => statusOf(site, today) === status).length;
  const [risky, due] = [count("risky"), count("due")];
  const waits = places.filter((site) => statusOf(site, today) !== "done").map((site) => waitOf(site, today));
  return { risky, due, next: risky + due > 0 || waits.length === 0 ? null : Math.min(...waits) };
}

/** Satu baris pendek dan ikonnya, misalnya "2 tempat perlu dicek". */
export function watchLine({ risky, due, next }, { t, fill, locale }) {
  const b = t.beranda;
  if (risky > 0) return { status: "risky", text: due > 0 ? fill(b.rawanCek, { rawan: risky, cek: due }) : fill(b.rawan, { n: risky }) };
  if (due > 0) return { status: "due", text: fill(b.perluCek, { n: due }) };
  if (next === null) return { status: "done", text: b.pantauSelesai };
  return { status: "safe", text: fill(b.cekBerikutnya, { waktu: new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(next, "day") }) };
}
