import { waterBalance } from "./balance.js";
import { planIds } from "./plan.js";

/**
 * Solusi di rencana yang sudah ditandai terpasang. project.installed menyimpan jumlah saat ditandai, misalnya { tank: 1 }.
 * Kalau jumlah di rencana berubah, pekerjaannya dianggap belum selesai lagi.
 */
export const installedIds = (project) => (planIds(project) ?? []).filter((id) => project.installed[id] === project.solutions[id].count);

/** Menandai satu solusi terpasang, atau membatalkannya. */
export function markInstalled(project, id, isDone) {
  const others = Object.fromEntries(Object.entries(project.installed).filter(([other]) => other !== id));
  return { ...project, installed: isDone ? { ...others, [id]: project.solutions[id].count } : others };
}

/**
 * Daftar kerja dari rencana. held: air (m³) yang ditahan solusi ini, dihitung setelah solusi yang sudah terpasang.
 * now adalah limpasan dengan yang sudah terpasang saja, target adalah limpasan setelah semuanya terpasang.
 */
export function workList(project) {
  const ids = planIds(project) ?? [];
  const installed = installedIds(project);
  const left = (some) => waterBalance(project, some).left;
  return {
    jobs: ids.map((id) => {
      const others = installed.filter((other) => other !== id);
      return { id, installed: installed.includes(id), held: left(others) - left([...others, id]) };
    }),
    next: ids.find((id) => !installed.includes(id)) ?? null,
    now: left(installed),
    target: left(ids),
  };
}
