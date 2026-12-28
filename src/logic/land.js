import { SURFACE_IDS, SURFACES } from "../data/surfaces.js";
import { runoffVolume } from "./formulas.js";
import { totalSize } from "./numbers.js";

/** Luas tiap permukaan, urutannya mengikuti SURFACE_IDS. Zona yang bahannya sama dijumlahkan. */
export const sizesBySurface = (areas) => SURFACE_IDS.map((id) => totalSize(areas.filter((area) => area.surface === id)));

/** Zona dari limpasan terbesar, supaya tiang tinggi tidak menutupi tulisan. */
export const byRunoff = (areas) => [...areas].sort((a, b) => b.c * b.size - a.c * a.size);

/** Bagian hujan yang mengalir, 0 sampai 1. Tidak tergantung tebal hujannya. */
export function runoffShare(areas) {
  const size = totalSize(areas);
  return size > 0 ? runoffVolume(1000, areas) / size : 0;
}

/** Nama zona di layar. Tanpa nama sendiri dipakai nama permukaannya, diberi nomor kalau ada yang kembar. */
export function zoneName(areas, area, t, short = false) {
  if (area.name) return area.name;
  const twins = areas.filter((other) => !other.name && other.surface === area.surface);
  const name = (short ? t.permukaanPendek : t.permukaan)[SURFACES[area.surface].text];
  return twins.length > 1 ? `${name} ${twins.findIndex((other) => other.id === area.id) + 1}` : name;
}
