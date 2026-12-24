import { expect, test } from "@playwright/test";
import { encodePlace } from "../../src/logic/shareLink.js";
import { SCHOOL, withPlaces } from "./helpers.js";

test("tautan bersama dibuka tanpa menimpa data sendiri", async ({ page }) => {
  await withPlaces(page, [{ ...SCHOOL, id: "rumah", name: "Rumah" }]);
  await page.goto(`./#/hitung?d=${encodePlace(SCHOOL)}`);
  await expect(page.getByText("Ini rencana yang dibagikan kepadamu.")).toBeVisible();
  await expect(page.locator(".left-number")).toHaveText("1.173\u00a0liter tersisa");
  await page.getByRole("button", { name: "Hapus Tanah" }).click();
  await page.getByRole("button", { name: "Simpan ke perangkatku" }).click();
  await expect(page.getByText("Ini rencana yang dibagikan kepadamu.")).toHaveCount(0);
  await expect(page.getByLabel("Nama tempat")).toHaveValue("SMA Negeri 1");
  await page.goto("./#/");
  await expect(page.locator(".places li")).toHaveCount(2);
});

test("tautan rusak dijelaskan", async ({ page }) => {
  await page.goto("./#/hitung?d=rusak%%");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tautan ini tidak lengkap.");
  await page.getByRole("link", { name: "Ke Beranda" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Berapa air hujan yang tidak meresap di tempatmu?");
});

test("tombol salin memberi tautan yang sama isinya", async ({ page }) => {
  await withPlaces(page, [SCHOOL]);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async (text) => { window.copied = text; } } });
  });
  await page.goto("./#/hitung");
  await page.getByRole("button", { name: "Salin tautan" }).click();
  await expect(page.getByText("Tautan tersalin.")).toBeVisible();
  expect(await page.evaluate(() => window.copied)).toContain(`#/hitung?d=${encodePlace(SCHOOL)}`);
});

for (const [language, title] of [["id", "Rencana air hujan SMA Negeri 1"], ["en", "Rainwater plan for SMA Negeri 1"]]) {
  test(`cetak hanya berisi lembar rencana (${language})`, async ({ page }) => {
    await withPlaces(page, [SCHOOL], language);
    await page.goto("./#/hitung");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".print-sheet h1")).toHaveText(title);
    await expect(page.locator(".print-sheet h1")).toBeVisible();
    await expect(page.locator(".header")).toBeHidden();
    await expect(page.locator(".result-side")).toBeHidden();
  });
}
