import { expect, test } from "@playwright/test";
import { SCHOOL, expectNoSideScroll, fakeWeather, withPlaces } from "./helpers.js";

test("isian yang salah dijelaskan dan tidak disimpan", async ({ page }) => {
  await page.goto("./#/hitung");
  for (const [value, message] of [["", "Isi dengan angka"], ["abc", "Isi dengan angka"], ["0", "Isi dengan angka"], ["1001", "Batasnya 1.000 m²"]]) {
    await page.getByLabel("Luas (m²)").fill(value);
    await page.getByRole("button", { name: "Tambah area" }).click();
    await expect(page.getByRole("alert")).toContainText(message);
  }
  await page.getByLabel("Luas (m²)").fill("12.5");
  await page.getByRole("button", { name: "Tambah area" }).click();
  await expect(page.locator(".area-list li")).toContainText("12,5 m²");
});

test("mengubah area berdesimal tidak mengubah angkanya", async ({ page }) => {
  await withPlaces(page, [{ ...SCHOOL, areas: [{ id: "a", surface: "roof", size: 62.5, name: "" }] }]);
  await page.goto("./#/hitung");
  await page.getByRole("button", { name: "Ubah Atap" }).click();
  await expect(page.getByLabel("Luas (m²)")).toHaveValue("62,5");
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(page.locator(".area-list li")).toContainText("62,5 m²");
});

test("luas 1.000 m² tetap 1.000 saat diedit dalam bahasa Inggris", async ({ page }) => {
  await withPlaces(page, [{ ...SCHOOL, areas: [{ id: "a", surface: "roof", size: 1000, name: "" }] }], "en");
  await page.goto("./#/hitung");
  await page.getByRole("button", { name: "Edit Roof" }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.locator(".area-list li")).toContainText("1,000 m²");
});

test("penyimpanan diblokir: tetap jalan dan memberi tahu", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new Error("blocked"); };
    Storage.prototype.getItem = () => { throw new Error("blocked"); };
  });
  await page.goto("./");
  await page.getByRole("button", { name: "Buka contoh sekolah" }).click();
  await expect(page.locator(".left-number")).toHaveText("6.315\u00a0liter tersisa");
  await expect(page.getByText("Browser ini tidak mengizinkan penyimpanan.")).toBeVisible();
});

test("simpanan rusak tidak merusak aplikasi", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("tirta-sehat", '{"places":[{"areas":"x"},7],"language":3}'));
  await page.goto("./");
  await expect(page.getByText("Mau lihat contoh yang lengkap?")).toBeVisible();
});

test("prakiraan gagal: cek tetap bisa dicatat, lalu bisa dicoba lagi", async ({ page }) => {
  await withPlaces(page, [SCHOOL]);
  await page.route("**/api.open-meteo.com/**", (route) => route.abort());
  await page.goto("./#/cek");
  await expect(page.getByText("Prakiraan belum bisa diambil.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Simpan hasil cek" })).toBeVisible();
  await page.unroute("**/api.open-meteo.com/**");
  await fakeWeather(page);
  await page.getByRole("button", { name: "Coba lagi" }).click();
  await expect(page.locator(".week-days label")).toHaveCount(7);
});

test("8 area dengan nama panjang tetap muat di layar 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  const areas = Array.from({ length: 8 }, (_, index) => ({ id: `a${index}`, surface: index % 2 ? "roof" : "paved", size: 5 + index * 17, name: `LapanganUpacaraBelakangGedung${index}` }));
  await withPlaces(page, [{ ...SCHOOL, name: "SekolahMenengahAtasNegeriDenganNamaYangSangatPanjangSekali1", areas }]);
  for (const path of ["#/hitung", "#/", "#/cek"]) {
    await page.goto(`./${path}`);
    await expectNoSideScroll(page);
  }
  await page.goto("./#/hitung");
  await expect(page.getByText("Sudah 8 area.")).toBeVisible();
});

test("hujan 0 mm: awannya hilang dan paket meminta hujan", async ({ page }) => {
  await withPlaces(page, [SCHOOL]);
  await page.goto("./#/hitung");
  await page.getByRole("slider").fill("0");
  await expect(page.getByText("Tidak hujan, jadi tidak ada air yang tersisa.")).toBeVisible();
  await expect(page.getByText("Geser hujannya di atas 0 mm")).toBeVisible();
  await expect(page.locator(".mega-mendung")).toHaveCount(0);
});

test("bisa dibuka lagi saat offline", async ({ page, context }) => {
  await withPlaces(page, [SCHOOL]);
  await page.goto("./#/hitung");
  await page.evaluate(() => navigator.serviceWorker.ready);
  // Halaman, kode, gaya, dan hurufnya harus sudah tersimpan sejak kunjungan pertama.
  await expect.poll(() => page.evaluate(async () => {
    const saved = (await (await caches.open("tirta-sehat")).keys()).map(({ url }) => url);
    return ["/", ".js", ".css", ".woff2"].filter((end) => !saved.some((url) => url.endsWith(end)));
  })).toEqual([]);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator(".left-number")).toHaveText("1.173\u00a0liter tersisa");
});
