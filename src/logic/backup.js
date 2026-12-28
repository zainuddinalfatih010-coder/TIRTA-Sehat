import { SITE_KINDS } from "../data/sites.js";
import { checkProject, isDay, readCheck } from "./project.js";
import { readNote } from "./rainNotes.js";
import { newSite } from "./sites.js";

/** Isi berkas cadangan: proyeknya, ditambah semua tempat di Pantau dan catatan Siaga Hujan. */
export const backupOf = (project, { sites, rainNotes }) => ({ ...project, watch: { sites, rainNotes: rainNotes.map(readNote) } });

const must = (ok) => { if (!ok) throw new Error("Data Pantau tidak valid"); };
const isCount = (value, max) => Number.isInteger(value) && value >= 0 && value <= max;

function readSite(site) {
  must(Object.hasOwn(SITE_KINDS, site?.kind) && typeof site.id === "string" && site.id !== "" && Array.isArray(site.checks));
  const checks = site.checks.map(readCheck);
  must(site.from === undefined || isCount(site.from, checks.length));
  must(site.stopped === undefined || site.stopped === null || isDay(site.stopped));
  return newSite(site.kind, {
    id: site.id,
    name: typeof site.name === "string" ? site.name.slice(0, 40) : "",
    checks,
    ...(site.from === undefined ? {} : { from: site.from }),
    ...(site.stopped ? { stopped: site.stopped } : {}),
    ...(Array.isArray(site.plans) ? { plans: site.plans.filter((id) => typeof id === "string") } : {}),
    ...Object.fromEntries(["own", "auto", "remind"].filter((key) => site[key] === true).map((key) => [key, true])),
  });
}

function readRainNote(note) {
  const { date, issues } = readNote(note);
  must(isDay(date) && (issues === null || (Array.isArray(issues) && issues.every((index) => isCount(index, 3)))));
  return { date, issues };
}

/** Membaca berkas cadangan. Hasilnya null kalau rusak. watch-nya null untuk cadangan versi lama yang hanya berisi proyek. */
export function readBackup(data) {
  const project = checkProject(data);
  if (!project) return null;
  try {
    const { watch } = data;
    if (watch === undefined) return { project, watch: null };
    return { project, watch: { sites: watch.sites.map(readSite), rainNotes: watch.rainNotes.map(readRainNote) } };
  } catch {
    return null;
  }
}

/** Tempat bawaan yang belum pernah disentuh pengguna. */
const isUntouched = (site) => site.checks.length === 0 && !site.name && !site.own && !site.remind && !(site.plans?.length > 0);

/**
 * Menggabungkan cadangan dengan yang ada di browser. Tidak ada hasil cek yang hilang:
 * untuk tempat yang sama dipakai yang catatannya lebih banyak. Tempat bawaan yang belum disentuh diganti yang dari cadangan.
 */
export function mergeWatch(now, backup) {
  const kinds = new Set(backup.sites.map((site) => site.kind));
  const kept = now.sites.filter((site) => backup.sites.some((other) => other.id === site.id) || !isUntouched(site) || !kinds.has(site.kind));
  const sites = kept.map((site) => {
    const other = backup.sites.find(({ id }) => id === site.id);
    return other && other.checks.length > site.checks.length ? other : site;
  });
  const added = backup.sites.filter((site) => !now.sites.some(({ id }) => id === site.id));
  const days = new Map([...backup.rainNotes, ...now.rainNotes.map(readNote)].map((note) => [note.date, note]));
  return { sites: [...sites, ...added], rainNotes: [...days.values()].sort((a, b) => a.date.localeCompare(b.date)) };
}
