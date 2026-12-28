import { GUIDE_STEPS } from "../data/guide.js";
import { formatDay } from "./dates.js";

const stepName = (index, t) => t.panduan[GUIDE_STEPS[index].text].replace("|", " ");

/** Hasil satu Siaga Hujan dalam satu baris, misalnya "Ada masalah: kuras wadah terbuka dan alas pot". */
export function rainResult({ issues }, t) {
  if (issues === null) return t.pantau.siagaSelesai;
  if (issues.length === 0) return t.panduan.semuaAman;
  return `${t.panduan.masalah}: ${issues.map((index) => stepName(index, t).toLowerCase()).join("; ")}`;
}

/** Isi laporan Siaga Hujan hari ini untuk reportHtml: jawaban tiap langkah dan yang harus dikerjakan. */
export function rainReport({ date, issues = [] }, { t, fill, locale, language }) {
  const g = t.panduan;
  return {
    language,
    title: g.judulLaporan,
    subtitle: fill(t.laporan.dibuat, { tanggal: formatDay(date, locale, { dateStyle: "long" }) }),
    blocks: [{
      title: rainResult({ issues }, t).split(":")[0],
      head: [g.langkahKolom, t.pantau.hasil, g.tindakan],
      rows: GUIDE_STEPS.map(({ text }, index) => [stepName(index, t), issues.includes(index) ? g.masalah : g.aman, issues.includes(index) ? g[`t_${text}`] : "-"]),
      lines: [g.cekLagi],
    }],
    note: t.pantau.batas,
  };
}
