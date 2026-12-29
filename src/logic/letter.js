import { SOLUTIONS } from "../data/solutions.js";
import { waterBalance } from "./balance.js";
import { installedIds } from "./jobs.js";
import { totalSize } from "./numbers.js";
import { hasSamplePrice, planIds } from "./plan.js";
import { solutionSize } from "./solutionNames.js";

export const READERS = ["sekolah", "rt", "lain"];
export const REQUESTS = ["izin", "dana"];

/** Baris salam. who: nama atau jabatan yang diketik pengguna kalau penerimanya "lain". */
export function greeting({ reader, who = "" }, { t, fill }) {
  const { salam } = t.usulan;
  if (reader !== "lain") return salam[reader];
  return who.trim() ? fill(salam.lain, { penerima: who.trim() }) : salam.kosong;
}

/** Usulan yang siap dikirim. reader dan who: untuk siapa. request: yang diminta. isSample: masih memakai lahan contoh. */
export function proposalLetter({ project, name, isSample, reader, who, request }, tools) {
  const { t, fill, number, litres } = tools;
  const u = t.usulan;
  const ids = planIds(project);
  const installed = installedIds(project);
  const { runoff, left, cost } = waterBalance(project, ids);
  const rupiah = (value) => `Rp${number(value)}`;
  const line = (id) => {
    const { price, count } = project.solutions[id];
    const done = installed.includes(id) ? `, ${t.kerja.terpasang.toLowerCase()}` : "";
    return `- ${t.solusi[SOLUTIONS[id].text]}: ${solutionSize(project, id, tools)}, ${rupiah(price * count)}${done}`;
  };
  const rest = waterBalance(project, ids.filter((id) => !installed.includes(id))).cost;
  const percent = runoff > 0 ? (1 - left / runoff) * 100 : 0;

  return [
    isSample && u.tandaContoh,
    greeting({ reader, who }, tools),
    fill(u.masalah, { nama: name, luas: number(totalSize(project.areas), 2), mm: number(project.rain.mm, 1), liter: litres(runoff) }),
    [u.rencana, ...ids.map(line)].join("\n"),
    [
      fill(hasSamplePrice(project, ids) ? u.biayaContoh : u.biaya, { n: rupiah(cost) }),
      installed.length > 0 && rest > 0 && fill(u.sisaBiaya, { n: rupiah(rest) }),
      fill(u.hasil, { persen: number(percent), liter: litres(left) }),
    ].filter(Boolean).join("\n"),
    u.minta[request],
    u.penutup,
  ].filter(Boolean).join("\n\n");
}

/** Membuka WhatsApp dengan teksnya. Kontaknya dipilih pengguna di sana. */
export const whatsAppLink = (text) => `https://wa.me/?text=${encodeURIComponent(text)}`;
