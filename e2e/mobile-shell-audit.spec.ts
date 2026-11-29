import { test, expect, type Page } from "@playwright/test";

async function assertZeroPageOverflow(page: Page, width: number, label: string) {
  const metrics = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth,
    scrollH: document.documentElement.scrollHeight,
    innerH: window.innerHeight,
    hasLegacy: document.querySelectorAll(".direction-app, .bidang-air").length,
    hasMobileRoot: document.querySelectorAll(".tm-root").length,
  }));
  expect(metrics.hasMobileRoot, `${label}: missing .tm-root`).toBe(1);
  expect(metrics.hasLegacy, `${label}: legacy .bidang-air DNA must not render on mobile`).toBe(0);
  expect(metrics.scrollW, `${label}: horizontal overflow at ${width}px`).toBeLessThanOrEqual(
    metrics.innerW + 1,
  );
  expect(metrics.scrollH, `${label}: vertical page scroll at ${width}px`).toBeLessThanOrEqual(
    metrics.innerH + 2,
  );
}

for (const width of [390, 412]) {
  test(`pale-blue mobile shell fits ${width}px with zero scroll and zero legacy DNA`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.setViewportSize({ width, height: 844 });
    await page.goto("/production.html");

    // Home screen interactive simulator
    await expect(page.locator(".tm-pale-hero")).toBeVisible();
    await page.getByRole("button", { name: "100 mm", exact: true }).click();
    await page.getByRole("button", { name: /^Awal / }).click();
    await expect(page.locator(".tm-hero-num-row strong")).toContainText("m³");
    await assertZeroPageOverflow(page, width, "Home");

    // Open example demo -> Tab Lahan
    await page.getByRole("button", { name: /Buka Contoh/ }).click();
    await expect(page.locator(".tm-bottom-nav")).toBeVisible();
    await assertZeroPageOverflow(page, width, "Lahan Daftar");

    // Switch to Area Proportion diagram
    await page.getByRole("tab", { name: "Proporsi" }).click();
    await expect(page.locator(".tm-prop-card")).toBeVisible();
    await assertZeroPageOverflow(page, width, "Lahan Proporsi");

    // Tab Solusi
    await page.getByRole("button", { name: "Solusi", exact: true }).click();
    await expect(page.locator(".tm-solution-row").first()).toBeVisible();
    await assertZeroPageOverflow(page, width, "Solusi");

    // Tab Paket (Card + Chart)
    await page.getByRole("button", { name: "Paket", exact: true }).click();
    await expect(page.locator(".tm-candidate-pill").first()).toBeVisible();
    await assertZeroPageOverflow(page, width, "Paket Kartu");
    await page.getByRole("tab", { name: "Grafik" }).click();
    await expect(page.locator(".tm-bar-chart")).toBeVisible();
    await assertZeroPageOverflow(page, width, "Paket Grafik");

    // Tab Laporan (Ringkasan + Cek + Sumber)
    await page.getByRole("button", { name: "Laporan", exact: true }).click();
    await expect(page.locator(".tm-report-headline")).toBeVisible();
    await assertZeroPageOverflow(page, width, "Laporan Ringkasan");
    await page.getByRole("tab", { name: /^Cek \(/ }).click();
    await assertZeroPageOverflow(page, width, "Laporan Cek");
    await page.getByRole("tab", { name: "Sumber" }).click();
    await assertZeroPageOverflow(page, width, "Laporan Sumber");

    expect(errors, "Unexpected console/page errors").toEqual([]);
  });
}

test("pale-blue mobile lets non-expert create a new project end-to-end", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/production.html");

  await page.getByLabel("Nama proyek atau bangunan").fill("Rumah Uji Mobile");
  await page.getByRole("button", { name: "Mulai" }).click();

  // Sequential stepper starts with steps 2-4 locked until Lahan & Hujan are completed
  await expect(page.getByRole("button", { name: "Solusi", exact: true })).toHaveAttribute(
    "data-state",
    "locked",
  );
  await expect(page.getByRole("button", { name: "Paket", exact: true })).toHaveAttribute(
    "data-state",
    "locked",
  );
  await expect(page.getByRole("button", { name: "Laporan", exact: true })).toHaveAttribute(
    "data-state",
    "locked",
  );

  // Step 1: Centered required setup modal appears automatically on blank Lahan tab
  await page.getByLabel("Luas Persil (m²)").fill("45");
  await page.locator(".tm-center-card .tm-preset-grid").getByRole("button", { name: /^50 mm/ }).click();
  await page.getByRole("button", { name: "Simpan & Lanjutkan" }).click();

  // Step 2: Add area within declared parcel area -> step 2 Solusi unlocks automatically
  await page.getByRole("button", { name: "Area", exact: true }).click();
  await page.getByLabel("Nama Area").fill("Atap Depan");
  await page.getByLabel("Luas area m²").fill("45");
  await page.getByRole("button", { name: "Tambahkan Area" }).click();
  await expect(page.locator(".tm-zone-row")).toContainText("Atap Depan");
  await expect(page.locator(".tm-pale-hero")).toContainText("Tercatat 45 m² dari 45 m²");
  await expect(page.locator(".tm-hero-num-row strong")).toContainText("1,91 m³");
  await expect(page.getByRole("button", { name: "Solusi", exact: true })).toHaveAttribute(
    "data-state",
    "unlocked",
  );
  await assertZeroPageOverflow(page, 390, "Custom Project");
});
