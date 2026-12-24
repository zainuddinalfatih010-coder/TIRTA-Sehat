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

test("awan tidak menutupi tulisan di Beranda", async ({ page }) => {
  for (const [width, height] of [...SIZES, [1024, 768], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await page.goto("./");
    await page.getByLabel("Permukaan").selectOption("paved");
    await page.getByLabel("Luas (m²)").fill("1000");
    await page.getByLabel("Hujannya").selectOption("100");
    // Di tiap huruf dicek apakah titik itu berada di dalam bentuk awan, bukan hanya di dalam kotaknya.
    const covered = await page.evaluate(() => {
      const outline = document.querySelector(".quick .mega-mendung > path");
      const toCloud = outline.getScreenCTM().inverse();
      return [...document.querySelectorAll(".quick h1, .sentence > *, .answer > *")].filter((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        const { left, right, top, bottom } = range.getBoundingClientRect();
        if (right > innerWidth) return true;
        const points = [0, 0.25, 0.5, 0.75, 1].flatMap((part) => [[left + (right - left) * part, top], [left + (right - left) * part, bottom]]);
        return points.some(([x, y]) => outline.isPointInFill(new DOMPoint(x, y).matrixTransform(toCloud)));
      }).map((element) => element.textContent);
    });
    expect(covered, `${width}x${height}`).toEqual([]);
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
  await page.getByLabel("Luas (m²)").focus();
  await page.keyboard.type("50");
  await page.keyboard.press("Enter");
  await expect(page.locator(".left-number")).toHaveText("2.250\u00a0liter tersisa");
  await page.getByRole("slider").focus();
  await page.keyboard.press("End");
  await expect(page.locator(".left-number")).toHaveText("6.750\u00a0liter tersisa");
});
