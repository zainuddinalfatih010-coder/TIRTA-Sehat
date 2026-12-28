import { expect } from "@playwright/test";

export const PAGES = ["beranda", "lahan", "lahan-proporsi", "solusi", "paket", "paket-daftar", "laporan", "laporan-cek", "laporan-sumber", "pantau", "panduan", "panduan-dasar"];
export const SIZES = [[1440, 900], [1366, 650], [1200, 720], [820, 1100], [390, 844], [360, 640], [320, 568]];

/** Mengumpulkan pesan salah dari halaman. Diperiksa di akhir tes. */
export function watchErrors(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  return errors;
}

/** Pindah halaman lewat alamatnya, tanpa memuat ulang. */
export async function visit(page, hash) {
  await page.evaluate((next) => { location.hash = next; }, hash);
  await expect(page.locator(`main.page-${hash.split("-")[0]}`)).toBeVisible();
}

/** Membuka lahan contoh dan menjadikan paket terbaiknya rencana. */
export async function withPlan(page) {
  await page.goto("/#paket");
  await page.getByRole("button", { name: "Jadikan rencana" }).click();
  await expect(page).toHaveURL(/#laporan$/);
}

export async function expectNoSideScroll(page, label) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), label).toBeLessThanOrEqual(0);
}

export async function download(page, click) {
  const waiting = page.waitForEvent("download");
  await click();
  const file = await waiting;
  const chunks = [];
  for await (const chunk of await file.createReadStream()) chunks.push(chunk);
  return { name: file.suggestedFilename(), text: Buffer.concat(chunks).toString("utf8") };
}
