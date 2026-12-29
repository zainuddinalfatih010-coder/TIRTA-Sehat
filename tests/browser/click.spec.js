import { expect, test } from "@playwright/test";
import { expectNoSideScroll, ownLand, PAGES, visit, withPlan } from "./helpers.js";

test.use({ serviceWorkers: "block", contextOptions: { reducedMotion: "reduce" } });

/** Tombol, tautan, dan isian yang terlihat tetapi titik tengahnya tertutup benda lain. */
const covered = () => [...document.querySelectorAll("button, a[href], input, select, textarea")]
  .filter((element) => element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !element.disabled && !element.closest("dialog:not([open]), [inert], .sr-only, .skip"))
  .flatMap((element) => {
    element.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
    const { left, top, width, height } = element.getBoundingClientRect();
    if (width < 2 || height < 2) return [];
    const hit = document.elementFromPoint(left + width / 2, top + height / 2);
    // Isian di dalam label ikut terisi kalau labelnya yang diklik.
    if (hit && (element.contains(hit) || element.closest("label")?.contains(hit))) return [];
    return [`${element.className || element.tagName} "${(element.getAttribute("aria-label") ?? element.textContent).trim().slice(0, 40)}" tertutup ${hit?.className || hit?.tagName || "tepi layar"}`];
  });

for (const [width, height] of [[1518, 720], [1920, 950], [1366, 650], [820, 1100], [750, 900], [700, 560], [640, 900], [560, 560], [390, 844], [360, 640]]) {
  test(`${width} x ${height}: semua yang terlihat bisa diklik di tengahnya`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await withPlan(page);
    for (const hash of PAGES) {
      await visit(page, hash);
      await expect.poll(() => page.evaluate(covered), { message: hash }).toEqual([]);
      await expectNoSideScroll(page, hash);
    }
    await ownLand(page, "Uji klik");
    for (const hash of ["beranda", "lahan", "solusi", "paket"]) {
      await visit(page, hash);
      await expect.poll(() => page.evaluate(covered), { message: `${hash} lahan sendiri` }).toEqual([]);
    }
  });
}

test("tombol tidak memakai warna ketuk bawaan browser, dan garis fokus tetap ada", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withPlan(page);
  for (const hash of PAGES) {
    await visit(page, hash);
    // Firefox tidak punya warna ketuk, jadi nilainya kosong di sana.
    const colors = await page.evaluate(() => [...document.querySelectorAll("button, a, input, label, select, textarea")].map((element) => getComputedStyle(element).getPropertyValue("-webkit-tap-highlight-color")));
    expect([...new Set(colors)].filter((color) => color && color !== "rgba(0, 0, 0, 0)"), hash).toEqual([]);
  }
  await visit(page, "solusi");
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle)).not.toBe("none");
});

for (const [width, height] of [[1518, 720], [820, 1100], [750, 560], [390, 844], [320, 568]]) {
  test(`${width} x ${height}: tombol tampilan di Lahan dan Paket, 50 mm, dan 100 mm bekerja`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/#lahan");
    for (const [name, hash] of [["Proporsi", "lahan-proporsi"], ["Daftar", "lahan"]]) {
      const tabs = page.locator(".land .view-tabs button");
      await expect(tabs).toHaveText(["Daftar", "Proporsi"]);
      await expect(tabs.nth(0)).toBeVisible();
      await expect(tabs.nth(1)).toBeVisible();
      await tabs.filter({ hasText: name }).click();
      await expect(page).toHaveURL(new RegExp(`#${hash}$`));
      await expect(tabs.filter({ hasText: name })).toHaveAttribute("aria-selected", "true");
    }
    await visit(page, "paket");
    await page.locator(".view-tabs button", { hasText: "Daftar" }).click();
    await expect(page).toHaveURL(/#paket-daftar$/);
    await page.locator(".view-tabs button", { hasText: "Grafik" }).click();
    await expect(page).toHaveURL(/#paket$/);
    const number = page.locator(".packages .big-number > [aria-hidden]");
    const before = await number.textContent();
    await page.locator(".rain-picker button", { hasText: "100 mm" }).click();
    await expect(number).not.toHaveText(before);
    await page.locator(".rain-picker button", { hasText: "50 mm" }).click();
    await expect(number).toHaveText(before);
  });
}
