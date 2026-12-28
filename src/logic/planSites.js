import { installedIds } from "./jobs.js";
import { planIds } from "./plan.js";
import { newSite } from "./sites.js";

/**
 * Menyambungkan rencana ke Pantau. Kunci jenis tempat sama dengan kunci solusi, misalnya "tank".
 * plans: id proyek yang rencananya memakai tempat ini. auto: tempatnya dibuat oleh rencana, bukan oleh pengguna.
 * Tempat yang sudah ada dipakai lagi. Yang dibuang hanya tempat buatan rencana yang belum pernah dicek dan tidak dipakai rencana lain.
 */
export function linkPlan(sites, projectId, ids) {
  const used = ids.map((kind) => {
    const twins = sites.filter((site) => site.kind === kind);
    return twins.find((site) => site.plans?.includes(projectId)) ?? twins[0];
  }).filter(Boolean);
  const kept = sites.map((site) => {
    const others = (site.plans ?? []).filter((id) => id !== projectId);
    const plans = used.includes(site) ? [...others, projectId] : others;
    return plans.length > 0 || site.plans ? { ...site, plans } : site;
  }).filter((site) => !site.auto || site.plans.length > 0 || site.checks.length > 0);
  const added = ids.filter((kind) => !sites.some((site) => site.kind === kind)).map((kind) => newSite(kind, { auto: true, plans: [projectId] }));
  // Yang baru di depan, supaya langsung terlihat saat Pantau dibuka.
  return [...added, ...kept];
}

/** Benar kalau tempat ini masih ada di rencana salah satu proyek yang tersimpan. */
export const isFromPlan = (site, projects) =>
  projects.some((project) => site.plans?.includes(project.id) && planIds(project)?.includes(site.kind));

/**
 * Benar kalau tempat ini baru ada di rencana dan belum terpasang, jadi belum perlu dicek.
 * Tempat yang ditambah atau dinamai pengguna, dan yang pernah dicek, dianggap sudah ada.
 */
export function isWaiting(site, projects) {
  if (site.own || site.name || site.checks.length > 0) return false;
  const plans = projects.filter((project) => isFromPlan(site, [project]));
  return plans.length > 0 && !plans.some((project) => installedIds(project).includes(site.kind));
}
