import { expect, test } from "vitest";
import { sampleProject } from "../../src/data/sample.js";
import { findingsText, questionsFor, statusReason } from "../../src/logic/findings.js";
import { siteStatus } from "../../src/logic/monitor.js";
import { isFromPlan, linkPlan } from "../../src/logic/planSites.js";
import { newSite, startingSites } from "../../src/logic/sites.js";
import { textTools } from "../../src/text/textTools.js";

const kinds = (sites) => sites.map((site) => site.kind);
const today = "2026-12-28";
const { t, fill } = textTools("id");

test("jenis yang belum ada ditambahkan, yang sudah ada dipakai lagi", () => {
  const sites = linkPlan(startingSites([]), "p", ["tank", "well", "garden"]);
  expect(kinds(sites)).toEqual(["well", "garden", "pot", "biopore", "gutter", "tank"]);
  expect(sites.filter((site) => site.plans?.includes("p")).map((site) => site.kind)).toEqual(["well", "garden", "tank"]);
  expect(linkPlan(sites, "p", ["tank", "well", "garden"])).toEqual(sites);
});

test("mengganti rencana hanya membuang tempat buatannya yang belum pernah dicek", () => {
  const mine = newSite("garden", { name: "Taman depan" });
  const first = linkPlan([mine], "p", ["tank", "well", "garden", "biopore"]);
  const checked = first.map((site) => (site.kind === "well" ? { ...site, checks: [{ date: today, larvae: false }] } : site));
  const next = linkPlan(checked, "p", ["biopore"]);
  expect(kinds(next)).toEqual(["well", "biopore", "garden"]);
  expect(next.find((site) => site.kind === "garden")).toMatchObject({ id: mine.id, name: "Taman depan" });
});

test("tempat yang masih dipakai rencana proyek lain tidak dibuang", () => {
  const two = linkPlan(linkPlan([], "a", ["well"]), "b", ["well"]);
  expect(two).toHaveLength(1);
  expect(linkPlan(two, "a", ["tank"]).find((site) => site.kind === "well").plans).toEqual(["b"]);
});

test("tanda rencana mengikuti proyeknya: hilang kalau proyek atau solusinya dihapus", () => {
  const project = { ...sampleProject(), plan: ["tank", "well"] };
  const [well] = linkPlan([], project.id, ["well"]);
  expect(isFromPlan(well, [project])).toBe(true);
  expect(isFromPlan(well, [])).toBe(false);
  expect(isFromPlan(newSite("well"), [project])).toBe(false);
  const solutions = { ...project.solutions, well: { ...project.solutions.well, count: 0 } };
  expect(isFromPlan(well, [{ ...project, solutions }])).toBe(false);
});

test("tutup hanya ditanyakan untuk tangki, dan setiap jawaban masalah membuat Rawan", () => {
  expect(questionsFor("tank")).toEqual(["puddle", "larvae", "lid"]);
  expect(questionsFor("garden")).toEqual(["puddle", "larvae"]);
  const clean = { date: today, larvae: false, puddle: false, lid: true };
  expect([clean, { ...clean, larvae: true }, { ...clean, puddle: true }, { ...clean, lid: false }].map((check) => siteStatus([check], today))).toEqual(["safe", "risky", "risky", "risky"]);
});

test("yang ditemukan disebut, juga untuk catatan lama", () => {
  expect(findingsText({ larvae: true, puddle: true, lid: false }, t)).toBe("Masih ada genangan, ada jentik, tutup tidak rapat");
  expect(findingsText({ larvae: true }, t)).toBe("Ada jentik");
  expect(findingsText({ larvae: false }, t)).toBe("");
  const checks = [{ date: "2026-12-27", larvae: false, puddle: false }, { date: "2026-12-20", larvae: false, puddle: true }];
  expect(siteStatus(checks, today)).toBe("improving");
  const reason = (site, status, day = today) => statusReason({ site, status, today: day, t, fill, locale: "id-ID" });
  expect(reason({ checks }, "improving")).toBe("Sudah kering. Cek lagi mulai 2 Januari. Telur jadi nyamuk sekitar 7–10 hari.");
  expect(reason({ checks: [] }, "due")).toBe("Belum diketahui aman atau tidak. Telur jadi nyamuk sekitar 7–10 hari.");
  expect(reason({ checks }, "due", "2027-01-05")).toBe("Belum diketahui masih aman atau tidak. Telur jadi nyamuk sekitar 7–10 hari.");
  const larvae = { checks: [{ date: today, larvae: true, puddle: true }] };
  expect(reason(larvae, "risky")).toBe("Masih ada genangan, ada jentik. Kuras dan sikat hari ini. Cek lagi Minggu 2, mulai 3 Januari.");
  expect(reason(larvae, "risky", "2027-01-20")).toMatch(/lalu cek ulang\.$/);
  expect(reason({ checks: [{ date: today, puddle: false, larvae: false, lid: false }] }, "risky")).toMatch(/^Tutup tidak rapat\. Tutup rapat hari ini/);
});
