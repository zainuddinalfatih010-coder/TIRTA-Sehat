import { FIELD_TEST } from "../data/fieldTest.js";
import { SOLUTIONS } from "../data/solutions.js";
import { SOURCES } from "../data/sources.js";
import { waterBalance } from "./balance.js";
import { formatDay, toDay } from "./dates.js";
import { runoffVolume } from "./formulas.js";
import { workList } from "./jobs.js";
import { zoneName } from "./land.js";
import { totalSize } from "./numbers.js";
import { hasRainSource, hasSamplePrice, planIds, reportChecks } from "./plan.js";
import { proofDetail } from "./proof.js";
import { packageName, solutionSize } from "./solutionNames.js";

/** Teks hujan beserta asalnya, misalnya "50 mm, skenario". */
export function rainText(rain, { t, fill, number }) {
  const mm = number(rain.mm, 1);
  if (rain.source) return `${fill(t.umum.hujanMm, { n: mm })}, ${rain.source}`;
  return fill(hasRainSource(rain) ? t.laporan.skenario : t.laporan.tanpaSumber, { mm });
}

/** Isi laporan proyek untuk reportHtml: isian, asumsi, hasil, sumber, dan batas penggunaannya. */
export function projectReport(project, name, hasReminder, tools) {
  const { t, fill, number, litres, coefficient, money, locale, language } = tools;
  const ids = planIds(project);
  const { runoff, left, cost, land, by } = waterBalance(project, ids);
  const { jobs, now } = workList(project);
  const { before, after } = project.proof;
  const day = (value) => formatDay(value, locale, { dateStyle: "long" });
  const measured = (entry) => (entry ? `${fill(t.bukti.menit, { n: number(entry.minutes, 1) })} (${proofDetail(entry, day, tools)})` : t.bukti.belum);
  const l = t.laporan;
  const litre = (volume) => fill(t.umum.liter, { n: litres(volume) });
  const sample = (text, isSample) => (isSample ? fill(l.contohNilai, { n: text }) : text);
  const amount = (id) => (id === "garden" ? `${number(project.solutions[id].count)} m²` : number(project.solutions[id].count));

  return {
    language,
    title: `${l.judulBerkas}: ${name}`,
    subtitle: fill(l.dibuat, { tanggal: formatDay(toDay(new Date()), locale, { dateStyle: "long" }) }),
    blocks: [
      { title: l.hasil, rows: [
        [l.rekomendasi, packageName(ids, t, true)],
        [l.awal, litre(runoff)],
        [l.tertangani, litre(runoff - left)],
        [l.akhir, litre(left)],
        [l.judul, `${number(runoff > 0 ? (1 - left / runoff) * 100 : 0)}%`],
        [t.solusi.biaya, sample(money(cost), hasSamplePrice(project, ids))],
        [t.solusi.lahan, `${number(land, 2)} m²`],
      ] },
      { title: t.kerja.judul, head: [l.solusi, l.jumlah, t.paket.status], rows: jobs.map(({ id, installed }) => [t.solusi[SOLUTIONS[id].text], solutionSize(project, id, tools), installed ? t.kerja.terpasang : t.kerja.belum]), lines: [`${fill(t.kerja.sekarang, { mm: number(project.rain.mm, 1) })}: ${litre(now)}`] },
      ...(before || after ? [{ title: t.bukti.judulLaporan, rows: [[t.bukti.sebelum, measured(before)], [t.bukti.sesudah, measured(after)]], lines: [t.bukti.catatan] }] : []),
      { title: l.masukan, rows: [[l.hujan, rainText(project.rain, tools)], [l.luas, `${number(totalSize(project.areas), 2)} m²`]] },
      { title: l.zona, head: [l.zona, l.luas, l.sumberC, l.awal], rows: project.areas.map((area) => [zoneName(project.areas, area, t), `${number(area.size, 2)} m²`, coefficient(area.c), litre(runoffVolume(project.rain.mm, [area]))]) },
      { title: l.solusi, head: [l.solusi, l.jumlah, l.tertangani, l.harga], rows: ids.map((id) => [t.solusi[SOLUTIONS[id].text], amount(id), litre(by[id]), money(project.solutions[id].price * project.solutions[id].count)]) },
      { title: l.asumsi, rows: [[l.serapan, fill(l.serapanIsi, { n: number(project.soil.rate, 1) })], [l.lama, fill(l.jam, { n: number(project.soil.hours, 2) })]] },
      { title: `${l.diukur}: ${l.uji}`, rows: [[l.ujiArti, `${FIELD_TEST.before} → ${FIELD_TEST.after} ${l.ujiSatuan}`], [l.paving, `${FIELD_TEST.paving} m²`], [l.pipa, l.pipaIsi]], lines: [`${l.ujiTitik}. ${l.terpisah}`] },
      { title: l.cek, rows: reportChecks(project, hasReminder).map(({ id, done, noLimit }) => [l[id], done ? l.beres : noLimit ? l.tanpaBatas : l.perlu]) },
      { title: l.pustaka, rows: SOURCES.map(({ use, title, url }) => [l[use], `${title}. ${url}`]) },
      { title: l.batasan, lines: [l.batasan1, l.batasan2, l.batasan3] },
    ],
    note: l.batas,
  };
}
