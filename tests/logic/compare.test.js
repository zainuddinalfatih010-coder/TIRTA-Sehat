import { expect, test } from "vitest";
import { comparePackages, dominates, solutionWarnings } from "../../src/logic/compare.js";
import { newArea, newProject } from "../../src/logic/project.js";
import { SCHOOL_AREAS } from "./schoolAreas.js";

function project(counts, values = {}, areas = SCHOOL_AREAS.map((area) => newArea(area.surface, area.size))) {
  const base = newProject("Uji", { areas, ...values });
  for (const [id, change] of Object.entries(counts)) Object.assign(base.solutions[id], typeof change === "number" ? { count: change } : change);
  return base;
}

const ids = (result) => result.packages.map((pack) => pack.id);

test("mengalahkan berarti tidak lebih buruk di ketiganya dan lebih baik di salah satunya", () => {
  const base = { cost: 5, land: 5, left: 5 };
  expect(dominates({ ...base, left: 4 }, base)).toBe(true);
  expect(dominates(base, base)).toBe(false);
  expect(dominates({ cost: 4, land: 6, left: 4 }, base)).toBe(false);
});

test("paket yang kalah tidak ditampilkan", () => {
  // Taman hujan ini lebih mahal, lebih luas, dan menahan lebih sedikit daripada tangki.
  const result = comparePackages(project({ tank: 2, garden: { count: 5, price: 1_000_000 } }), 50);
  expect(ids(result)).toEqual(["tank+garden", "tank"]);
  expect(result).toMatchObject({ overLimit: 0, dominated: 1 });
});

test("tidak ada paket yang tampil dikalahkan paket lain, pada 50 dan 100 mm", () => {
  const data = project({ tank: 2, well: 2, garden: 6, biopore: 20 });
  for (const rain of [50, 100]) {
    const { packages, overLimit, dominated } = comparePackages(data, rain);
    expect(packages.length + overLimit + dominated).toBe(15);
    expect(packages.some((pack) => packages.some((other) => dominates(other, pack)))).toBe(false);
    for (const pack of packages) expect(pack.left).toBe(pack.leftAt[rain]);
  }
});

test("solusi tambahan yang tidak lagi berguna di hujan 50 mm bisa berguna di 100 mm", () => {
  const data = project({ well: 1, biopore: 10 }, {}, [newArea("soil", 100)]);
  expect(ids(comparePackages(data, 50))).not.toContain("well+biopore");
  expect(ids(comparePackages(data, 100))).toContain("well+biopore");
});

test("paket di atas batas biaya atau lahan disaring", () => {
  const result = comparePackages(project({ tank: 2, well: 2 }, { limits: { budget: 4_000_000, land: null } }), 50);
  expect(ids(result)).toEqual(["tank"]);
  expect(result.overLimit).toBe(2);
  expect(comparePackages(project({ tank: 2 }, { limits: { budget: 0, land: null } }), 50).packages).toEqual([]);
});

test("tanpa solusi tidak ada paket", () => {
  expect(comparePackages(project({}), 50)).toEqual({ packages: [], overLimit: 0, dominated: 0 });
});

test("peringatan menyebut batas yang dilewati dan selisihnya", () => {
  expect(solutionWarnings(project({ tank: 1, well: 1 }))).toEqual([]);
  expect(solutionWarnings(project({ tank: 2, well: 3 }, { limits: { budget: 10_000_000, land: 5 } }, [newArea("paved", 40)]))).toEqual([
    { code: "noPlace", id: "tank", max: 0 },
    { code: "tooMany", id: "well", max: 2 },
    { code: "overBudget", by: 500_000 },
    { code: "overLand", by: 1 },
  ]);
});
