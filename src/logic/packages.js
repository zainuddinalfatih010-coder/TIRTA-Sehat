import { SURFACES } from "../data/surfaces.js";
import { GROUND_PER_WELL, MAX_BIOPORES, MAX_TANKS, SOLUTIONS, SOLUTION_IDS } from "../data/solutions.js";
import { totalWater } from "./water.js";

const TARGETS = [
  { id: "saver", share: 0.5 },
  { id: "balanced", share: 0.8 },
  { id: "driest", share: 1 },
];

const sizeOf = (areas, test) => areas.filter((area) => test(SURFACES[area.surface])).reduce((sum, area) => sum + area.size, 0);

/** Jumlah terbanyak tiap solusi yang muat di halaman ini. */
export function solutionLimits(areas) {
  const ground = sizeOf(areas, (surface) => surface.ground);
  return {
    tank: areas.some((area) => area.surface === "roof") ? MAX_TANKS : 0,
    well: Math.floor(ground / GROUND_PER_WELL),
    garden: Math.floor(sizeOf(areas, (surface) => surface.open)),
    biopore: Math.min(MAX_BIOPORES, Math.floor(ground)),
  };
}

/** Menurunkan jumlah yang melebihi batas, misalnya setelah sebuah area dihapus. */
export function fitCounts(counts, areas) {
  const limits = solutionLimits(areas);
  return Object.fromEntries(SOLUTION_IDS.map((id) => [id, Math.min(counts[id], limits[id])]));
}

export function priceOf(id, prices) {
  return prices[id] ?? SOLUTIONS[id].price;
}

export function packageCost(counts, prices) {
  return SOLUTION_IDS.reduce((sum, id) => sum + counts[id] * priceOf(id, prices), 0);
}

/** Lebih baik kalau mencapai target dengan harga lebih murah, atau paling banyak menahan saat target tidak tercapai. */
function isBetter(next, best, goal) {
  if (!best) return true;
  const nextReaches = next.held >= goal;
  const bestReaches = best.held >= goal;
  if (nextReaches !== bestReaches) return nextReaches;
  if (nextReaches || Math.abs(next.held - best.held) < 0.001) return next.cost < best.cost;
  return next.held > best.held;
}

/** Mencoba semua susunan solusi yang muat, lalu memilih satu untuk tiap target. */
export function suggestPackages(areas, rain, prices) {
  const total = totalWater(areas, rain);
  if (total === 0) return [];
  const roofWater = totalWater(areas.filter((area) => area.surface === "roof"), rain);
  const limits = solutionLimits(areas);
  const max = Object.fromEntries(SOLUTION_IDS.map((id) => [id, Math.min(limits[id], SOLUTIONS[id].autoMax)]));
  const price = Object.fromEntries(SOLUTION_IDS.map((id) => [id, priceOf(id, prices)]));
  max.tank = Math.min(max.tank, Math.ceil(roofWater / SOLUTIONS.tank.room));

  const best = {};
  for (let tank = 0; tank <= max.tank; tank++) {
    const tankHeld = Math.min(tank * SOLUTIONS.tank.room, roofWater);
    for (let well = 0; well <= max.well; well++) {
      for (let garden = 0; garden <= max.garden; garden++) {
        for (let biopore = 0; biopore <= max.biopore; biopore += 5) {
          const room = well * SOLUTIONS.well.room + garden * SOLUTIONS.garden.room + biopore * SOLUTIONS.biopore.room;
          const held = tankHeld + Math.min(room, total - tankHeld);
          const cost = tank * price.tank + well * price.well + garden * price.garden + biopore * price.biopore;
          for (const target of TARGETS) {
            // Toleransi kecil supaya pembulatan komputer tidak menggagalkan target 100%.
            if (isBetter({ held, cost }, best[target.id], target.share * total - 0.001)) {
              best[target.id] = { held, cost, counts: { tank, well, garden, biopore } };
            }
          }
        }
      }
    }
  }

  return TARGETS.map(({ id, share }) => ({ id, ...best[id], share: best[id].held / total, reached: best[id].held >= share * total - 0.001 }))
    .filter((pack, index, all) => pack.held > 0 && !all.slice(index + 1).some((other) => other.cost <= pack.cost && other.held >= pack.held - 0.001));
}
