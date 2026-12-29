import { expect, test } from "@playwright/test";
import { layoutProblems } from "./boxes.js";
import { MAIN, PAGES, expectNoSideScroll, fillProject, visit, withPlan } from "./helpers.js";

test.use({ serviceWorkers: "block", contextOptions: { reducedMotion: "reduce" } });

// HP tersempit, HP biasa, papan ketik terbuka, HP mendatar, setengah jendela, tablet, laptop, dan layar besar.
const SCREENS = [[320, 568], [360, 640], [390, 420], [390, 844], [740, 360], [750, 900], [820, 1100], [1093, 520], [1366, 650], [1920, 950]];
const SURFACES = ["roof", "paved", "garden", "soil", "porous", "paving"];
const EVERY = ["tank", "well", "garden", "biopore"];
const HUGE = {
  // Satu di bawah batas 20 zona, supaya lembar tambah zona masih bisa dibuka.
  areas: Array.from({ length: 19 }, (_, index) => [SURFACES[index % 6], 5000, 0.9]),
  counts: Object.fromEntries(EVERY.map((id) => [id, 1000])),
  values: { name: "Halaman belakang sekolah menengah kami yang luas sekali", plan: EVERY, limits: { budget: 1000000, land: 3 }, installed: { tank: 1000 } },
};
const SHEETS = [["lahan", ".add-zone:visible, .add-zone-phone:visible"], ["solusi", ".solution-open"], ["solusi", ".meter"], ["laporan", ".report-files .soft-button"], ["laporan-bukti", ".proof-list .soft-button"], ["pantau", ".manage-sites button"], ["beranda", ".projects .round-button"]];

async function expectTidy(page, label) {
  await expect.poll(() => page.evaluate(layoutProblems), { message: label, timeout: 4000 }).toEqual([]);
  await expectNoSideScroll(page, label);
}

for (const [width, height] of SCREENS) {
  test(`${width} x ${height}: layar pertama tidak bertumpuk`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expectTidy(page, "beranda, belum ada proyek");
    await page.locator(MAIN).click();
    await expectTidy(page, "lahan, layar awal");
  });

  for (const project of ["contoh", "sangat besar"]) {
    test(`${width} x ${height}, lahan ${project}: tidak ada yang bertumpuk atau menempel ke garis kartu`, async ({ page }) => {
      test.slow();
      await page.setViewportSize({ width, height });
      await withPlan(page);
      if (project === "sangat besar") await fillProject(page, HUGE.areas, HUGE.counts, HUGE.values);
      for (const language of ["id", "en"]) {
        for (const hash of PAGES) {
          await visit(page, hash);
          await expectTidy(page, `${project}, ${language}, ${hash}`);
        }
        await page.locator(".language").click();
      }
      for (const [hash, opener] of SHEETS) {
        await visit(page, hash);
        await page.locator(opener).first().click();
        await expect(page.locator("dialog[open]")).toBeVisible();
        await expectTidy(page, `${project}, lembar di ${hash}`);
        await page.keyboard.press("Escape");
        await expect(page.locator("dialog[open]")).toHaveCount(0);
      }
    });
  }
}
