import { expect, test } from "vitest";
import { linkPlan } from "../../src/logic/planSites.js";
import { newArea, newProject } from "../../src/logic/project.js";
import { newSite } from "../../src/logic/sites.js";
import { firstSolution, workSteps } from "../../src/logic/steps.js";

const TODAY = "2026-12-28";
const done = (project, sites = []) => workSteps(project, sites, TODAY).filter((step) => step.done).map((step) => step.id);
const missing = (project) => workSteps(project, [], TODAY).map((step) => step.missing);

const empty = newProject("");
const land = { ...empty, areas: [newArea("roof", 80)] };
const solved = { ...land, solutions: { ...land.solutions, tank: { ...land.solutions.tank, count: 1 } } };
const planned = { ...solved, plan: ["tank"] };

test("langkah yang menunggu menyebut apa yang kurang", () => {
  expect(missing(empty)).toEqual([null, "lahan", "lahan", "lahan", null]);
  expect(missing(land)).toEqual([null, null, "solusi", "solusi", null]);
  expect(missing(solved)).toEqual([null, null, null, "paket", null]);
  expect(missing(planned)).toEqual([null, null, null, null, null]);
});

test("langkah beres satu per satu", () => {
  expect(done(empty)).toEqual([]);
  expect(done(land)).toEqual(["lahan"]);
  expect(done(solved)).toEqual(["lahan", "solusi"]);
  expect(done(planned)).toEqual(["lahan", "solusi", "paket"]);
  expect(done({ ...planned, installed: { tank: 1 } })).toEqual(["lahan", "solusi", "paket", "laporan"]);
});

test("Pantau beres kalau semua tempat dari rencana baru dicek dan aman", () => {
  const sites = linkPlan([newSite("pot")], planned.id, ["tank"]);
  const checked = (check) => sites.map((site) => (site.kind === "tank" ? { ...site, checks: [check] } : site));
  expect(done(planned, sites)).not.toContain("pantau");
  expect(done(planned, checked({ date: TODAY, larvae: false }))).toContain("pantau");
  expect(done(planned, checked({ date: TODAY, larvae: true }))).not.toContain("pantau");
  expect(done(planned, checked({ date: "2026-12-01", larvae: false }))).not.toContain("pantau");
});

test("solusi pertama: tangki hanya kalau ada atap", () => {
  expect(firstSolution([newArea("paved", 10), newArea("roof", 10)])).toBe("tank");
  expect(firstSolution([newArea("paved", 10)])).toBe("well");
});
