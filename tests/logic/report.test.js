import { expect, test } from "vitest";
import { sampleProject } from "../../src/data/sample.js";
import { hasRainSource, planIds, reportChecks } from "../../src/logic/plan.js";
import { projectReport } from "../../src/logic/projectReport.js";
import { reportHtml } from "../../src/logic/reportFile.js";
import { newArea } from "../../src/logic/project.js";
import { watchReport } from "../../src/logic/watchReport.js";
import { newSite } from "../../src/logic/sites.js";
import { textTools } from "../../src/text/textTools.js";

const plan = (values) => ({ ...sampleProject(), plan: ["tank", "well", "garden"], ...values });
const state = (project, reminder = false) => Object.fromEntries(reportChecks(project, reminder).map(({ id, done }) => [id, done]));

test("rencana hanya memuat solusi yang masih terpasang", () => {
  expect(planIds(sampleProject())).toBeNull();
  expect(planIds(plan())).toEqual(["tank", "well", "garden"]);
  const project = plan({ plan: ["tank", "biopore"] });
  expect(planIds(project)).toEqual(["tank"]);
  expect(planIds(plan({ areas: [] }))).toBeNull();
});

test("pemeriksaan membedakan yang beres dan yang belum", () => {
  expect(state(plan(), true)).toEqual({ cekLahan: true, cekHujan: true, cekC: true, cekBiaya: true, cekLuas: true, cekJadwal: true });
  expect(state(plan({ limits: { budget: 8_000_000, land: null } }))).toMatchObject({ cekBiaya: false, cekLuas: false, cekJadwal: false });
  expect(state(plan({ areas: [] }))).toMatchObject({ cekLahan: false, cekC: false });
  expect(hasRainSource({ mm: 73, source: "" })).toBe(false);
  expect(hasRainSource({ mm: 73, source: "BMKG" })).toBe(true);
});

test("laporan memuat hasil, isian, asumsi, sumber, dan batasannya di dua bahasa", () => {
  const id = reportHtml(projectReport(plan(), "Lahan contoh", false, textTools("id")));
  for (const part of ["10.100 liter", "5.234 liter", "48%", "Rp8,5 jt", "20 mm/jam", "110 → 2 menit", "https://www.cdc.gov/", "Perkiraan, tetap perlu cek lapangan"]) expect(id).toContain(part);
  const en = reportHtml(projectReport(plan(), "Sample land", false, textTools("en")));
  expect(en).toContain('lang="en"');
  expect(en).toContain("10,100");
  expect(id + en).not.toMatch(/undefined|NaN|\{\w+\}(?![^<]*<\/style>)/);
});

test("tulisan pengguna tidak dibaca sebagai kode", () => {
  const areas = [newArea("roof", 10, { name: "<img src=x onerror=alert(1)>" })];
  const html = reportHtml(projectReport(plan({ areas, rain: { mm: 60, source: "\"><script>1</script>" } }), "<b>A</b>", false, textTools("id")));
  expect(html).not.toMatch(/<img|<script|<b>/);
});

test("laporan pantau memuat setiap tempat dan statusnya", () => {
  const sites = [newSite("pot", { checks: [{ date: "2026-12-26", larvae: true, puddle: true }] }), newSite("tank")];
  const html = reportHtml(watchReport({ sites, fromPlan: [sites[1].id], today: "2026-12-27" }, textTools("id")));
  for (const part of ["Alas pot", "Rawan", "26 Desember 2026, masih ada genangan, ada jentik", "Tangki hujan (dari rencana)", "Perlu Cek", "belum ada", "2 Januari 2027"]) expect(html).toContain(part);
});
