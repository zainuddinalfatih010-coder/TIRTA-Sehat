import { expect, test } from "@playwright/test";
import { SCHOOL, fakeWeather, withPlaces } from "./helpers.js";

test("dari Beranda sampai cek jentik", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await fakeWeather(page);
  await page.goto("./");
  await expect(page.locator(".answer")).toHaveText("2.550 liter");
  await page.getByLabel("Luas (m²)").fill("");
  await expect(page.getByText("Isi luasnya dengan angka")).toBeVisible();
  await page.getByLabel("Luas (m²)").fill("50");
  await expect(page.locator(".answer")).toHaveText("2.125 liter");
  await page.getByRole("button", { name: "Cari solusinya" }).click();
  await expect(page.locator(".left-number")).toHaveText("2.125\u00a0liter tersisa");
  await expect(page.locator(".area-list li")).toHaveCount(1);

  await page.getByRole("button", { name: "Tambah area" }).click();
  await page.getByText("Beton atau aspal").click();
  await page.getByRole("button", { name: "Isi panjang dan lebar" }).click();
  await page.getByLabel("Panjang (m)").fill("12,5");
  await page.getByLabel("Lebar (m)").fill("3,2");
  await expect(page.getByText("Luasnya 40 m²")).toBeVisible();
  await page.getByRole("button", { name: "Tambah area" }).click();
  await expect(page.locator(".left-number")).toHaveText("3.925\u00a0liter tersisa");

  await page.getByRole("button", { name: "Pakai paket Seimbang" }).click();
  await expect(page.getByRole("button", { name: "Pakai paket Seimbang" })).toHaveText("Dipakai");
  await expect(page.locator(".plan-numbers")).toContainText("Rp");
  await page.getByLabel("Nama tempat").fill("Kelas 11");
  await page.reload();
  await expect(page.getByLabel("Nama tempat")).toHaveValue("Kelas 11");
  await expect(page.getByRole("button", { name: "Pakai paket Seimbang" })).toHaveText("Dipakai");

  await page.getByRole("link", { name: "Lanjut ke jadwal cek jentik" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cek berikutnya hari ini.");
  await page.getByLabel("Kota terdekat").selectOption("bandung");
  await expect(page.locator(".week-line")).toContainText("hujan 80 mm membawa 6.280\u00a0liter");
  expect(errors).toEqual([]);
});

test("pilihan di kalimat Beranda langsung mengubah jawabannya", async ({ page }) => {
  await page.goto("./");
  await page.getByLabel("Permukaan").selectOption("paved");
  await page.getByLabel("Hujannya").selectOption("100");
  await page.getByLabel("Luas (m²)").fill("12,5");
  await expect(page.locator(".answer")).toHaveText("1.125 liter");
  await page.getByLabel("Luas (m²)").fill("1001");
  await expect(page.locator(".answer")).toHaveText("0 liter");
  await page.getByRole("button", { name: "Cari solusinya" }).click();
  await expect(page).toHaveURL(/#?\/?$/);
});

test("mencatat hasil cek mengubah jadwal dan riwayat", async ({ page }) => {
  await fakeWeather(page);
  await withPlaces(page, [SCHOOL]);
  await page.goto("./#/cek");
  await page.getByRole("button", { name: "Simpan hasil cek" }).click();
  await expect(page.getByRole("alert")).toHaveText("Jawab semua pertanyaan dulu.");
  const answer = (question, choice) => page.getByRole("group", { name: question }).getByText(choice, { exact: true }).click();
  await answer(/Ada jentik/, "Ya");
  await answer(/menggenang/, "Tidak");
  await answer(/Tutup dan kasa/, "Ya");
  await page.getByRole("button", { name: "Simpan hasil cek" }).click();
  await expect(page.getByText("Kuras dan sikat wadahnya")).toBeVisible();
  await expect(page.locator(".history li")).toHaveText(/ada jentik/);
  await expect(page.getByRole("heading", { level: 1 })).not.toContainText("hari ini");

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Tambah ke kalender" }).click();
  expect((await download).suggestedFilename()).toBe("cek-jentik.ics");
});

test("hapus tempat selalu minta konfirmasi, hapus area bisa dikembalikan", async ({ page }) => {
  await withPlaces(page, [SCHOOL]);
  await page.goto("./");
  await page.getByRole("button", { name: "Hapus SMA Negeri 1" }).click();
  await expect(page.getByRole("dialog")).toContainText("tidak bisa dikembalikan");
  await page.getByRole("button", { name: "Batal" }).click();
  await expect(page.getByRole("button", { name: "Buka SMA Negeri 1" })).toBeVisible();

  await page.getByRole("button", { name: "Buka SMA Negeri 1" }).click();
  await page.getByRole("button", { name: "Hapus Beton atau aspal" }).click();
  await expect(page.locator(".area-list li")).toHaveCount(4);
  await page.getByRole("button", { name: "Kembalikan" }).click();
  await expect(page.locator(".area-list li")).toHaveCount(5);
  await expect(page.locator(".left-number")).toHaveText("1.173\u00a0liter tersisa");

  await page.goto("./#/");
  await page.getByRole("button", { name: "Hapus SMA Negeri 1" }).click();
  await page.getByRole("button", { name: "Hapus tempat" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Mau lihat contoh yang lengkap?")).toBeVisible();
});

test("bahasa Inggris berlaku di semua halaman dan tersimpan", async ({ page }) => {
  await fakeWeather(page);
  await withPlaces(page, [SCHOOL]);
  await page.goto("./");
  await page.getByRole("button", { name: "Switch to English" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator(".answer")).toHaveText("2,550 litres");
  await page.reload();
  await expect(page.getByRole("button", { name: "Open SMA Negeri 1" })).toBeVisible();
  const indonesian = /\b(hujan|tersisa|halaman|kamus|jentik|solusi|biaya|tambah|hapus|simpan)\b/i;
  for (const path of ["#/", "#/hitung", "#/cek", "#/tentang"]) {
    await page.goto(`./${path}`);
    const text = await page.locator("main").innerText();
    expect(text.replace("Kementerian Kesehatan RI, Waspada DBD di Musim Penghujan", ""), path).not.toMatch(indonesian);
  }
});

test("kamus dan kuis", async ({ page }) => {
  await page.goto("./#/kamus");
  await page.getByText("Mosquito larvae", { exact: true }).click();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Mosquito larvae");
  await page.getByRole("button", { name: "Mulai kuis" }).click();
  for (let round = 0; round < 6; round++) {
    await page.locator(".quiz-choices button").first().click();
    await expect(page.locator(".quiz-choices .right")).toHaveCount(1);
    await page.locator(".quiz .solid").click();
  }
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/\d dari 6 benar\./);
});
