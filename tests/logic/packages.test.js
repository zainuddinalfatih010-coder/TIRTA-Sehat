import { expect, test } from "vitest";
import { EXAMPLE_AREAS } from "../../src/data/example.js";
import { fitCounts, solutionLimits, suggestPackages } from "../../src/logic/packages.js";

const area = (surface, size) => ({ id: surface, surface, size });
const brief = (packs) => packs.map((pack) => [pack.id, pack.counts, pack.cost]);

test("tiga paket untuk contoh sekolah pada hujan 50 mm", () => {
  expect(brief(suggestPackages(EXAMPLE_AREAS, 50, {}))).toEqual([
    ["saver", { tank: 0, well: 2, garden: 0, biopore: 5 }, 5_375_000],
    ["balanced", { tank: 2, well: 2, garden: 0, biopore: 0 }, 8_000_000],
    ["driest", { tank: 0, well: 4, garden: 0, biopore: 5 }, 10_375_000],
  ]);
});

test("harga yang diubah ikut menentukan paket termurah", () => {
  const [saver] = suggestPackages(EXAMPLE_AREAS, 50, { tank: 100_000 });
  expect(saver.counts.tank).toBeGreaterThan(0);
});

test("halaman yang semuanya beton tetap mendapat solusi", () => {
  const packs = suggestPackages([area("paved", 100)], 50, {});
  expect(packs.at(-1)).toMatchObject({ id: "driest", counts: { well: 3 }, reached: true });
});

test("target yang tidak tercapai ditandai, dan paket kembar tidak ditampilkan", () => {
  const packs = suggestPackages([area("paved", 1000)], 150, {});
  expect(packs.at(-1).reached).toBe(false);
  expect(packs.at(-1).share).toBeCloseTo(0.583, 2);
  expect(suggestPackages([area("soil", 4)], 50, {})).toHaveLength(1);
});

test("tanpa hujan tidak ada paket", () => {
  expect(suggestPackages(EXAMPLE_AREAS, 0, {})).toEqual([]);
});

test("batas pemasangan mengikuti jenis permukaan", () => {
  expect(solutionLimits([area("roof", 60)])).toEqual({ tank: 50, well: 0, garden: 0, biopore: 0 });
  expect(solutionLimits(EXAMPLE_AREAS)).toEqual({ tank: 50, well: 7, garden: 60, biopore: 100 });
  expect(fitCounts({ tank: 3, well: 2, garden: 5, biopore: 9 }, [area("roof", 60)])).toEqual({ tank: 3, well: 0, garden: 0, biopore: 0 });
});

test("halaman terluas dihitung dengan cepat", () => {
  const start = performance.now();
  suggestPackages([area("roof", 500), area("paved", 300), area("garden", 200)], 150, {});
  expect(performance.now() - start).toBeLessThan(400);
});
