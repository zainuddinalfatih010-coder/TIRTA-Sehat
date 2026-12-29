import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { expectNoSideScroll, installAll, MAIN, ownLand, PAGES, SIZES, visit, watchErrors, withPlan } from "./helpers.js";

test.use({ serviceWorkers: "block", contextOptions: { reducedMotion: "reduce" } });

/** Tulisan yang keluar dari tombolnya sendiri, dan tombol yang terlalu kecil untuk jari. */
const problems = () => [...document.querySelectorAll("main button, main a, main input[type=checkbox], header button, header a, .bottom-menu a")]
  .filter((element) => element.checkVisibility() && !element.closest("[hidden], .sr-only, .materials"))
  .flatMap((element) => {
    const { width, height } = element.getBoundingClientRect();
    const name = `${element.className || element.tagName} "${element.textContent.trim().slice(0, 30)}"`;
    if (width === 0) return [];
    if (element.scrollWidth > element.clientWidth + 1 && !/dot|bubble|zone-column|solution-open|help-button/.test(element.className)) return [`terpotong: ${name}`];
    return Math.min(width, height) < 24 ? [`kecil: ${name}`] : [];
  });

/** Tombol yang keluar dari panel di kiri atau kanan. Panel memotong isinya, jadi halaman tidak ikut bergulir. */
const outside = () => [...document.querySelectorAll("main .panel button")]
  .filter((element) => element.checkVisibility() && !element.closest(".columns, .site-cards, .carousel, .package-table, .land-rain"))
  .filter((element) => {
    const box = element.getBoundingClientRect();
    const panel = element.closest(".panel").getBoundingClientRect();
    return box.left < panel.left || box.right > panel.right;
  })
  .map((element) => element.textContent);

for (const [width, height] of SIZES) {
  for (const language of ["id", "en"]) {
    test(`${width} x ${height} ${language}: semua halaman muat dan tombol utamanya terjangkau`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      const errors = watchErrors(page);
      await withPlan(page);
      if (language === "en") await page.locator(".language").click();
      for (const hash of PAGES) {
        await visit(page, hash);
        await expectNoSideScroll(page, hash);
        expect(await page.evaluate(outside), hash).toEqual([]);
        expect(await page.evaluate(problems), hash).toEqual([]);
        const main = page.locator(MAIN);
        await expect(main, hash).toHaveCount(1);
        await main.click({ trial: true, timeout: 3000 }).catch((error) => { throw new Error(`${hash}: ${error.message}`); });
      }
      expect(errors).toEqual([]);
    });
  }
}

for (const [width, height] of [[1440, 900], [390, 844]]) {
  for (const group of [PAGES.slice(0, 6), PAGES.slice(6)]) {
    test(`${width}: axe tidak menemukan masalah di ${group[0]} sampai ${group.at(-1)}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await withPlan(page);
      for (const hash of group) {
        await visit(page, hash);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map(({ id, nodes }) => `${hash} ${id}: ${nodes.map((node) => node.target).join(" | ")}`)).toEqual([]);
      }
    });
  }
}

for (const [width, height] of SIZES) {
  test(`${width} x ${height}: pertanyaan cek dan hasilnya muat di Pantau`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await withPlan(page);
    for (const language of ["id", "en"]) {
      if (language === "en") await page.locator(".language").click();
      await installAll(page);
      await visit(page, "pantau");
      await page.locator(".site-card").last().click();
      await page.locator(MAIN).click();
      for (const last of [false, false, true]) {
        await expectNoSideScroll(page, "pertanyaan");
        expect(await page.evaluate(problems), language).toEqual([]);
        if (!last) await page.locator(".answer .main-button").first().click();
      }
      if (width === 390 || width === 1440) expect((await new AxeBuilder({ page }).analyze()).violations.map(({ id }) => id)).toEqual([]);
      await page.locator(".answer .main-button").last().click();
      await expect(page.locator(".watch-reason")).toBeVisible();
      await expectNoSideScroll(page, "hasil");
    }
  });
}

for (const [width, height] of SIZES) {
  test(`${width} x ${height}: Beranda untuk pengguna yang kembali dan tombol batas muat di layar`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const errors = watchErrors(page);
    await ownLand(page, "Halaman belakang sekolah kami yang luas sekali");
    for (const language of ["id", "en"]) {
      if (language === "en") await page.locator(".language").click();
      for (const hash of ["beranda", "solusi"]) {
        await visit(page, hash);
        await page.evaluate(() => scrollTo(0, 0));
        await expectNoSideScroll(page, hash);
        expect(await page.evaluate(outside), hash).toEqual([]);
        expect(await page.evaluate(problems), hash).toEqual([]);
        await expect(page.locator(MAIN)).toBeInViewport({ ratio: 1 });
        await page.locator(MAIN).click({ trial: true, timeout: 3000 });
        if (width === 390 || width === 1440) expect((await new AxeBuilder({ page }).analyze()).violations.map(({ id }) => id)).toEqual([]);
        const parts = hash === "beranda" ? [".continue-card strong", ".continue-watch", ...(height >= 640 ? [".home .quiet-button"] : [])] : [".meter >> nth=0", ".meter >> nth=1"];
        for (const part of parts) {
          await expect(page.locator(part), part).toBeInViewport({ ratio: 1 });
          await page.locator(part).click({ trial: true, timeout: 6000 });
        }
      }
    }
    expect(errors).toEqual([]);
  });
}

test("perbesaran 200% tidak menimbulkan gulir ke samping", async ({ page }) => {
  await page.setViewportSize({ width: 720, height: 450 });
  await withPlan(page);
  for (const hash of PAGES) {
    await visit(page, hash);
    await expectNoSideScroll(page, hash);
  }
});

for (const [width, height] of SIZES) {
  test(`${width} x ${height}: lahan contoh bisa diganti lahan sendiri, dan halaman kosongnya tetap punya arah`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const errors = watchErrors(page);
    await page.goto("/#lahan");
    const own = page.getByRole("button", { name: "Pakai lahanku" });
    await expect(own).toBeVisible({ timeout: 15_000 });
    await own.click({ timeout: 3000 });
    for (const hash of ["lahan", "solusi", "paket", "laporan"]) {
      await visit(page, hash);
      await expectNoSideScroll(page, hash);
      expect(await page.evaluate(problems), hash).toEqual([]);
      if (hash === "lahan" && [390, 1440].includes(width)) expect((await new AxeBuilder({ page }).analyze()).violations.map(({ id }) => id)).toEqual([]);
      await page.locator(MAIN).first().click({ trial: true, timeout: 3000 });
    }
    expect(errors).toEqual([]);
  });
}

for (const [width, height] of SIZES) {
  test(`${width} x ${height}: usulan, bukti, dan daftar kerja yang selesai muat di layar`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const errors = watchErrors(page);
    await withPlan(page);
    const fits = async (label) => {
      await expectNoSideScroll(page, label);
      expect(await page.evaluate(problems), label).toEqual([]);
      const sheet = page.locator("dialog[open]");
      if (await sheet.count()) expect(await sheet.evaluate((element) => element.scrollWidth - element.clientWidth), label).toBeLessThanOrEqual(0);
      if (width === 390 || width === 1440) expect((await new AxeBuilder({ page }).analyze()).violations.map(({ id }) => `${label} ${id}`)).toEqual([]);
    };
    for (const language of ["id", "en"]) {
      if (language === "en") await page.locator(".language").click();
      await visit(page, "laporan");
      await expect(page.locator(MAIN)).toBeInViewport({ ratio: 1 });
      await page.locator(".report-files .soft-button").first().click();
      await page.getByRole("dialog").getByRole("radiogroup").first().getByRole("radio").last().click();
      await fits(`usulan ${language}`);
      await page.keyboard.press("Escape");
      await visit(page, "laporan-bukti");
      await page.locator(".proof-list .soft-button").first().click();
      await fits(`catat ${language}`);
      await page.locator("dialog input").first().fill("1440");
      await page.locator("dialog .main-button").click();
      await fits(`bukti ${language}`);
      await installAll(page);
      await fits(`selesai ${language}`);
      if (language === "id") await page.locator(".job .link-button").click();
    }
    expect(errors).toEqual([]);
  });
}
