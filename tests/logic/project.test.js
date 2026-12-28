import { expect, test } from "vitest";
import { checkProject, newArea, newProject, projectFromPlace, readC } from "../../src/logic/project.js";

const project = newProject("SMA 1", {
  rain: { mm: 80, source: "BMKG" },
  areas: [newArea("roof", 60, { c: 0.8, source: "Diukur tim" }), newArea("paving", 20)],
  reuse: 0.2,
  limits: { budget: 5_000_000, land: null },
  plan: ["tank"],
  checks: [{ date: "2026-12-20", larvae: false, puddle: true }],
});
project.solutions.tank.count = 2;

test("C hanya menerima angka 0 sampai 1", () => {
  expect(["0", "1", "0,85", "0.5"].map(readC)).toEqual([0, 1, 0.85, 0.5]);
  for (const wrong of ["1,01", "-0,1", "", "abc", "85%"]) expect(readC(wrong)).toBeNull();
});

test("proyek utuh setelah disimpan sebagai JSON dan dibaca lagi", () => {
  expect(checkProject(JSON.parse(JSON.stringify(project)))).toEqual(project);
});

test("data yang salah ditolak, bukan diam-diam diperbaiki", () => {
  const broken = [
    null, [], "teks", {}, { ...project, version: 2 }, { ...project, areas: "?" },
    { ...project, areas: [{ surface: "roof", size: 10, c: 1.2 }] },
    { ...project, areas: [{ surface: "lava", size: 10 }] },
    { ...project, areas: [{ surface: "roof", size: -1 }] },
    { ...project, areas: [{ surface: "roof", size: 100_001 }] },
    { ...project, rain: { mm: -5 } }, { ...project, soil: { rate: "20" } },
    { ...project, solutions: { tank: { count: 1.5 } } }, { ...project, solutions: { garden: { porosity: 2 } } },
    { ...project, limits: { budget: -1 } }, { ...project, checks: [{ date: "2026-13-40" }] },
  ];
  for (const data of broken) expect(checkProject(data)).toBeNull();
});

test("bagian yang belum ada diisi nilai awal", () => {
  const small = checkProject({ version: 1, areas: [{ surface: "paving", size: 10 }] });
  expect(small.areas[0].c).toBe(0.8);
  expect(small).toMatchObject({ rain: { mm: 50 }, soil: { rate: 20, hours: 1 }, limits: { budget: null, land: null }, plan: null });
});

test("tempat dari versi sebelumnya menjadi proyek tanpa kehilangan isinya", () => {
  const place = {
    id: "lama",
    name: "Rumah",
    rain: 70,
    areas: [{ id: "a", surface: "roof", size: 40, name: "Atap depan" }],
    counts: { tank: 2, well: 0, garden: 0, biopore: 0 },
    prices: { tank: 900_000 },
    checks: [{ date: "2026-12-20", larvae: true, puddle: false }],
  };
  const moved = projectFromPlace(place, 1);
  expect(moved).toMatchObject({ id: place.id, name: "Rumah", rain: { mm: 70 }, plan: ["tank"], checks: place.checks });
  expect(moved.areas[0]).toMatchObject({ id: "a", surface: "roof", size: 40, name: "Atap depan", c: 0.85 });
  expect(moved.solutions.tank).toMatchObject({ count: 2, price: 900_000, volume: 1 });
  expect(moved.solutions.well.price).toBe(2_500_000);
  expect(projectFromPlace({ id: "kosong", name: "Kosong", rain: 50, areas: [], counts: {}, prices: {}, checks: [] }, 1).plan).toBeNull();
});
