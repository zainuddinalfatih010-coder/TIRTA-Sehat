import { isPlainSample } from "../data/sample.js";
import { daysBetween, toDay } from "./dates.js";

/** Yang terakhir diubah di depan. Proyek lama yang belum punya waktu ditaruh di belakang, yang terbaru dibuat dulu. */
export const byEdited = (projects) => [...projects].sort((a, b) => (b.editedAt ?? 0) - (a.editedAt ?? 0) || b.createdAt - a.createdAt);

/** Lahan pengguna yang terakhir diubah, atau null. Kalau belum ada yang punya waktu, dipakai yang terakhir dibuka. */
export function lastProject(projects, activeId) {
  const own = byEdited(projects.filter((project) => !isPlainSample(project)));
  if (own.length > 0 && own[0].editedAt === null) return own.find((project) => project.id === activeId) ?? own[0];
  return own[0] ?? null;
}

const content = (project) => JSON.stringify({ ...project, editedAt: null });

/** Memberi waktu ubah. Kalau isinya sama dengan yang tersimpan, waktunya tidak berubah. */
export const stamp = (project, before, now) => (before && content(before) === content(project) ? before : { ...project, editedAt: now });

/** Waktu dengan kata biasa: "baru saja", "10 menit yang lalu", "kemarin", atau tanggalnya kalau sudah lebih dari seminggu. */
export function agoText(time, now, { t, locale }) {
  const relative = new Intl.RelativeTimeFormat(locale);
  const minutes = Math.floor((now - time) / 60_000);
  if (minutes < 1) return t.umum.baruSaja;
  if (minutes < 60) return relative.format(-minutes, "minute");
  const days = daysBetween(toDay(new Date(time)), toDay(new Date(now)));
  if (days === 0) return relative.format(-Math.floor(minutes / 60), "hour");
  if (days === 1) return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(-1, "day");
  if (days <= 7) return relative.format(-days, "day");
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(time));
}
