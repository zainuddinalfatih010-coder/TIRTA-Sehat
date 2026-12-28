import { COMPARE_RAINS } from "../data/projectDefaults.js";
import { GROUND_PER_WELL, MAX_BIOPORES, MAX_TANKS } from "../data/solutions.js";
import { SURFACES } from "../data/surfaces.js";
import { activeSolutions, waterBalance } from "./balance.js";
import { totalSize } from "./numbers.js";

/** Paket a mengalahkan b kalau biaya, lahan, dan sisa airnya tidak ada yang lebih besar, dan minimal satu lebih kecil. */
export function dominates(a, b) {
  const keys = ["cost", "land", "left"];
  return keys.every((key) => a[key] <= b[key]) && keys.some((key) => a[key] < b[key]);
}

/** Semua gabungan solusi. Empat solusi menghasilkan paling banyak 15 paket. */
function combinations(ids) {
  return ids.reduce((sets, id) => [...sets, ...sets.map((set) => [...set, id])], [[]]).filter((set) => set.length > 0);
}

const isOver = (value, limit) => limit !== null && value > limit;

/**
 * Semua paket pada satu hujan, dari sisa air paling sedikit.
 * over: batas yang dilewati ("budget", "land", atau null).
 * worth: layak dipilih, artinya di dalam batas dan tidak dikalahkan paket lain yang juga di dalam batas.
 */
export function listPackages(project, rain) {
  const { budget, land: maxLand } = project.limits;
  const all = combinations(activeSolutions(project)).map((ids) => {
    const { cost, land, left, runoff } = waterBalance(project, ids, rain);
    const leftAt = Object.fromEntries(COMPARE_RAINS.map((mm) => [mm, waterBalance(project, ids, mm).left]));
    const over = isOver(cost, budget) ? "budget" : isOver(land, maxLand) ? "land" : null;
    return { id: ids.join("+"), ids, cost, land, left, runoff, leftAt, over };
  });
  const allowed = all.filter((pack) => !pack.over);
  return all
    .map((pack) => ({ ...pack, worth: !pack.over && !allowed.some((other) => dominates(other, pack)) }))
    .sort((a, b) => a.left - b.left || a.cost - b.cost || a.land - b.land);
}

/** Paket yang layak saja, beserta jumlah paket yang disaring. */
export function comparePackages(project, rain) {
  const all = listPackages(project, rain);
  const packages = all.filter((pack) => pack.worth);
  const overLimit = all.filter((pack) => pack.over).length;
  return { packages, overLimit, dominated: all.length - overLimit - packages.length };
}

/** Tiga paket untuk gelembung besar: yang terpilih, lalu dua paket layak yang biayanya paling berjauhan. */
export function mainPackages(packages, chosen) {
  const others = packages.filter((pack) => pack.worth && pack.id !== chosen.id);
  const gap = (...packs) => Math.min(...packs.flatMap((a, i) => packs.slice(i + 1).map((b) => Math.abs(a.cost - b.cost))));
  let best = others.slice(0, 1);
  for (const [index, a] of others.entries()) {
    for (const b of others.slice(index + 1)) {
      if (best.length < 2 || gap(chosen, a, b) > gap(chosen, ...best)) best = [a, b];
    }
  }
  return [chosen, ...best].sort((a, b) => a.cost - b.cost);
}

const sizeOf = (areas, test) => totalSize(areas.filter((area) => test(SURFACES[area.surface])));

/** Jumlah terbanyak tiap solusi yang muat di lahan ini. */
export function solutionLimits(areas) {
  const ground = sizeOf(areas, (surface) => surface.ground);
  return {
    tank: areas.some((area) => area.surface === "roof") ? MAX_TANKS : 0,
    well: Math.floor(ground / GROUND_PER_WELL),
    garden: Math.floor(sizeOf(areas, (surface) => surface.open)),
    biopore: Math.min(MAX_BIOPORES, Math.floor(ground)),
  };
}

/** Peringatan untuk semua solusi yang dipilih. Kalimatnya ditulis di text/, di sini hanya kodenya. */
export function solutionWarnings(project) {
  const most = solutionLimits(project.areas);
  const { cost, land } = waterBalance(project);
  const { budget, land: maxLand } = project.limits;
  return [
    ...activeSolutions(project)
      .filter((id) => project.solutions[id].count > most[id])
      .map((id) => ({ code: most[id] === 0 ? "noPlace" : "tooMany", id, max: most[id] })),
    ...(isOver(cost, budget) ? [{ code: "overBudget", by: cost - budget }] : []),
    ...(isOver(land, maxLand) ? [{ code: "overLand", by: land - maxLand }] : []),
  ];
}
