import { expect, test } from "vitest";
import { SOLUTION_IDS } from "../../src/data/solutions.js";
import { solutionTotals, waterBalance } from "../../src/logic/balance.js";
import { porousCapacity, runoffVolume, UNIT_CAPACITY } from "../../src/logic/formulas.js";
import { newArea, newProject } from "../../src/logic/project.js";
import { SOLUTION_DEFAULTS } from "../../src/data/projectDefaults.js";
import { SCHOOL_AREAS } from "./schoolAreas.js";

const soil = { rate: 20, hours: 1 };

/** Proyek dengan jumlah solusi tertentu, misalnya { tank: 2 }. */
function project(areas, counts = {}, values = {}) {
  const base = newProject("Uji", { areas, ...values });
  for (const [id, count] of Object.entries(counts)) base.solutions[id].count = count;
  return base;
}

const example = SCHOOL_AREAS.map((area) => newArea(area.surface, area.size));

test("Vlim: contoh sekolah 6,315 m³ pada 50 mm dan dua kalinya pada 100 mm", () => {
  expect(runoffVolume(50, example)).toBeCloseTo(6.315, 9);
  expect(runoffVolume(100, example)).toBeCloseTo(12.63, 9);
});

test("C yang diubah pengguna yang dipakai, dan paving biasa mulai dari 0,80", () => {
  expect(runoffVolume(50, [newArea("paving", 100)])).toBeCloseTo(4, 9);
  expect(runoffVolume(50, [newArea("paving", 100, { c: 0.7 })])).toBeCloseTo(3.5, 9);
  expect(runoffVolume(50, [newArea("roof", 100, { c: 0 })])).toBe(0);
});

test("kemampuan satu unit sama dengan hitungan tangan", () => {
  expect(UNIT_CAPACITY.tank(SOLUTION_DEFAULTS.tank, soil)).toEqual({ room: 1, soak: 0 });
  // 3,14159 × 0,5² × 2 dan 0,02 × 2 × 3,14159 × 0,5 × 2 × 1
  const well = UNIT_CAPACITY.well(SOLUTION_DEFAULTS.well, soil);
  expect(well.room).toBeCloseTo(1.570796, 6);
  expect(well.soak).toBeCloseTo(0.125664, 6);
  // 1 × 0,5 × 0,3 dan 0,02 × 1 × 1
  const garden = UNIT_CAPACITY.garden(SOLUTION_DEFAULTS.garden, soil);
  expect(garden.room).toBeCloseTo(0.15, 9);
  expect(garden.soak).toBeCloseTo(0.02, 9);
  // 3,14159 × 0,05² × 1 dan 0,02 × 3,14159 × 0,1 × 1 × 1
  const biopore = UNIT_CAPACITY.biopore(SOLUTION_DEFAULTS.biopore, soil);
  expect(biopore.room).toBeCloseTo(0.007854, 6);
  expect(biopore.soak).toBeCloseTo(0.006283, 6);
  const porous = porousCapacity({ size: 10, depth: 0.2, porosity: 0.3 }, soil);
  expect(porous.room).toBeCloseTo(0.6, 9);
  expect(porous.soak).toBeCloseTo(0.2, 9);
});

test("tangki dan air yang dipakai tidak pernah melebihi air atap", () => {
  const areas = [newArea("roof", 60), newArea("paved", 100)];
  const big = waterBalance(project(areas, { tank: 10 }, { reuse: 5 }));
  expect(big.stored).toBeCloseTo(2.55, 9);
  expect(big.used).toBe(0);
  expect(big.left).toBeCloseTo(4.5, 6);
  const small = waterBalance(project(areas, { tank: 1 }, { reuse: 5 }));
  expect(small.used).toBeCloseTo(1.55, 9);
  expect(small.left).toBeCloseTo(4.5, 6);
  expect(waterBalance(project(areas, {}, { reuse: 5 })).used).toBe(0);
});

test("sisa air sama dengan rumus proposal untuk banyak kombinasi", () => {
  for (const tank of [0, 1, 4]) for (const well of [0, 1, 3]) for (const garden of [0, 5]) for (const biopore of [0, 20]) for (const rain of [0, 20, 50, 100]) {
    const data = project(example, { tank, well, garden, biopore });
    const roof = runoffVolume(rain, data.areas.filter((area) => area.surface === "roof"));
    const others = SOLUTION_IDS.slice(1).map((id) => solutionTotals(data, id)).reduce((sum, { room, soak }) => sum + room + soak, 0);
    const formula = Math.max(0, runoffVolume(rain, data.areas) - Math.min(tank, roof) - others);
    const result = waterBalance(data, undefined, rain);
    expect(result.left).toBeCloseTo(formula, 5);
    expect(result.stored + result.soaked + result.used + result.left).toBeCloseTo(result.runoff, 5);
  }
});

test("biaya dan lahan dijumlahkan dari solusi yang dipilih saja", () => {
  const data = project(example, { tank: 2, well: 1, garden: 3 });
  expect(waterBalance(data)).toMatchObject({ cost: 7_000_000, land: 7 });
  expect(waterBalance(data, ["tank"])).toMatchObject({ cost: 3_000_000, land: 3 });
});
