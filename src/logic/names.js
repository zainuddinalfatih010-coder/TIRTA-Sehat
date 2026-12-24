import { NO_SOLUTIONS, SOLUTION_IDS } from "../data/solutions.js";

/**
 * Nama area di layar. Tanpa nama sendiri, dipakai nama permukaannya, diberi nomor kalau ada yang kembar.
 * kind "short" memakai nama pendek untuk label di gambar.
 */
export function areaName(areas, area, t, kind = "name") {
  if (area.name) return area.name;
  const twins = areas.filter((other) => !other.name && other.surface === area.surface);
  const name = t.surfaces[area.surface][kind];
  return twins.length > 1 ? `${name} ${twins.findIndex((other) => other.id === area.id) + 1}` : name;
}

/** Contoh: "2 tangki dan 1 sumur resapan". */
export function solutionList(counts, t, number) {
  return t.joinList(SOLUTION_IDS.filter((id) => counts[id] > 0).map((id) => t.solutions[id].count(number(counts[id]))));
}

export const hasSolutions = (counts) => SOLUTION_IDS.some((id) => counts[id] !== NO_SOLUTIONS[id]);
