import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const openExample = async (page: Page) => {
  await page.goto("/");
  await page.locator(".tm-launch-card").click();
  await expect(page.locator(".tm-bottom-nav")).toBeVisible();
};

for (const { width, height } of [
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
  { width: 1024, height: 768 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
]) {
  test(`uses the full ${width}x${height} screen with a side menu`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openExample(page);
    const nav = (await page.locator(".tm-bottom-nav").boundingBox())!;
    expect(nav.x).toBe(0);
    expect(nav.height).toBeGreaterThanOrEqual(height - 1);

    for (const step of ["Lahan", "Solusi", "Paket", "Laporan"]) {
      await page.locator(".tm-bottom-nav").getByRole("button", { name: step }).click();
      const pane = (await page.locator(".tm-sheet-pane").boundingBox())!;
      expect(pane.x + pane.width, `${step} stays on screen`).toBeLessThanOrEqual(width);
      expect(pane.y + pane.height, `${step} fits the height`).toBeLessThanOrEqual(height);
      expect(pane.height, `${step} has room to work`).toBeGreaterThan(180);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${step} has no sideways scroll`).toBeLessThanOrEqual(1);
    }
  });
}

test("switches to English, keeps it after a reload, and switches back", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Prevent Puddles");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("button", { name: "English" })).toBeFocused();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Prevent Puddles");
  await page.getByRole("button", { name: "Bahasa Indonesia" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Cegah Genangan");
});

test("deletes a project only after it is confirmed", async ({ page }) => {
  await openExample(page);
  await page.getByRole("button", { name: "Kembali ke beranda proyek" }).click();
  const remove = page.getByRole("button", { name: "Hapus Contoh TIRTA" });

  await remove.click();
  await page.getByRole("button", { name: "Batal" }).click();
  await expect(remove).toBeVisible();

  await remove.click();
  await page.keyboard.press("Escape");
  await expect(remove).toBeVisible();

  await remove.click();
  await page.getByRole("button", { name: "Hapus proyek", exact: true }).click();
  await expect(remove).toHaveCount(0);
});

test("still opens without a connection after the first visit", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator(".tm-root")).toBeVisible();
});

for (const width of [390, 1440]) {
  test(`has no serious accessibility problems at ${width}px`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 900 });
    await openExample(page);
    const problems: string[] = [];
    const check = async (screen: string) => {
      await page.waitForTimeout(350);
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
      for (const v of violations.filter((v) => v.impact === "serious" || v.impact === "critical"))
        problems.push(`${screen}: ${v.id} ${v.nodes.slice(0, 4).map((n) => `${n.target.join(" ")} ${n.any[0]?.message ?? ""}`).join(" | ")}`);
    };
    for (const step of ["Lahan", "Solusi", "Paket", "Laporan"]) {
      await page.locator(".tm-bottom-nav").getByRole("button", { name: step }).click();
      await check(step);
    }
    await page.getByRole("button", { name: "Kembali ke beranda proyek" }).click();
    await check("Beranda");
    await page.locator(".tm-orb-side-btn").first().click();
    await check("Pantau");
    await page.locator(".tm-orb-side-btn").nth(1).click();
    await check("Panduan");
    expect(problems).toEqual([]);
  });
}
