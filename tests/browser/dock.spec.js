import { expect, test } from "@playwright/test";
import { MAIN, PAGES, visit, withPlan } from "./helpers.js";

test.use({ serviceWorkers: "block", contextOptions: { reducedMotion: "reduce" } });

const PHONES = [[412, 915], [390, 844], [360, 640], [320, 568]];

/** Jarak dari bawah isi terakhir halaman ke tepi atas dok, setelah halaman digulir sampai habis. */
const clearance = () => {
  scrollTo(0, document.documentElement.scrollHeight);
  const bottoms = [...document.querySelectorAll("main :is(button, a, p, li, input, h1, h2)")]
    .filter((element) => element.checkVisibility() && !element.closest(".stage, .sr-only, dialog"))
    .map((element) => element.getBoundingClientRect().bottom);
  return document.querySelector(".dock").getBoundingClientRect().top - Math.max(...bottoms);
};

/** Bagian yang harus utuh di atas dok begitu halaman dibuka. */
const FIRST_VIEW = {
  beranda: ".home .quiet-button", lahan: ".columns", solusi: ".solution:first-child", paket: ".package-sum",
  laporan: ".job-size", "laporan-bukti": ".proof-list", pantau: ".site-cards", panduan: ".guide-steps",
};

for (const [width, height] of PHONES) {
  test(`${width} x ${height}: isi terakhir tiap halaman bisa lepas dari dok, dan bagian pentingnya langsung utuh`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await withPlan(page);
    for (const language of ["id", "en"]) {
      if (language === "en") await page.locator(".language").click();
      for (const hash of PAGES) {
        await visit(page, hash);
        await page.evaluate(() => scrollTo(0, 0));
        if (FIRST_VIEW[hash] && height >= 640) {
          await expect.poll(() => page.evaluate((part) => document.querySelector(".dock").getBoundingClientRect().top - document.querySelector(part).getBoundingClientRect().bottom, FIRST_VIEW[hash]), `${hash} ${language}`).toBeGreaterThanOrEqual(0);
        }
        await expect.poll(() => page.evaluate(clearance), `${hash} ${language}`).toBeGreaterThanOrEqual(8);
      }
    }
  });
}

test("fokus dari papan ketik tidak pernah berhenti di belakang dok", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await withPlan(page);
  for (const hash of ["solusi", "laporan", "laporan-cek", "beranda"]) {
    await visit(page, hash);
    await page.evaluate(() => { scrollTo(0, 0); document.activeElement.blur(); });
    // Setelah Tab, browser menganggap fokus berikutnya dari papan ketik, bukan dari ketukan.
    await page.keyboard.press("Tab");
    const hidden = await page.evaluate(() => [...document.querySelectorAll("main :is(button, a, summary, input)")]
      .filter((element) => element.checkVisibility() && !element.disabled && !element.closest("dialog"))
      .filter((element) => {
        element.focus();
        return element.getBoundingClientRect().bottom > document.querySelector(".dock").getBoundingClientRect().top + 1;
      })
      .map((element) => element.textContent || element.ariaLabel));
    expect(hidden, hash).toEqual([]);
  }
});

test("dok menyingkir saat lembar terbuka, lalu kembali", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withPlan(page);
  const top = () => page.locator(".dock").evaluate((dock) => dock.getBoundingClientRect().top);
  await page.locator(".report-files .soft-button").first().click();
  await expect.poll(top).toBeGreaterThanOrEqual(844);
  await page.keyboard.press("Escape");
  await expect.poll(top).toBeLessThan(844);
  await page.locator(MAIN).click({ trial: true });
});

test("laptop tidak memakai dok", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await withPlan(page);
  await expect(page.locator(".dock")).toBeHidden();
  await expect(page.locator("main .main-button:visible")).toHaveCount(1);
});
