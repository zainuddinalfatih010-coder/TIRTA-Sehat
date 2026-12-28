import { SOLUTIONS } from "../data/solutions.js";

/** Nama pendek isi paket: "Tangki, sumur, rain garden". withAnd memakai kata "dan" sebelum yang terakhir. */
export function packageName(ids, t, withAnd = false) {
  const names = ids.map((id, index) => {
    const name = id === "well" ? t.solusi.sumurPendek : t.solusi[SOLUTIONS[id].text];
    return index === 0 ? name : name.charAt(0).toLowerCase() + name.slice(1);
  });
  if (!withAnd || names.length < 2) return names.join(", ");
  const comma = names.length > 2 ? "," : "";
  return `${names.slice(0, -1).join(", ")}${comma} ${t.umum.dan} ${names.at(-1)}`;
}

/** Jumlah dan ukuran satu solusi, misalnya "1 × 2.000 liter" atau "6 m², dalam 0,5 m". */
export function solutionSize(project, id, { t, fill, number, litres }) {
  const { count, volume, radius, depth, diameter } = project.solutions[id];
  const values = { n: number(count), isi: volume && litres(volume), lebar: number((radius ? radius * 2 : diameter ?? 0) * 100), dalam: depth && number(depth, 2) };
  return fill(t.kerja.ukuran[SOLUTIONS[id].text], values);
}
