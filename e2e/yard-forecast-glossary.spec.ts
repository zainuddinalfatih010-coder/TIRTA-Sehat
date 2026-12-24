import { expect, test, type Page } from "@playwright/test";

const openExample = async (page: Page) => {
  await page.goto("/");
  await page.locator(".tm-launch-card").click();
  await expect(page.locator(".tm-bottom-nav")).toBeVisible();
};

const forecast = {
  daily: {
    time: ["2026-12-26", "2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01"],
    precipitation_sum: [2, 30, 60, 5, 0, 1, 3],
    precipitation_probability_max: [40, 90, 100, 60, 10, 20, 50],
  },
};

test("tries another rain in the 3D yard without changing the project", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openExample(page);
  const stage = page.locator(".yard-stage");
  const saved = page.locator(".tm-hero-num-row strong");
  await expect(stage.locator(".yard-readout")).toContainText("6,27 m³ meluap");
  await stage.getByRole("slider").fill("100");
  await expect(stage.locator(".yard-readout")).toContainText("12,54 m³ meluap");
  await expect(saved).toContainText("6,27 m³");
  await stage.getByRole("button", { name: "Kembali ke 50 mm" }).click();
  await expect(stage.locator(".yard-readout")).toContainText("6,27 m³ meluap");

  await stage.getByRole("slider").focus();
  await page.keyboard.press("ArrowRight");
  await expect(stage.locator("output")).toHaveText("55 mm");

});

test("opens an area by clicking it in the 3D yard", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openExample(page);
  const box = await page.locator(".yard-stage .yard-tag", { hasText: "3,06" }).boundingBox();
  await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await expect(page.locator("dialog[open]").getByLabel("Nama Area")).toHaveValue("Halaman kegiatan");
});

test("builds up a new project from an empty plot", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByLabel("Nama proyek atau bangunan").fill("Rumah Nenek");
  await page.getByRole("button", { name: "Mulai", exact: true }).click();
  await page.getByLabel("Luas Persil (m²)").fill("120");
  await page.locator(".tm-center-card .tm-preset-grid").getByRole("button", { name: /^50 mm/ }).click();
  await page.getByRole("button", { name: "Simpan & Lanjutkan" }).click();
  await expect(page.locator(".yard-stage")).toContainText("Halaman 120 m² ini masih kosong");
  await page.getByRole("button", { name: "Area", exact: true }).click();
  await page.getByLabel("Nama Area").fill("Atap");
  await page.getByLabel("Luas area m²").fill("60");
  await page.getByRole("button", { name: "Tambahkan Area" }).click();
  await expect(page.locator(".yard-stage")).toContainText("Hitungan air muncul setelah");
  await expect(page.locator(".yard-stage .yard-tag")).toHaveCount(0);

  await page.getByRole("button", { name: "+ Isi Sisa 60 m²" }).click();
  await page.getByRole("button", { name: "Tambahkan Area" }).click();
  await expect(page.locator(".yard-stage .yard-tag")).toHaveCount(2);
  await expect(page.locator(".yard-stage .yard-readout")).toContainText("m³ meluap");
});

test("shows on phones too", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".tm-home .yard-scene")).toBeVisible();
  const legend = page.locator(".tm-home .tm-sim-legend");
  await legend.scrollIntoViewIfNeeded();
  await expect(legend).toBeInViewport();
});

test("turns the forecast into runoff and a day to check", async ({ page }) => {
  await page.route("https://api.open-meteo.com/**", (route) => route.fulfill({ json: forecast }));
  await openExample(page);
  await page.getByRole("button", { name: "Kembali ke beranda proyek" }).click();
  await page.locator(".tm-orb-side-btn").first().click();
  await page.getByLabel("Kota prakiraan").selectOption("bogor");
  await expect(page.locator(".forecast-headline")).toContainText("Paling deras Senin: 60 mm");
  await expect(page.locator(".forecast-advice")).toContainText("Selasa");
  await expect(page.locator(".forecast-days li")).toHaveCount(7);
});

test("explains a failed forecast and lets the visitor retry", async ({ page }) => {
  let online = false;
  await page.route("https://api.open-meteo.com/**", (route) => (online ? route.fulfill({ json: forecast }) : route.abort()));
  await page.goto("/");
  await page.locator(".tm-orb-side-btn").first().click();
  await page.getByLabel("Kota prakiraan").selectOption("jakarta");
  await expect(page.locator(".forecast [role=alert]")).toContainText("Periksa koneksi internet");
  online = true;
  await page.getByRole("button", { name: "Coba lagi" }).click();
  await expect(page.locator(".forecast-days li")).toHaveCount(7);
});

for (const width of [390, 1440]) {
  test(`teaches water words and scores the quiz at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.locator(".tm-orb-side-btn").nth(1).click();
    if (width < 1000) await page.getByRole("tab", { name: "Kamus Air" }).click();
    await expect(page.locator(".glossary-list > div")).toHaveCount(12);
    await page.getByRole("button", { name: "Mulai kuis" }).click();
    await page.getByRole("button", { name: "Runoff", exact: true }).click();
    await expect(page.locator(".glossary-next")).toContainText("Benar!");
    await page.getByRole("button", { name: "Lanjut" }).click();
    await expect(page.locator(".glossary-quiz")).toContainText("Soal 2 dari 12");
  });
}
