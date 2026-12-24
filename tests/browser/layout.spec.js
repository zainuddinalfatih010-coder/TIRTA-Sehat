import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { SCHOOL, expectNoSideScroll, fakeWeather, withPlaces } from "./helpers.js";

const PATHS = ["#/", "#/hitung", "#/cek", "#/kamus", "#/tentang"];
const SIZES = [[360, 640], [390, 844], [768, 1024], [1366, 650], [1920, 1080]];

for (const [width, height] of SIZES) {
  test(`muat di ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await fakeWeather(page);
    await withPlaces(page, [SCHOOL, { ...SCHOOL, id: "dua", name: "Rumah" }]);
    for (const language of ["id", "en"]) {
      for (const path of PATHS) {
        await page.goto(`./${path}`);
        await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
        await expectNoSideScroll(page);
        const small = await page.locator("button:visible, a.button:visible, nav a:visible, select:visible, input:not([type=radio]):visible").evaluateAll((items) =>
          items.filter((item) => item.getBoundingClientRect().height < 44).map((item) => item.outerHTML.slice(0, 90)));
        expect(small, path).toEqual([]);
      }
      if (language === "id") await page.getByRole("button", { name: "Switch to English" }).click();
    }
  });
}

test("awan paling tebal tidak menutupi tulisan", async ({ page }) => {
  await withPlaces(page, [SCHOOL]);
  for (const [width, height] of [...SIZES, [1024, 768], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    for (const [path, text] of [["#/", ".hero-text h1"], ["#/hitung", ".yard-number"]]) {
      await page.goto(`./${path}`);
      await page.getByRole("slider").fill("150");
      await page.waitForTimeout(350);
      const overlap = await page.evaluate((selector) => {
        const range = document.createRange();
        range.selectNodeContents(document.querySelector(selector));
        const words = range.getBoundingClientRect();
        return [...document.querySelectorAll(".clouds circle")].some((circle) => {
          const box = circle.getBoundingClientRect();
          return box.left < words.right && box.right > words.left && box.bottom > words.top + 4;
        });
      }, text);
      expect(overlap, `${path} ${width}x${height}`).toBe(false);
    }
  }
});

test("lolos pemeriksaan aksesibilitas", async ({ page }) => {
  await fakeWeather(page);
  await withPlaces(page, [SCHOOL]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of PATHS) {
    await page.goto(`./${path}`);
    if (path === "#/cek") await expect(page.locator(".week-days")).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "best-practice"]).analyze();
    expect(violations.map((item) => `${path} ${item.id}: ${item.nodes[0].html.slice(0, 120)}`)).toEqual([]);
  }
});

test("bisa dipakai dengan keyboard saja", async ({ page }) => {
  await page.goto("./#/hitung");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Langsung ke isi" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  await page.getByRole("radio", { name: /Atap/ }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: /Beton/ })).toBeChecked();
  await page.getByLabel("Panjang (m)").focus();
  await page.keyboard.type("10");
  await page.keyboard.press("Tab");
  await page.keyboard.type("5");
  await page.keyboard.press("Enter");
  await expect(page.locator(".yard-number")).toHaveText("2.250\u00a0liter tersisa");
  await page.getByRole("slider").focus();
  await page.keyboard.press("End");
  await expect(page.locator(".yard-number")).toHaveText("6.750\u00a0liter tersisa");
});
