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

// Gelembung Pantau digambar di canvas, jadi letaknya dihitung dari data yang sama dengan gambarnya.
for (const [name, days] of [["selesai", [28, 21, 14, 7, 0]], ["belum pernah dicek", []]]) test(`tulisan minggu di Pantau tidak menabrak apa pun, ${name}`, async ({ page }) => {
  test.setTimeout(90000);
  const day = (ago) => { const date = new Date(); date.setDate(date.getDate() - ago); return date.toLocaleDateString("sv"); };
  await page.goto("/#pantau");
  await page.evaluate((checks) => new Promise((resolve) => {
    const request = indexedDB.open("tirta-sehat");
    request.onsuccess = () => {
      const run = request.result.transaction("settings", "readwrite");
      run.objectStore("settings").put([{ id: "a", kind: "well", name: "", checks }], "sites");
      run.oncomplete = () => { request.result.close(); resolve(); };
    };
  }), days.map((ago, index) => ({ date: day(ago), larvae: false, puddle: index === 0 })));
  await page.reload();
  for (const language of ["id", "en"]) {
    if (language === "en") await page.locator(".language").click();
    for (const [width, height] of [[1920, 950], [1440, 900], [430, 932], [1920, 1080], [1366, 768], [1366, 650], [1093, 520], [1024, 768], [820, 1100], [750, 900], [390, 844], [375, 667], [320, 568]]) {
      await page.setViewportSize({ width, height });
      await expect(page.locator(".week small")).toHaveCount(days.length ? 4 : 1);
      const found = () => page.evaluate(async () => {
        const days = (await (await fetch("gambar/hari.json")).json()).filter(([number]) => number >= 7);
        const frame = document.querySelector(".cycle canvas").getBoundingClientRect();
        const box = (element) => { const range = document.createRange(); range.selectNodeContents(element); return range.getBoundingClientRect(); };
        const labels = [...document.querySelectorAll(".week")];
        const others = [...document.querySelectorAll(".watch :is(button, h1 span, p, .safe-weeks, .watch-status)")].filter((element) => !element.closest(".cycle") && element.checkVisibility());
        return labels.flatMap((label) => {
          const a = box(label);
          const beads = days.filter(([number, x, y, depth]) => {
            const [cx, cy] = [frame.left + x * frame.width, frame.top + (1 - y) * frame.height];
            const gap = Math.hypot(Math.max(a.left - cx, 0, cx - a.right), Math.max(a.top - cy, 0, cy - a.bottom));
            return a.left < 0 || a.right > innerWidth || gap < ((number % 7 === 0 ? 0.332 : 0.1945) * frame.width) / depth;
          }).map(([number]) => `${label.textContent} x hari ${number - 6}`);
          const touching = [...others, ...labels.filter((other) => other !== label)].filter((other) => {
            const b = labels.includes(other) ? box(other) : other.getBoundingClientRect();
            return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
          }).map((other) => `${label.textContent} x ${other.textContent.slice(0, 20)}`);
          return [...beads, ...touching];
        });
      });
      await expect.poll(found, `${language}, ${width} x ${height}`).toEqual([]);
    }
  }
});
