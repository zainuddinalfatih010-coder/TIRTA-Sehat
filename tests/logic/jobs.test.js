import { expect, test } from "vitest";
import { sampleProject } from "../../src/data/sample.js";
import { waterBalance } from "../../src/logic/balance.js";
import { installedIds, markInstalled, workList } from "../../src/logic/jobs.js";
import { proposalLetter, whatsAppLink } from "../../src/logic/letter.js";
import { byUrgency } from "../../src/logic/rounds.js";
import { isWaiting, linkPlan } from "../../src/logic/planSites.js";
import { checkProject, newArea, newProject } from "../../src/logic/project.js";
import { projectReport } from "../../src/logic/projectReport.js";
import { proofDots } from "../../src/logic/proof.js";
import { reportHtml } from "../../src/logic/reportFile.js";
import { newSite } from "../../src/logic/sites.js";
import { watchReport } from "../../src/logic/watchReport.js";
import { textTools } from "../../src/text/textTools.js";

const planned = () => ({ ...sampleProject(), plan: ["tank", "well", "garden"] });
const tools = textTools("id");
const litres = (volume) => Math.round(volume * 1000);
const letter = (project, values = {}) => proposalLetter({ project, name: "SMA Contoh", isSample: false, reader: "sekolah", request: "izin", ...values }, tools);

test("sisa air turun sesuai yang sudah terpasang, sampai sama dengan target", () => {
  let project = planned();
  const seen = [];
  for (const id of ["tank", "well", "garden"]) {
    const { next, now, jobs } = workList(project);
    seen.push([next, litres(now), litres(jobs.find((job) => job.id === id).held)]);
    project = markInstalled(project, id, true);
  }
  expect(seen).toEqual([["tank", 10100, 2000], ["well", 8100, 1696], ["garden", 6404, 1170]]);
  const { next, now, target } = workList(project);
  expect(next).toBeNull();
  expect(now).toBe(target);
  expect(target).toBe(waterBalance(project, project.plan).left);
  expect(workList(markInstalled(project, "well", false)).next).toBe("well");
});

test("tanda terpasang gugur kalau jumlahnya atau rencananya berubah", () => {
  const project = markInstalled(planned(), "tank", true);
  expect(installedIds(project)).toEqual(["tank"]);
  expect(installedIds({ ...project, plan: ["well"] })).toEqual([]);
  expect(installedIds({ ...project, solutions: { ...project.solutions, tank: { ...project.solutions.tank, count: 2 } } })).toEqual([]);
  expect(workList(newProject("")).jobs).toEqual([]);
});

test("tanda terpasang dan bukti kembali utuh, dan proyek lama tetap terbuka", () => {
  const proof = { before: { date: "2026-12-01", minutes: 45, depth: 2.5, place: "Depan kelas" }, after: null };
  const project = { ...markInstalled(planned(), "tank", true), proof };
  expect(checkProject(JSON.parse(JSON.stringify(project)))).toEqual(project);
  const old = planned();
  delete old.installed;
  delete old.proof;
  expect(checkProject(old)).toMatchObject({ installed: {}, proof: { before: null, after: null }, plan: ["tank", "well", "garden"] });
  for (const wrong of [{ installed: { tank: "ya" } }, { proof: { before: { date: "kemarin", minutes: 4 } } }, { proof: { after: { date: "2026-12-01", minutes: 0 } } }]) expect(checkProject({ ...project, ...wrong })).toBeNull();
});

test("usulan memakai angka pengguna, dan menandai lahan serta harga contoh", () => {
  const text = letter(planned(), { isSample: true });
  for (const part of ["CONTOH:", "Kepala Sekolah", "SMA Contoh seluas 300 m²", "10.100 liter", "Tangki: 1 × 2.000 liter, Rp3.000.000", "Rp8.500.000 (memakai harga contoh", "turun 48%, tersisa 5.234 liter", "persetujuan"]) expect(text).toContain(part);
  const own = { ...newProject("SMA"), areas: [newArea("roof", 80)], plan: ["tank"] };
  Object.assign(own.solutions.tank, { count: 1, price: 2_000_000 });
  const mine = letter(own, { reader: "rt", request: "dana" });
  expect(mine).toContain("Ketua RT");
  expect(mine).toContain("dukungan dana");
  expect(mine).not.toMatch(/contoh,|CONTOH|harga contoh|undefined|NaN|\{\w+\}/);
  expect(letter(markInstalled(planned(), "tank", true))).toContain("Yang belum terpasang: Rp5.500.000");
  expect(proposalLetter({ project: planned(), name: "A", isSample: true, reader: "rt", request: "dana" }, textTools("en"))).not.toMatch(/undefined|NaN|\{\w+\}/);
  expect(whatsAppLink("a & b?")).toBe("https://wa.me/?text=a%20%26%20b%3F");
});

test("tempat di rencana menunggu sampai terpasang, tempat pengguna sendiri tidak", () => {
  const project = planned();
  const [tank, well] = linkPlan([newSite("tank")], project.id, project.plan).sort((a, b) => a.kind.localeCompare(b.kind)).filter((site) => site.kind !== "garden");
  expect([tank, well].map((site) => isWaiting(site, [project]))).toEqual([true, true]);
  expect(isWaiting(tank, [markInstalled(project, "tank", true)])).toBe(false);
  for (const values of [{ own: true }, { name: "Tangki belakang" }, { checks: [{ date: "2026-12-01", larvae: false }] }]) expect(isWaiting({ ...tank, ...values }, [project])).toBe(false);
  expect(isWaiting(newSite("pot"), [project])).toBe(false);
  const pot = newSite("pot");
  expect(byUrgency([tank, pot], "2026-12-28", [tank.id])[0]).toBe(pot);
  expect(reportHtml(watchReport({ sites: [tank], fromPlan: [tank.id], waiting: [tank.id], today: "2026-12-28" }, tools))).toContain("setelah dipasang");
});

test("titik bukti sebanding dengan menitnya, dan laporan memuatnya", () => {
  expect(proofDots(110, 2)).toEqual({ total: 110, lit: 2 });
  expect(proofDots(45, 6)).toEqual({ total: 60, lit: 8 });
  expect(proofDots(10, 30)).toEqual({ total: 60, lit: 60 });
  expect(proofDots(45, null).lit).toBe(0);
  expect(proofDots(null, null)).toEqual({ total: 60, lit: 0 });
  const proof = { before: { date: "2026-12-01", minutes: 45, depth: null, place: "<b>" }, after: null };
  const html = reportHtml(projectReport({ ...planned(), proof }, "A", false, tools));
  expect(html).toContain("45 menit (1 Desember 2026, &#60;b&#62;)");
  expect(html).toContain("Belum terpasang");
  expect(reportHtml(projectReport(planned(), "A", false, tools))).not.toContain("Uji genangan oleh pengguna");
});
