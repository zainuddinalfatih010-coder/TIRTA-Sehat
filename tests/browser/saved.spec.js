import { expect, test } from "@playwright/test";
import { addLand, download, MAIN, ownLand, visit } from "./helpers.js";

test.use({ serviceWorkers: "block", contextOptions: { reducedMotion: "reduce" } });

const cards = (page) => page.locator(".project-open");
const edited = (page) => page.locator(".continue-card p").first();

/** Mengubah isi penyimpanan langsung. work berjalan di halaman dengan store "projects" dan "settings". */
async function database(page, work, value) {
  await page.evaluate(([code, given]) => new Promise((resolve, reject) => {
    const request = indexedDB.open("tirta-sehat");
    request.onsuccess = () => {
      const run = request.result.transaction(["projects", "settings"], "readwrite");
      new Function("projects", "settings", "value", `(${code})(projects, settings, value)`)(run.objectStore("projects"), run.objectStore("settings"), given);
      run.oncomplete = () => { request.result.close(); resolve(); };
      run.onabort = () => reject(run.error);
    };
  }), [work.toString(), value]);
  await page.reload();
}

/** Memundurkan waktu ubah tiap proyek, dalam menit. null menghapus waktunya, seperti data versi sebelumnya. */
const age = (page, minutes) => database(page, (projects, _, wanted) => {
  projects.getAll().onsuccess = ({ target }) => target.result.forEach((project) => {
    if (!(project.name in wanted)) return;
    if (wanted[project.name] === null) delete project.editedAt;
    else project.editedAt = Date.now() - wanted[project.name] * 60_000;
    projects.put(project);
  });
}, minutes);

test("halaman ditutup lalu dibuka lagi: proyek terakhir, waktunya, dan langkahnya ditawarkan", async ({ page, context }) => {
  await page.goto("/");
  await expect(page.locator(MAIN)).toHaveText("Hitung lahanku");
  await expect(page.locator(".continue-card")).toHaveCount(0);
  await ownLand(page, "Rumah");
  await expect(page.locator(".toast")).toHaveText("Tersimpan di browser ini");
  await page.locator(MAIN).click();
  await page.locator(MAIN).click();
  await expect(page.locator(MAIN)).toHaveText("Lanjut: bandingkan paket");
  await page.waitForTimeout(300);
  await page.close();

  const again = await context.newPage();
  await again.goto("/");
  await expect(again.locator(".continue-card")).toContainText("Rumah");
  await expect(edited(again)).toContainText("diubah baru saja");
  await expect(again.locator(".saved-mark")).toHaveText("Tersimpan di browser ini");
  await age(again, { Rumah: 10 });
  await expect(edited(again)).toContainText("diubah 10 menit yang lalu");
  await expect(again.locator(MAIN)).toHaveText("Lanjutkan di Paket");
  await again.locator(MAIN).click();
  await expect(again).toHaveURL(/#paket$/);
  // Membuka saja bukan perubahan.
  await visit(again, "beranda");
  await expect(edited(again)).toContainText("diubah 10 menit yang lalu");
  await visit(again, "solusi");
  await again.getByRole("button", { name: /^Tambah biopori/i }).click();
  await visit(again, "beranda");
  await expect(edited(again)).toContainText("diubah baru saja");
});

test("beberapa proyek: yang terakhir diubah di depan, dan dibuka di langkahnya", async ({ page }) => {
  await ownLand(page, "Rumah");
  await addLand(page, "Sekolah");
  await addLand(page, "Masjid");
  await page.waitForTimeout(300);
  await visit(page, "beranda");
  await age(page, { Rumah: 5, Sekolah: 60 * 24 * 30, Masjid: 180 });
  await expect(cards(page).locator("strong")).toHaveText(["Rumah", "Masjid", "Sekolah"]);
  await expect(cards(page).first()).toContainText("Langkah Solusi · diubah 5 menit yang lalu");
  await expect(page.locator(".continue-card strong")).toHaveText("Rumah");
  // Membuka Sekolah tidak menggeser urutan, menambah solusi menggesernya.
  await cards(page).filter({ hasText: "Sekolah" }).click();
  await expect(page).toHaveURL(/#solusi$/);
  await visit(page, "beranda");
  await expect(cards(page).locator("strong")).toHaveText(["Rumah", "Masjid", "Sekolah"]);
  await cards(page).filter({ hasText: "Sekolah" }).click();
  await page.locator(MAIN).click();
  await visit(page, "beranda");
  await expect(cards(page).locator("strong")).toHaveText(["Sekolah", "Rumah", "Masjid"]);
  await page.locator(".home").getByRole("button", { name: "Lahan baru" }).click();
  await expect(page.getByRole("dialog").getByLabel("Nama proyek")).toBeVisible();
});

test("proyek dari versi sebelumnya tidak diberi waktu karangan", async ({ page }) => {
  await ownLand(page, "Lama");
  await page.waitForTimeout(300);
  await visit(page, "beranda");
  await age(page, { Lama: null });
  await expect(page.locator(".continue-card")).toContainText("Lama");
  await expect(page.locator(".continue-card")).not.toContainText("diubah");
  await expect(cards(page)).not.toContainText("diubah");
  await expect(page.locator(MAIN)).toHaveText("Lanjutkan di Solusi");
});

test("proyek yang dihapus atau diimpor kembali dengan waktu ubahnya sendiri", async ({ page }) => {
  await ownLand(page, "Rumah");
  await page.waitForTimeout(300);
  await visit(page, "beranda");
  await age(page, { Rumah: 60 * 24 * 2 });
  await expect(cards(page)).toContainText("diubah 2 hari yang lalu");
  await page.getByRole("button", { name: "Kelola Rumah" }).click();
  const backup = await download(page, () => page.getByRole("button", { name: "Unduh cadangan" }).click());
  await page.getByRole("button", { name: "Hapus Rumah" }).click();
  await expect(cards(page)).toHaveCount(0);
  await expect(page.locator(MAIN)).toHaveText("Hitung lahanku");
  await page.getByRole("button", { name: "Urungkan" }).click();
  await expect(cards(page)).toContainText("diubah 2 hari yang lalu");
  await page.getByRole("button", { name: "Kelola Rumah" }).click();
  await page.getByRole("button", { name: "Hapus Rumah" }).click();
  await page.locator("input[type=file]").setInputFiles({ name: backup.name, mimeType: "application/json", buffer: Buffer.from(backup.text) });
  await expect(cards(page)).toContainText("diubah 2 hari yang lalu");
});

test("gagal menyimpan diberi tahu sampai proyeknya benar-benar tersimpan, dan cadangannya bisa diunduh", async ({ page }) => {
  await ownLand(page, "Rumah");
  await expect(page.locator(".notice")).toHaveCount(0);
  await page.evaluate(() => {
    const original = IDBDatabase.prototype.transaction;
    window.repair = () => { IDBDatabase.prototype.transaction = original; };
    IDBDatabase.prototype.transaction = function transaction(stores, mode) {
      if (mode === "readwrite") throw new DOMException("penuh", "QuotaExceededError");
      return original.call(this, stores, mode);
    };
  });
  await visit(page, "solusi");
  await page.locator(MAIN).click();
  const warning = page.getByRole("alert").filter({ hasText: "Gagal menyimpan" });
  await expect(warning).toBeVisible();
  const backup = await download(page, () => warning.getByRole("button", { name: "Unduh cadangan" }).click());
  expect(JSON.parse(backup.text)).toMatchObject({ name: "Rumah", solutions: { tank: { count: 1 } } });
  await visit(page, "beranda");
  await expect(page.locator(".saved-mark")).toHaveCount(0);
  // Pengaturan lain yang berhasil disimpan tidak menghapus peringatan proyek.
  await page.evaluate(() => window.repair());
  await page.locator(".language").click();
  await page.waitForTimeout(300);
  await page.locator(".language").click();
  await expect(warning).toBeVisible();
  await visit(page, "solusi");
  await page.getByRole("button", { name: /^Tambah biopori/i }).click();
  await expect(warning).toHaveCount(0);
  await page.waitForTimeout(300);
  await page.reload();
  await expect(page.locator(".solution-biopore")).toContainText("1");
});

test("Beranda menyebut yang perlu dipantau dan membuka tempat yang paling mendesak", async ({ page }) => {
  await ownLand(page, "Rumah");
  await visit(page, "beranda");
  const line = page.locator(".continue-watch");
  await expect(line).toHaveText("4 tempat perlu dicek");
  const put = (list) => database(page, (_, settings, places) => {
    const day = (count) => { const date = new Date(); date.setDate(date.getDate() + count); return date.toLocaleDateString("sv"); };
    settings.put(places.map(({ id, kind, days, issue }) => ({ id, kind, name: "", checks: days.map((count) => ({ date: day(count), larvae: Boolean(issue), puddle: false })) })), "sites");
  }, list);
  await put([{ id: "a", kind: "pot", days: [] }, { id: "b", kind: "gutter", days: [-1], issue: true }]);
  await expect(line).toHaveText("1 rawan, 1 perlu dicek");
  await line.click();
  await expect(page.getByRole("button", { name: "Talang, Rawan" })).toHaveAttribute("aria-pressed", "true");
  await visit(page, "beranda");
  await put([{ id: "a", kind: "pot", days: [-6] }, { id: "b", kind: "gutter", days: [0] }]);
  await expect(line).toHaveText("Cek berikutnya hari ini");
  await put([{ id: "a", kind: "pot", days: [-5] }, { id: "b", kind: "gutter", days: [0] }]);
  await expect(line).toHaveText("Cek berikutnya besok");
  await put([{ id: "a", kind: "pot", days: [-21, -14, -7, 0] }]);
  await expect(line).toHaveText("Semua pantauan selesai");
  await put([]);
  await expect(page.locator(".continue-card")).toBeVisible();
  await expect(line).toHaveCount(0);
});

for (const [width, height] of [[1366, 768], [390, 844], [320, 568]]) {
  test(`${width} x ${height}: batas biaya dan lahan terlihat sebagai tombol dan membuka isiannya sendiri`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await ownLand(page, "Rumah");
    await visit(page, "solusi");
    for (const [name, field, value, shown] of [["Biaya", "Batas biaya, rupiah", "5000000", "dari 5 jt"], ["Lahan", "Batas lahan, m²", "10", "dari 10 m²"]]) {
      const button = page.getByRole("group", { name: "Ubah batas biaya dan lahan" }).getByRole("button", { name });
      await expect(button.locator(".limit-chip")).toHaveText("Atur batas");
      await button.click();
      await expect(page.getByLabel(field)).toBeFocused();
      await page.keyboard.type(value);
      await page.getByRole("dialog").getByRole("button", { name: "Selesai" }).click();
      await expect(button.locator(".limit-chip")).toHaveText(shown);
      await expect(button.locator(".limit-chip svg")).toBeVisible();
    }
  });
}

test("cadangan membawa catatan Pantau, dan impornya bisa diurungkan", async ({ page, browser }) => {
  await ownLand(page, "Rumah");
  await visit(page, "pantau");
  await page.getByRole("button", { name: "Catat hasil cek" }).click();
  for (let count = 0; count < 2; count += 1) await page.getByRole("button", { name: "Tidak", exact: true }).click();
  await expect(page.locator(".safe-weeks")).toHaveText("1 dari 4 minggu aman");
  await expect(page.locator(".toast")).toBeVisible();
  await page.waitForTimeout(1100);
  await visit(page, "beranda");
  await expect(page.locator(".toast")).toHaveCount(0);
  await page.getByRole("button", { name: "Kelola Rumah" }).click();
  const backup = await download(page, () => page.getByRole("button", { name: "Unduh cadangan" }).click());
  // Laporan menyediakan berkas yang sama.
  await visit(page, "laporan");
  const fromReport = await download(page, () => page.getByRole("button", { name: "Unduh cadangan JSON" }).click());
  expect(fromReport.name).toBe(backup.name);
  expect(JSON.parse(fromReport.text)).toEqual(JSON.parse(backup.text));
  await visit(page, "beranda");
  const place = await page.evaluate(() => document.querySelector(".continue-card")?.textContent ?? "");
  expect(place).toContain("Rumah");

  const other = await (await browser.newContext({ serviceWorkers: "block", reducedMotion: "reduce", locale: "id-ID", baseURL: new URL(page.url()).origin })).newPage();
  await other.goto(page.url());
  await other.locator("input[type=file]").setInputFiles({ name: backup.name, mimeType: "application/json", buffer: Buffer.from(fromReport.text) });
  await expect(cards(other)).toHaveCount(1);
  await visit(other, "pantau");
  await expect(other.getByRole("button", { name: /, Membaik$|, Aman$/ })).toHaveCount(1);
  await other.context().close();
});

test("ketukan ganda di tombol utama tidak melewati layar berikutnya", async ({ page }) => {
  await page.goto("/");
  await page.locator(MAIN).click();
  await page.getByLabel("Luas atap").fill("80 m2");
  await page.locator(MAIN).dblclick();
  await expect(page).toHaveURL(/#lahan$/);
  await expect(page.locator("h1")).toContainText("Lahanku, 80 m²");
  await page.locator(MAIN).dblclick();
  await expect(page).toHaveURL(/#solusi$/);
  await page.locator(MAIN).dblclick();
  await expect(page.locator(MAIN)).toHaveText("Lanjut: bandingkan paket");
  await page.locator(MAIN).dblclick();
  await expect(page).toHaveURL(/#paket$/);
  await page.locator(MAIN).dblclick();
  await expect(page).toHaveURL(/#laporan$/);
  await expect(page.locator(MAIN)).toHaveText("Tangki sudah terpasang");
  await page.locator(MAIN).dblclick();
  await expect(page).toHaveURL(/#laporan$/);
  await expect(page.locator(".job-pictures .is-installed")).toHaveCount(1);
});

for (const [width, height] of [[1440, 900], [390, 844]]) {
  test(`${width} x ${height}: lahan contoh di Beranda membuka proyek contoh, dan hilang setelah ada proyek`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const wide = width > 759;
    const card = page.locator(wide ? ".empty-panel" : ".sample-card");
    const box = await card.boundingBox();
    if (wide) {
      const above = await page.locator(".panel.home").boundingBox();
      expect(Math.abs(box.x - above.x)).toBeLessThan(1);
      expect(Math.abs(box.width - above.width)).toBeLessThan(1);
    } else expect(box.y).toBeGreaterThan((await page.locator(".projects > p").first().boundingBox()).y);
    await (wide ? page.getByRole("button", { name: "Buka proyek contoh" }) : card).click();
    await expect(page.locator("h1")).toContainText("10.100");
    await expect(page).toHaveURL(/#lahan$/);
    await addLand(page, "Rumah");
    await visit(page, "beranda");
    await expect(card).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Buka proyek contoh" })).toBeVisible();
  });
}

test("planet punya gambar pembuka selama gambar aslinya belum sampai", async ({ page }) => {
  let release;
  const held = new Promise((resolve) => { release = resolve; });
  await page.route("**/bola*.webp", async (route) => { await held; await route.continue(); });
  await page.goto("/");
  const cover = page.locator(".planet-cover");
  await expect(cover).toHaveClass(/is-sharp/);
  await expect.poll(() => cover.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
  await page.waitForTimeout(500);
  release();
  await expect(cover).toHaveClass(/is-done/);
  await expect(cover).toHaveCSS("opacity", "0");
});

test.describe("gerak tombol", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });
  test("membesar saat disentuh kursor, dan tidak bergerak kalau pengguna meminta gerak dikurangi", async ({ page }) => {
    await page.goto("/");
    const button = page.getByRole("button", { name: "Proyek baru" });
    await button.hover();
    await expect(button).toHaveCSS("scale", "1.025");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(button).toHaveCSS("scale", "none");
  });
});
