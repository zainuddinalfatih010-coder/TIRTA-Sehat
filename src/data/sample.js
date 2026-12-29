import { newArea, newProject } from "../logic/project.js";

const AREAS = [["roof", 120, 0.9], ["paved", 60, 0.9], ["garden", 50, 0.2], ["soil", 40, 0.4], ["porous", 20, 0.3], ["paving", 10, 0.8]];
const SAMPLE = "contoh-";

/** Luas keenam permukaan contoh, untuk mengenali lahan yang sama dengan gambar pembuka planet. */
export const SAMPLE_LAND = AREAS.map(([, size]) => size).join(",");

/** Isi kartu lahan contoh di Beranda. */
export const SAMPLE_FACTS = { size: 300, litres: 10_100 };

/** Proyek contoh 300 m². Pada hujan 50 mm limpasannya 10.100 liter. Semua harga dan ukurannya angka contoh. */
export function sampleProject() {
  const project = newProject("", {
    areas: AREAS.map(([surface, size, c]) => newArea(surface, size, { c })),
    limits: { budget: 10_000_000, land: 15 },
  });
  const { tank, well, garden } = project.solutions;
  Object.assign(tank, { count: 1, volume: 2, price: 3_000_000, land: 4 });
  Object.assign(well, { count: 1, land: 2 });
  Object.assign(garden, { count: 6, porosity: 0.35 });
  return { ...project, id: SAMPLE + project.id };
}

export const isSample = (project) => project.id.startsWith(SAMPLE);

/** Contoh yang diberi nama sudah dianggap lahan pengguna. */
export const isPlainSample = (project) => isSample(project) && !project.name;
