import { expect, test } from "vitest";
import { SAMPLE_FACTS, SAMPLE_LAND, sampleProject } from "../../src/data/sample.js";
import { SURFACE_IDS } from "../../src/data/surfaces.js";
import { waterBalance } from "../../src/logic/balance.js";
import { bubbleRadii, niceTicks, scale } from "../../src/logic/bubbles.js";
import { listPackages, mainPackages } from "../../src/logic/compare.js";
import { runoffVolume } from "../../src/logic/formulas.js";
import { byRunoff, runoffShare, sizesBySurface, zoneName } from "../../src/logic/land.js";
import { totalSize } from "../../src/logic/numbers.js";
import { newArea } from "../../src/logic/project.js";
import { startingSites, siteName } from "../../src/logic/sites.js";
import { textTools } from "../../src/text/textTools.js";

const { t } = textTools("id");
const sample = sampleProject();

test("lahan contoh 300 m² menghasilkan 10.100 dan 20.200 liter", () => {
  expect(SAMPLE_FACTS).toEqual({ size: totalSize(sample.areas), litres: Math.round(runoffVolume(50, sample.areas) * 1000) });
  expect(SAMPLE_LAND).toBe(sizesBySurface(sample.areas).join(","));
  expect(runoffVolume(50, sample.areas) * 1000).toBeCloseTo(10_100, 6);
  expect(runoffVolume(100, sample.areas) * 1000).toBeCloseTo(20_200, 6);
  expect(sizesBySurface(sample.areas)).toEqual([120, 60, 50, 40, 20, 10]);
  expect(runoffShare(sample.areas)).toBeCloseTo(10_100 / 15_000, 6);
});

test("rencana contoh menyisakan 5.234 liter dengan Rp8,5 juta dan 12 m²", () => {
  const { left, cost, land, by } = waterBalance(sample);
  expect(Math.round(left * 1000)).toBe(5234);
  expect([cost, land]).toEqual([8_500_000, 12]);
  expect(Object.values(by).map((volume) => Math.round(volume * 1000))).toEqual([2000, 1696, 1170]);
});

test("lahan lain: satu jenis, enam jenis sama besar, sangat kecil, sangat besar, dan kosong", () => {
  expect(runoffShare([newArea("roof", 80, { c: 1 })])).toBe(1);
  expect(runoffShare([newArea("garden", 80, { c: 0 })])).toBe(0);
  expect(sizesBySurface(SURFACE_IDS.map((id) => newArea(id, 25)))).toEqual([25, 25, 25, 25, 25, 25]);
  expect(runoffVolume(50, [newArea("roof", 0.5, { c: 1 })]) * 1000).toBeCloseTo(25, 6);
  expect(runoffVolume(50, [newArea("roof", 10_000, { c: 1 })]) * 1000).toBeCloseTo(500_000, 4);
  expect(runoffVolume(0, sample.areas)).toBe(0);
  expect(runoffShare([])).toBe(0);
});

test("zona diurutkan dari limpasan terbesar dan yang kembar diberi nomor", () => {
  expect(byRunoff(sample.areas).map((area) => area.surface)).toEqual(["roof", "paved", "soil", "garden", "paving", "porous"]);
  const twins = [newArea("roof", 10), newArea("roof", 20), newArea("roof", 5, { name: "Garasi" })];
  expect(twins.map((area) => zoneName(twins, area, t))).toEqual(["Atap 1", "Atap 2", "Garasi"]);
});

test("paket di luar batas tetap terdaftar dengan tandanya", () => {
  const packages = listPackages({ ...sample, limits: { budget: 6_000_000, land: 7 } }, 50);
  expect(packages).toHaveLength(7);
  expect(packages.find((pack) => pack.id === "tank+well+garden")).toMatchObject({ over: "budget", worth: false });
  expect(packages.find((pack) => pack.id === "tank+garden")).toMatchObject({ over: "land", worth: false });
  expect(packages.every((pack) => !(pack.over && pack.worth))).toBe(true);
});

test("tiga gelembung utama memuat paket terpilih dan tidak kembar", () => {
  const packages = listPackages(sample, 50);
  const main = mainPackages(packages, packages[0]);
  expect(main.map((pack) => pack.id)).toContain("tank+well+garden");
  expect(new Set(main.map((pack) => pack.id)).size).toBe(3);
  expect(mainPackages(packages.slice(0, 1), packages[0])).toHaveLength(1);
});

test("skala grafik tetap aman kalau semua nilainya sama", () => {
  expect(scale([5, 5], 0, 100)(5)).toBe(50);
  expect(scale([0, 10], 100, 0)(10)).toBe(0);
  expect(niceTicks(5.2, 8.9)).toEqual([6, 8]);
  expect(niceTicks(0, 0).every(Number.isFinite)).toBe(true);
  const radii = bubbleRadii([{ id: "a", x: 0, y: 0 }, { id: "b", x: 200, y: 0 }], "a");
  expect(radii[0] + radii[1]).toBeLessThanOrEqual(200);
});

test("pantau dimulai dengan empat tempat yang belum dicek, ditambah hasil cek dari proyek lama", () => {
  const sites = startingSites([]);
  expect(sites.map((site) => siteName(sites, site, t))).toEqual(["Alas pot", "Biopori", "Talang", "Tangki hujan"]);
  expect(sites.every((site) => site.checks.length === 0)).toBe(true);
  const checks = [{ date: "2026-12-20", larvae: true }];
  expect(startingSites([{ ...sample, name: "SMA 1", checks }])[0]).toMatchObject({ name: "SMA 1", checks });
});
