import { activeSolutions } from "./balance.js";
import { installedIds } from "./jobs.js";
import { planIds } from "./plan.js";
import { statusOf } from "./rounds.js";

/**
 * Lima langkah kerja. done: langkahnya sudah beres. missing: yang harus dikerjakan dulu, atau null.
 * Laporan beres kalau semua solusi di rencana sudah terpasang.
 */
export function workSteps(project, sites, today) {
  const hasLand = project.areas.length > 0;
  const hasSolution = hasLand && activeSolutions(project).length > 0;
  const plan = planIds(project);
  const hasPlan = plan !== null;
  const allInstalled = hasPlan && installedIds(project).length === plan.length;
  const places = sites.filter((site) => site.plans?.includes(project.id));
  const checked = places.length > 0 && places.every((site) => ["safe", "improving", "done"].includes(statusOf(site, today)));
  const needLand = hasLand ? null : "lahan";
  const needSolution = needLand ?? (hasSolution ? null : "solusi");
  return [
    { id: "lahan", done: hasLand, missing: null },
    { id: "solusi", done: hasSolution, missing: needLand },
    { id: "paket", done: hasPlan, missing: needSolution },
    { id: "laporan", done: allInstalled, missing: needSolution ?? (hasPlan ? null : "paket") },
    { id: "pantau", done: hasPlan && checked, missing: null },
  ];
}

/** Langkah pertama yang belum beres. Kalau semuanya beres, tinggal memantau. */
export const currentStep = (steps) => steps.find((step) => !step.done)?.id ?? "pantau";

/** Solusi yang ditawarkan pertama: tangki kalau ada atap, selain itu sumur resapan. */
export const firstSolution = (areas) => (areas.some((area) => area.surface === "roof") ? "tank" : "well");
