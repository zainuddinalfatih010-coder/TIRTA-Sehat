import { SITE_KINDS, STARTING_KINDS } from "../data/sites.js";
import { newId } from "./numbers.js";

/** own: ditambah sendiri oleh pengguna, jadi bendanya sudah ada walau jenisnya juga ada di rencana. */
export const newSite = (kind, values = {}) => ({ id: newId(), kind, name: "", checks: [], ...values });

/** Empat tempat awal. Hasil cek dari proyek lama ikut dibawa sebagai tempat sendiri. */
export function startingSites(projects) {
  const old = projects.filter((project) => project.checks.length > 0).map((project) => newSite("pot", { name: project.name, checks: project.checks }));
  return [...old, ...STARTING_KINDS.map((kind) => newSite(kind))];
}

/** Nama tempat di layar. Tanpa nama sendiri dipakai nama jenisnya, diberi nomor kalau ada yang kembar. */
export function siteName(sites, site, t, short = false) {
  if (site.name) return site.name;
  const twins = sites.filter((other) => !other.name && other.kind === site.kind);
  const name = (short ? t.pantau.tempatPendek : t.pantau.tempat)[SITE_KINDS[site.kind].text];
  return twins.length > 1 ? `${name} ${twins.findIndex((other) => other.id === site.id) + 1}` : name;
}
