import { COMPARE_RAINS, SOLUTION_DEFAULTS } from "../data/projectDefaults.js";
import { isSample } from "../data/sample.js";
import { activeSolutions, waterBalance } from "./balance.js";

/** Solusi di rencana yang masih terpasang. Hasilnya null kalau belum ada paket yang dijadikan rencana. */
export function planIds(project) {
  const ids = activeSolutions(project).filter((id) => project.plan?.includes(id));
  return ids.length > 0 && project.areas.length > 0 ? ids : null;
}

/** Hujan 50 dan 100 mm adalah skenario. Hujan lain perlu sumber data. */
export const hasRainSource = (rain) => rain.source !== "" || COMPARE_RAINS.includes(rain.mm);

/** Harga masih angka contoh selama belum diganti pengguna. Di lahan contoh semua harganya contoh. */
export const hasSamplePrice = (project, ids) => (isSample(project) && !project.name) || ids.some((id) => project.solutions[id].price === SOLUTION_DEFAULTS[id].price);

/** Daftar pemeriksaan di Laporan. page adalah halaman untuk melengkapinya, noLimit berarti batasnya belum diisi. */
export function reportChecks(project, hasReminder) {
  const { cost, land } = waterBalance(project, planIds(project) ?? activeSolutions(project));
  const { budget, land: maxLand } = project.limits;
  const filled = project.areas.length > 0;
  return [
    { id: "cekLahan", done: filled, page: "lahan" },
    { id: "cekHujan", done: hasRainSource(project.rain), page: "lahan" },
    { id: "cekC", done: filled && project.areas.every(({ c }) => c >= 0 && c <= 1), page: "lahan" },
    { id: "cekBiaya", done: budget !== null && cost <= budget, noLimit: budget === null, page: "solusi" },
    { id: "cekLuas", done: maxLand !== null && land <= maxLand, noLimit: maxLand === null, page: "solusi" },
    { id: "cekJadwal", done: hasReminder, page: "pantau" },
  ];
}
