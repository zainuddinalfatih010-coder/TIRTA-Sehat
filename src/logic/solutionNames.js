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
