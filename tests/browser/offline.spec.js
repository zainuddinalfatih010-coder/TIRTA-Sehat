import { expect, test } from "@playwright/test";
import { PAGES, visit } from "./helpers.js";

test("setelah kunjungan pertama semua halaman jalan tanpa jaringan", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator("h1 .big-number .sr-only")).toHaveText("10.100");
  const failed = [];
  page.on("requestfailed", (request) => failed.push(request.url()));
  for (const hash of PAGES) {
    await visit(page, hash);
    await page.waitForLoadState("load");
    const broken = await page.evaluate(() => Promise.all([...document.images].map((image) => image.decode().then(() => null, () => image.src))));
    expect(broken.filter(Boolean), hash).toEqual([]);
  }
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check("600 20px Outfit"))).toBe(true);
  expect(failed).toEqual([]);
});

test("tidak ada permintaan ke alamat lain", async ({ page }) => {
  const outside = [];
  page.on("request", (request) => { if (!/^(http:\/\/127\.0\.0\.1:4173|data:|blob:)/.test(request.url())) outside.push(request.url()); });
  await page.goto("/");
  for (const hash of PAGES) await visit(page, hash);
  expect(outside).toEqual([]);
});
