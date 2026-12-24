import { SURFACES } from "../data/surfaces.js";
import { SOLUTIONS, SOLUTION_IDS } from "../data/solutions.js";

/** 1 mm hujan di 1 m² sama dengan 1 liter. Hasilnya liter air yang tidak meresap. */
export function runoff(size, rain, factor) {
  return size * rain * factor;
}

export function areaWater(area, rain) {
  return runoff(area.size, rain, SURFACES[area.surface].runoff);
}

export function totalWater(areas, rain) {
  return areas.reduce((sum, area) => sum + areaWater(area, rain), 0);
}

/** Daya tampung (liter) dari jumlah tiap solusi, misalnya { tank: 2 } menjadi { tank: 2000 }. */
export function roomOf(counts) {
  return Object.fromEntries(SOLUTION_IDS.map((id) => [id, counts[id] * SOLUTIONS[id].room]));
}

/**
 * Membagi air ke solusi. Tangki hanya dapat air atap dan dihitung lebih dulu.
 * Solusi lain menampung sisanya dari area mana pun.
 */
export function waterBalance(areas, room, rain) {
  const total = totalWater(areas, rain);
  const roofWater = totalWater(areas.filter((area) => area.surface === "roof"), rain);

  const heldBy = { tank: Math.min(room.tank, roofWater) };
  let rest = total - heldBy.tank;
  const afterTanks = rest;
  for (const id of ["well", "garden", "biopore"]) {
    heldBy[id] = Math.min(room[id], rest);
    rest -= heldBy[id];
  }

  // Untuk gambar genangan: sisa air dibagi menurut porsi tiap area.
  const roofShare = roofWater > 0 ? 1 - heldBy.tank / roofWater : 0;
  const otherShare = afterTanks > 0 ? rest / afterTanks : 0;
  const leftByArea = Object.fromEntries(
    areas.map((area) => {
      const water = areaWater(area, rain) * (area.surface === "roof" ? roofShare : 1);
      return [area.id, water * otherShare];
    }),
  );

  return { total, held: total - rest, left: rest, heldBy, leftByArea };
}
