import { SOLUTION_IDS } from "../data/solutions.js";
import { runoffVolume, UNIT_CAPACITY } from "./formulas.js";

/** Dibulatkan ke mililiter, supaya sisa pembulatan komputer tidak dianggap air. */
const tidy = (volume) => Math.round(volume * 1e6) / 1e6;

/** Kemampuan, biaya, dan lahan satu jenis solusi sebanyak jumlah yang dipilih. */
export function solutionTotals(project, id) {
  const unit = project.solutions[id];
  const { room, soak } = UNIT_CAPACITY[id](unit, project.soil);
  return { room: room * unit.count, soak: soak * unit.count, cost: unit.price * unit.count, land: unit.land * unit.count };
}

export const activeSolutions = (project) => SOLUTION_IDS.filter((id) => project.solutions[id].count > 0);

/**
 * Vsisa = maks(0, Vlim − Vtampung − Vresap − Vguna) untuk solusi yang dipilih.
 * Tangki dihitung lebih dulu dan hanya dapat air atap, termasuk air tangki yang dipakai selama hujan.
 */
export function waterBalance(project, ids = activeSolutions(project), rain = project.rain.mm) {
  const runoff = runoffVolume(rain, project.areas);
  const result = { runoff, stored: 0, soaked: 0, used: 0, cost: 0, land: 0, by: {} };
  let rest = runoff;

  for (const id of SOLUTION_IDS.filter((item) => ids.includes(item))) {
    const total = solutionTotals(project, id);
    const available = id === "tank" ? runoffVolume(rain, project.areas.filter((area) => area.surface === "roof")) : rest;
    const stored = Math.min(total.room, available);
    const soaked = Math.min(total.soak, available - stored);
    const used = id === "tank" && total.room > 0 ? Math.min(project.reuse, available - stored) : 0;
    rest -= stored + soaked + used;
    result.stored += stored;
    result.soaked += soaked;
    result.used += used;
    result.cost += total.cost;
    result.land += total.land;
    result.by[id] = stored + soaked + used;
  }

  return { ...result, land: tidy(result.land), left: tidy(Math.max(0, rest)) };
}
