import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { download, expectNoSideScroll, installAll, MAIN, printed, visit, watchErrors, withPlan } from "./helpers.js";

test.use({ serviceWorkers: "block", contextOptions: { reducedMotion: "reduce" } });

// Angka besar ditulis dua kali: yang beranimasi untuk mata, dan nilai akhirnya untuk pembaca layar.
const big = (page) => page.locator("h1 .big-number .sr-only");
const word = (page) => page.locator("h1 .big-number");

test("lahan contoh: 10.100 liter di 50 mm, 20.200 di 100 mm, dan 0 di 0 mm", async ({ page }) => {
  await page.goto("/");
  await expect(big(page)).toHaveText("10.100");
  const slider = page.getByRole("slider");
  await slider.fill("100");
  await expect(big(page)).toHaveText("20.200");
  await slider.fill("0");
  await expect(big(page)).toHaveText("0");
  await slider.fill("1");
  await expect(big(page)).toHaveText("202");
});

test("C dan luas yang salah ditolak, dan hitungan kembali ke nilai sebelumnya", async ({ page }) => {
  await page.goto("/#lahan");
  const c = page.getByLabel("Koefisien C", { exact: true }).first();
  for (const wrong of ["1,2", "abc", ""]) {
    await c.fill(wrong);
    await expect(c).toHaveAttribute("aria-invalid", "true");
    await expect(big(page)).toHaveText("10.100");
  }
  await c.fill("1");
  await expect(big(page)).toHaveText("10.700");
  await c.fill("0");
  await expect(big(page)).toHaveText("4.700");
});

test("lahan sendiri: kosong, tambah zona, hujan lain, hapus, dan urungkan", async ({ page }) => {
  await page.goto("/#lahan");
  await page.getByRole("button", { name: "Pakai lahanku" }).click();
  const sheet = page.getByRole("dialog");
  const addRoof = page.getByRole("button", { name: "Tambah atap" });
  await addRoof.click();
  await expect(page.getByRole("alert").filter({ hasText: "Isi luasnya dengan angka lebih dari 0." })).toBeVisible();
  await page.getByLabel("Luas atap").fill("0");
  await addRoof.click();
  await expect(addRoof).toBeVisible();
  await page.getByLabel("Luas atap").fill("0,5");
  await addRoof.click();
  await expect(big(page)).toHaveText("21");

  await page.getByLabel("Luas").fill("10000");
  await expect(big(page)).toHaveText("425.000");
  await page.getByRole("radio", { name: "Lainnya" }).click();
  await sheet.getByRole("textbox").first().fill("73,5");
  await sheet.getByRole("textbox").nth(1).fill("BMKG");
  await sheet.getByRole("button", { name: "Selesai" }).click();
  await expect(big(page)).toHaveText("624.750");

  await page.getByRole("button", { name: /^Hapus/ }).click();
  await expect(page.getByRole("heading", { name: "Apa yang ada di lahanmu?" })).toBeVisible();
  await page.getByRole("button", { name: "Urungkan" }).click();
  await expect(big(page)).toHaveText("624.750");
});

test("batas yang lewat diberi tahu, dan proyek tetap ada setelah dimuat ulang", async ({ page }) => {
  await page.goto("/#solusi");
  await expect(big(page)).toHaveText("5.234");
  await page.getByRole("button", { name: "Tambah tangki" }).click();
  await expect(page.locator(".warnings")).toContainText("Lewat batas biaya");
  await expect(page.locator(".warnings")).toContainText("Lewat batas lahan");
  await expect(big(page)).toHaveText("3.234");
  await page.waitForTimeout(300);
  await page.reload();
  await expect(big(page)).toHaveText("3.234");
  await page.getByRole("button", { name: "Ubah tangki" }).click();
  await page.getByRole("dialog").getByLabel("Isi, m³").fill("1");
  await expect(big(page)).toHaveText("5.234");
});

for (const [width, height] of [[1366, 650], [390, 844]]) {
  test(`${width} x ${height}: harga dan batas biaya boleh diketik dengan titik, dan yang meragukan ditolak`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/#solusi");
    const sheet = page.getByRole("dialog");
    const price = sheet.getByLabel("Harga satu unit, rupiah");
    const type = async (field, text) => { await field.click(); await field.press("ControlOrMeta+a"); await field.pressSequentially(text); };
    await page.getByRole("button", { name: "Ubah tangki" }).click();
    await type(price, "3.500.000");
    await price.blur();
    await expect(price).toHaveValue("3.500.000");
    await expect(price).toHaveAttribute("aria-invalid", "false");

    // "500.00" tidak boleh meninggalkan harga Rp500: harganya kembali ke yang sebelumnya.
    await type(price, "500.00");
    await expect(sheet.getByRole("alert").filter({ hasText: "Tulis rupiah penuh" })).toBeVisible();
    await sheet.getByRole("button", { name: "Selesai" }).click();
    const limits = page.locator(".limits");
    await expect(limits).toContainText("Rp9 jt");

    await limits.getByRole("button", { name: "Biaya" }).click();
    const budget = sheet.getByLabel("Batas biaya, rupiah");
    await type(budget, "3.000.000.000");
    await expect(budget).toHaveAttribute("aria-invalid", "true");
    await type(budget, "Rp 12.500.000");
    await expect(budget).toHaveAttribute("aria-invalid", "false");
    await sheet.getByRole("button", { name: "Selesai" }).click();
    await expect(limits).toContainText("12,5 jt");
    await page.waitForTimeout(300);
    await page.reload();
    await expect(limits).toContainText("Rp9 jt");
    await expect(limits).toContainText("12,5 jt");
  });
}

test("bahasa Inggris: harga dengan koma dan luas ribuan terbaca utuh", async ({ page }) => {
  await page.goto("/#solusi");
  await page.locator(".language").click();
  const sheet = page.getByRole("dialog");
  await page.getByRole("button", { name: /^Edit .*tank/i }).click();
  const price = sheet.getByLabel("Price per unit, rupiah");
  await price.fill("3,500,000");
  await price.blur();
  await expect(price).toHaveValue("3,500,000");
  await page.keyboard.press("Escape");
  await expect(page.locator(".limits")).toContainText("Rp9");
  await visit(page, "lahan");
  const size = page.locator(".zone-fields input").first();
  await size.fill("1,500");
  await expect(big(page)).toHaveText("72,200");
  await size.fill("1.5");
  await expect(big(page)).toHaveText("4,768");
});

test("daftar paket bisa diurutkan, dipilih, dan dijadikan rencana", async ({ page }) => {
  await page.goto("/#paket-daftar");
  await expect(page.locator("tbody tr")).toHaveCount(7);
  await page.getByRole("button", { name: "Urutkan menurut biaya" }).click();
  await expect(page.locator("tbody tr").first()).toContainText("Rp2,5 jt");
  await page.getByRole("button", { name: "Pilih Tangki, sumur", exact: true }).click();
  await expect(big(page)).toHaveText("6.404");
  await page.getByRole("button", { name: "Jadikan rencana" }).click();
  await expect(page.locator(".job-pictures button")).toHaveCount(2);
  await visit(page, "laporan-cek");
  await expect(big(page)).toHaveText("37%");
});

test("geser gelembung di HP dengan tombol panah", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#paket");
  await expect(big(page)).toHaveText("5.234");
  await page.getByRole("button", { name: "Sebelumnya" }).click();
  await expect(big(page)).toHaveText("6.404");
  await expect(page.getByRole("img", { name: "Paket 3 dari 4" })).toBeVisible();
});

test("laporan: PDF membuka jendela cetak, dan pengingat mengikuti keadaan di Pantau", async ({ page }) => {
  await withPlan(page);
  await page.getByRole("tab", { name: "Cek" }).click();
  await expect(big(page)).toHaveText("48%");
  expect(await printed(page)).toContain("5.234 liter");
  await expect(page.getByRole("button", { name: /ICS|HTML/ })).toHaveCount(0);
  await page.getByRole("link", { name: "Lengkapi: Pengingat pantau terpasang" }).click();
  await page.getByRole("button", { name: "Alas pot, Perlu Cek" }).click();
  await page.getByRole("button", { name: "Pasang pengingat" }).click();
  await visit(page, "laporan-cek");
  await expect(page.locator(".report-checks")).not.toContainText("Perlu dilengkapi");
});

test("cadangan JSON kembali utuh, dan berkas rusak ditolak", async ({ page }) => {
  await withPlan(page);
  await visit(page, "beranda");
  await page.getByRole("button", { name: /^Kelola|^Atur/ }).click();
  const backup = await download(page, () => page.getByRole("dialog").getByRole("button", { name: /cadangan/i }).click());
  await page.getByRole("dialog").getByRole("button", { name: /^Hapus/ }).click();
  await expect(page.locator(".project-open")).toHaveCount(0);
  const input = page.locator("input[type=file]");
  await input.setInputFiles({ name: "rusak.json", mimeType: "application/json", buffer: Buffer.from("{}") });
  await expect(page.locator(".projects [role=alert]")).not.toBeEmpty();
  await input.setInputFiles({ name: backup.name, mimeType: "application/json", buffer: Buffer.from(backup.text) });
  await expect(page.locator(".project-open")).toHaveCount(1);
  await page.getByRole("button", { name: /^Kelola|^Atur/ }).click();
  const again = await download(page, () => page.getByRole("dialog").getByRole("button", { name: /cadangan/i }).click());
  expect(JSON.parse(again.text)).toEqual(JSON.parse(backup.text));
});

/** Menjawab pertanyaan cek satu per satu, sambil memastikan urutannya. */
async function answer(page, ...answers) {
  for (const [question, choice] of answers) await page.getByRole("group", { name: question }).getByRole("button", { name: choice, exact: true }).click();
}

test("rencana mengisi Pantau setelah dipasang: ditandai, ada yang diperiksa, dan tempat yang sudah dicek tidak hilang", async ({ page }) => {
  await page.goto("/#paket");
  await page.getByRole("button", { name: "Jadikan rencana" }).click();
  await expect(page).toHaveURL(/#laporan$/);
  await visit(page, "pantau");
  await page.getByRole("button", { name: "Sumur resapan, Rencana" }).click();
  await expect(word(page)).toHaveText("Pasang");
  await expect(page.getByRole("button", { name: "Catat hasil cek" })).toHaveCount(0);
  await page.getByRole("button", { name: "Buka daftar kerja" }).click();
  await expect(page).toHaveURL(/#laporan$/);
  await installAll(page);
  await page.getByRole("button", { name: "Pantau lahanku" }).click();
  await expect(page).toHaveURL(/#pantau$/);
  const cards = page.locator(".site-card");
  await expect(cards).toHaveCount(6);
  await expect(page.locator(".watch-plan")).toContainText("Dari rencana");
  await expect(page.locator(".watch-plan")).toContainText("bak kontrol bebas jentik");
  await page.getByRole("button", { name: "Alas pot, Perlu Cek" }).click();
  await expect(page.locator(".watch-plan")).toHaveCount(0);
  await page.getByRole("button", { name: "Sumur resapan, Perlu Cek" }).click();
  await page.getByRole("button", { name: "Catat hasil cek" }).click();
  await answer(page, ["Masih ada genangan?", "Tidak"], ["Ada jentik?", "Tidak"]);
  await expect(page.getByRole("button", { name: "Sumur resapan, Aman" })).toBeVisible();

  await page.evaluate(() => { location.hash = "paket-daftar"; });
  await page.getByRole("button", { name: "Pilih Tangki", exact: true }).click();
  await page.getByRole("button", { name: "Jadikan rencana" }).click();
  await page.waitForTimeout(300);
  await page.goto("/#pantau");
  await page.reload();
  await expect(cards).toHaveCount(5);
  await expect(page.getByRole("button", { name: /^Rain garden/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Sumur resapan, Aman" }).click();
  await expect(page.locator(".watch-plan")).toHaveCount(0);
  await page.getByRole("button", { name: "Tangki hujan, Perlu Cek" }).click();
  await expect(page.locator(".watch-plan")).toContainText("Tangki dikuras tiap 7 hari");
});

test("tangki juga ditanya tutupnya, dan yang ditemukan ditulis di layar serta laporan", async ({ page }) => {
  await page.goto("/#pantau");
  await page.getByRole("button", { name: "Tangki hujan, Perlu Cek" }).click();
  await page.getByRole("button", { name: "Catat hasil cek" }).click();
  await answer(page, ["Masih ada genangan?", "Ya"]);
  await page.getByRole("button", { name: "Pertanyaan sebelumnya" }).click();
  await answer(page, ["Masih ada genangan?", "Tidak"], ["Ada jentik?", "Tidak"], ["Tutupnya rapat?", "Tidak"]);
  await expect(word(page)).toHaveText("Tutup");
  await expect(page.locator(".watch-reason")).toContainText("Tutup tidak rapat. Tutup rapat hari ini");
  await expect(page.getByRole("button", { name: "Sudah ditutup" })).toBeVisible();
  expect(await printed(page)).toContain("tutup tidak rapat");

  await page.getByRole("button", { name: "Alas pot, Perlu Cek" }).click();
  await page.getByRole("button", { name: "Catat hasil cek" }).click();
  await page.getByRole("button", { name: "Batal" }).click();
  await page.getByRole("button", { name: "Catat hasil cek" }).click();
  await page.getByRole("button", { name: "Tidak", exact: true }).dblclick();
  await expect(page.getByRole("group", { name: "Ada jentik?" })).toBeVisible();
});

test("tempat dan hasil cek dari versi sebelumnya tetap terbaca", async ({ page }) => {
  await page.goto("/#pantau");
  await expect(page.locator(".site-card")).toHaveCount(4);
  await page.evaluate(() => new Promise((resolve, reject) => {
    const today = new Date().toLocaleDateString("sv");
    const request = indexedDB.open("tirta-sehat");
    request.onsuccess = () => {
      const work = request.result.transaction("settings", "readwrite");
      work.objectStore("settings").put([
        { id: "a", kind: "tank", name: "Tangki belakang", checks: [{ date: today, larvae: true }] },
        { id: "b", kind: "pot", name: "", checks: [{ date: today, larvae: false }] },
      ], "sites");
      work.oncomplete = () => { request.result.close(); resolve(); };
      work.onabort = reject;
    };
  }));
  await page.reload();
  await expect(page.getByRole("button", { name: "Alas pot, Aman" })).toBeVisible();
  await expect(page.locator(".watch-reason")).toContainText("Ada jentik. Kuras dan sikat hari ini");
  await page.goto("/#paket");
  await page.getByRole("button", { name: "Jadikan rencana" }).click();
  await expect(page).toHaveURL(/#laporan$/);
  await visit(page, "pantau");
  await expect(page.locator(".site-card")).toHaveCount(4);
  await expect(page.locator(".watch-plan")).toContainText("Dari rencana");
  await expect(page.getByRole("button", { name: "Tangki belakang, Rawan" })).toBeVisible();
});

test("pantau: catat hasil, urungkan, ada jentik, tambah dan hapus tempat", async ({ page }) => {
  await page.goto("/#pantau");
  await expect(word(page)).toHaveText("Cek dulu");
  await page.getByRole("button", { name: "Catat hasil cek" }).click();
  await answer(page, ["Masih ada genangan?", "Tidak"], ["Ada jentik?", "Tidak"]);
  await expect(word(page)).toHaveText("7 hari");
  await expect(page.locator(".watch-status")).toHaveText("Aman · Bebas Jentik");
  await page.getByRole("button", { name: "Urungkan" }).click();
  await expect(word(page)).toHaveText("Cek dulu");
  await page.getByRole("button", { name: "Catat hasil cek" }).click();
  await answer(page, ["Masih ada genangan?", "Tidak"], ["Ada jentik?", "Ya"]);
  await expect(word(page)).toHaveText("Kuras");
  await expect(page.getByRole("button", { name: "Alas pot, Rawan" })).toBeVisible();
  await page.waitForTimeout(300);
  await page.reload();
  await expect(word(page)).toHaveText("Kuras");
  await page.getByRole("button", { name: "Sudah dikuras" }).click();
  await answer(page, ["Masih ada genangan?", "Tidak"], ["Ada jentik?", "Tidak"]);
  await expect(page.locator(".watch-status")).toHaveText("Membaik · Tetap Waspada");

  await page.getByRole("button", { name: "Atur tempat" }).click();
  await page.getByLabel("Nama tempat").fill("Bak mandi");
  await page.getByRole("button", { name: "Tambah tempat" }).click();
  await expect(page.getByRole("button", { name: "Bak mandi, Perlu Cek" })).toBeVisible();
  await page.getByRole("button", { name: "Atur tempat" }).click();
  await page.getByRole("button", { name: "Hapus Bak mandi" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Bak mandi, Perlu Cek" })).toHaveCount(0);
});

/** Mengganti tempat di Pantau. days: hari cek dihitung dari hari ini, temuan genangan kalau ada di issues. */
async function putSites(page, sites) {
  await page.evaluate((list) => new Promise((resolve, reject) => {
    const day = (count) => { const date = new Date(); date.setDate(date.getDate() + count); return date.toLocaleDateString("sv"); };
    const saved = list.map(({ days, issues = [], ...site }) => ({ name: "", ...site, checks: days.map((count) => ({ date: day(count), larvae: false, puddle: issues.includes(count) })) }));
    const request = indexedDB.open("tirta-sehat");
    request.onsuccess = () => {
      const work = request.result.transaction("settings", "readwrite");
      work.objectStore("settings").put(saved, "sites");
      work.oncomplete = () => { request.result.close(); resolve(); };
      work.onabort = reject;
    };
  }), sites);
  await page.reload();
}

for (const [width, height] of [[1366, 650], [390, 844], [320, 568]]) {
  test(`${width} x ${height}: pantauan selesai setelah empat minggu aman, bisa berhenti, diurungkan, dan dimulai lagi`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/#pantau");
    await expect(page.locator(".site-card")).toHaveCount(4);
    await putSites(page, [{ id: "a", kind: "pot", days: [-28, -21, -14, -7], issues: [-28] }]);
    const weeks = page.locator(".safe-weeks");
    await expect(weeks).toHaveText("3 dari 4 minggu aman");
    await expect(page.locator(".watch-reason")).toContainText("Belum diketahui masih aman atau tidak. Telur jadi nyamuk");
    await page.getByRole("button", { name: "Catat hasil cek" }).click();
    await answer(page, ["Masih ada genangan?", "Tidak"], ["Ada jentik?", "Tidak"]);
    await expect(word(page)).toHaveText("Selesai");
    await expect(weeks).toHaveText("4 dari 4 minggu aman");
    await expect(page.locator(".week small")).toHaveCount(4);
    await expectNoSideScroll(page, "selesai");
    if (width === 390) expect((await new AxeBuilder({ page }).analyze()).violations.map(({ id }) => id)).toEqual([]);
    await expect(page.getByText("Status aman tidak menjamin bebas jentik.")).toBeAttached();

    await page.getByRole("button", { name: "Berhenti", exact: true }).click();
    await expect(page.locator(".headline-label")).toHaveText("Alas pot, tidak dipantau lagi");
    await page.getByRole("button", { name: "Urungkan" }).click();
    await page.getByRole("button", { name: "Berhenti", exact: true }).click();
    await page.waitForTimeout(300);
    await page.reload();
    await expect(page.getByRole("button", { name: "Alas pot, Selesai" })).toBeVisible();
    await page.getByRole("button", { name: "Pantau lagi" }).click();
    await expect(weeks).toHaveText("0 dari 4 minggu aman");
    await page.getByRole("button", { name: "Catat hasil cek" }).click();
    await answer(page, ["Masih ada genangan?", "Tidak"], ["Ada jentik?", "Tidak"]);
    await expect(weeks).toHaveText("1 dari 4 minggu aman");
  });
}

test("Unduh PDF di Pantau membuka jendela cetak dengan hasil tiap minggu, dan terlihat tanpa menggulir di HP", async ({ page }) => {
  await page.addInitScript(() => { window.print = () => { window.top.printed = document.body.innerText; }; });
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/#pantau");
  await expect(page.locator(".site-card")).toHaveCount(4);
  await putSites(page, [{ id: "a", kind: "pot", days: [-21, -14, -7, 0] }, { id: "b", kind: "well", days: [-21, 0], issues: [-21] }]);
  const button = page.getByRole("button", { name: "Unduh PDF" });
  await expect(button).toBeInViewport({ ratio: 1 });
  await button.click();
  await expect.poll(() => page.evaluate(() => window.printed ?? "")).toContain("Hasil tiap minggu");
  const text = await page.evaluate(() => window.printed);
  for (const part of ["Selesai", "masih ada genangan", "tidak dicek", "1 dari 4 minggu aman"]) expect(text).toContain(part);
});

test("cek berulang di hari yang sama mengubah hasil, dan minggu berikutnya belum menyala", async ({ page }) => {
  await page.goto("/#pantau");
  await expect(page.locator(".week-1")).toHaveText("Minggu 1mulai saat dicek");
  await page.getByRole("button", { name: "Catat hasil cek" }).click();
  await answer(page, ["Masih ada genangan?", "Tidak"], ["Ada jentik?", "Tidak"]);
  for (let count = 0; count < 2; count += 1) {
    await expect(page.locator(".watch-reason")).toHaveText(/^Minggu 1 aman\. Cek lagi mulai \d+ \S+\.$/);
    await expect(page.locator(".safe-weeks")).toHaveText("1 dari 4 minggu aman");
    await expect(page.locator(".week.is-now")).toHaveCount(0);
    await expect(page.locator(".week small")).toHaveCount(4);
    await expect(page.locator(".watch-count")).toContainText("1 dari 4 tempat sudah dicek minggu ini");
    await page.getByRole("button", { name: "Ubah hasil cek" }).click();
    await answer(page, ["Masih ada genangan?", "Tidak"], ["Ada jentik?", "Tidak"]);
  }
  await page.getByRole("button", { name: "Ubah hasil cek" }).click();
  await answer(page, ["Masih ada genangan?", "Ya"], ["Ada jentik?", "Tidak"]);
  await expect(page.locator(".week.is-issue")).toHaveText(/^Minggu 1\d+/);
  // Temuan tidak menahan jadwal: Minggu 2 tetap punya tanggal, sama dengan yang tertulis di keterangannya.
  await expect(page.locator(".watch-reason")).toHaveText(/Kuras hari ini\. Cek lagi Minggu 2, mulai \d+ \S+\.$/);
  await expect(page.locator(".week-2")).toHaveText(/^Minggu 2\d+/);
  await expect(page.locator(".week.is-now")).toHaveCount(0);
  await page.getByRole("button", { name: "Urungkan" }).click();
  await expect(page.locator(".safe-weeks")).toHaveText("1 dari 4 minggu aman");
});

for (const [width, height] of [[1366, 768], [390, 844], [320, 568]]) {
  test(`${width} x ${height}: pengingat terpasang di TIRTA, muncul saat waktunya, dan mati sendiri`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/#pantau");
    await expect(page.locator(".site-card")).toHaveCount(4);
    await putSites(page, [{ id: "a", kind: "pot", days: [-2] }, { id: "b", kind: "well", days: [-1] }]);
    await page.getByRole("button", { name: "Sumur resapan, Aman" }).click();
    let files = 0;
    page.on("download", () => { files += 1; });
    await page.getByRole("button", { name: "Pasang pengingat" }).click();
    await expect(page.getByText(/^Pengingat terpasang, cek \d+ \S+\. Muncul saat kamu membuka TIRTA\.$/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Pengingat terpasang" })).toHaveAttribute("aria-pressed", "true");
    await page.waitForTimeout(300);
    await page.reload();
    await page.getByRole("button", { name: "Sumur resapan, Aman" }).click();
    await page.getByRole("button", { name: "Pengingat terpasang" }).click();
    await expect(page.getByRole("button", { name: "Pasang pengingat" })).toHaveAttribute("aria-pressed", "false");
    expect(files).toBe(0);

    // Yang lebih mendesak tanpa pengingat tidak ikut diingatkan. Tombolnya membuka tempat yang benar.
    await putSites(page, [{ id: "a", kind: "pot", days: [-20] }, { id: "b", kind: "well", days: [-8], remind: true }]);
    await visit(page, "beranda");
    await expect(page.locator(".is-reminder")).toContainText("Pengingat: waktunya cek Sumur resapan.");
    await expectNoSideScroll(page, "pengingat");
    if (width === 390) expect((await new AxeBuilder({ page }).analyze()).violations.map(({ id }) => id)).toEqual([]);
    await expect(page.locator(".menu-mark:visible")).toHaveCount(1);
    await page.getByRole("button", { name: "Cek sekarang" }).click();
    await expect(page.locator(".headline-label")).toContainText("Sumur resapan");
    await page.getByRole("button", { name: "Catat hasil cek" }).click();
    await answer(page, ["Masih ada genangan?", "Tidak"], ["Ada jentik?", "Tidak"]);
    await expect(page.locator(".menu-mark:visible")).toHaveCount(0);
    await visit(page, "beranda");
    await expect(page.locator(".is-reminder")).toHaveCount(0);
  });
}

for (const [width, height] of [[1366, 650], [390, 844], [320, 568]]) {
  test(`${width} x ${height}: Siaga Hujan dijawab tiap langkah, hasilnya bisa diubah, dicetak, dan masuk laporan Pantau`, async ({ page }) => {
    await page.addInitScript(() => { window.print = () => { window.top.printed = document.body.innerText; }; });
    await page.setViewportSize({ width, height });
    await page.goto("/#panduan");
    const step = (name, choice) => page.getByRole("group", { name }).getByRole("button", { name: choice, exact: true }).click();
    await step(/sepatu/, "Aman");
    await step(/Kuras wadah/, "Ada masalah");
    await step(/daun/, "Aman");
    await step(/tutup tangki/, "Ada masalah");
    await expect(page.locator("h1")).toContainText("2 masalah");
    await expect(page.locator(".guide-card")).toContainText("Kuras semua wadah dan alas pot yang masih berisi air.");
    await expectNoSideScroll(page, "hasil");
    if (width !== 320) expect((await new AxeBuilder({ page }).analyze()).violations.map(({ id }) => id)).toEqual([]);
    await page.waitForTimeout(300);
    await page.reload();
    await expect(page.locator("h1")).toContainText("2 masalah");
    await page.getByRole("button", { name: /^Cek tutup tangki/ }).click();
    await step(/tutup tangki/, "Aman");
    await expect(page.locator("h1")).toContainText("1 masalah");
    await page.getByRole("button", { name: "Unduh PDF" }).click();
    await expect.poll(() => page.evaluate(() => window.printed ?? "")).toContain("Kuras semua wadah");
    await page.getByRole("button", { name: "Mulai lagi" }).click();
    await expect(page.getByRole("group", { name: /sepatu/ })).toBeVisible();
    await visit(page, "pantau");
    expect(await printed(page)).toContain("Ada masalah: kuras wadah terbuka dan alas pot");
  });
}

test("panduan: semua aman lanjut ke Pantau, peringatan terbuka, dan Solusi dan Dasar punya langkah berikutnya", async ({ page }) => {
  await page.goto("/#panduan");
  for (let count = 0; count < 4; count += 1) await page.getByRole("group").getByRole("button", { name: "Aman", exact: true }).click();
  await expect(page.locator("h1")).toContainText("Beres");
  await expect(page.getByText("Semua aman", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Jalan basah/ }).click();
  await expect(page.getByText("Lewat jalan lain")).toBeVisible();
  await page.getByRole("button", { name: "Lanjut cek di Pantau" }).click();
  await expect(page).toHaveURL(/#pantau$/);
  await visit(page, "panduan-dasar");
  await page.getByRole("button", { name: "Cek di Pantau" }).click();
  await expect(page).toHaveURL(/#pantau$/);
});

test("papan ketik saja, dari Beranda sampai Unduh PDF dan Pantau", async ({ page }) => {
  await page.addInitScript(() => { window.print = () => { window.top.printed = true; }; });
  const errors = watchErrors(page);
  await page.goto("/");
  const press = async (name, key = "Tab") => {
    const target = page.getByRole("button", { name });
    for (let count = 0; count < 60; count += 1) {
      if (await target.evaluate((element) => element === document.activeElement).catch(() => false)) break;
      await page.keyboard.press(key);
    }
    await expect(target).toBeFocused();
    await page.keyboard.press("Enter");
  };
  await press("Hitung lahanku");
  await page.getByRole("radio", { name: "Atap" }).waitFor();
  for (let count = 0; count < 60 && !(await page.getByLabel("Luas atap").evaluate((element) => element === document.activeElement)); count += 1) await page.keyboard.press("Tab");
  await page.keyboard.type("80");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Tambah zona" })).toBeFocused();
  // Tombol lanjut ada sebelum deretan tiang. Firefox tidak kembali ke awal halaman kalau Tab diteruskan.
  await press("Lanjut: pilih solusi", "Shift+Tab");
  for (const name of ["Pasang tangki dulu", "Lanjut: bandingkan paket", "Jadikan rencana", "Unduh PDF"]) await press(name);
  await expect.poll(() => page.evaluate(() => window.printed)).toBe(true);
  await press("Tangki sudah terpasang", "Shift+Tab");
  await press("Pantau lahanku", "Shift+Tab");
  await expect(page).toHaveURL(/#pantau$/);
  expect(errors).toEqual([]);
});

test("bahasa Inggris tersimpan dan mengubah atribut lang", async ({ page }) => {
  await page.goto("/");
  await page.locator(".language").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(big(page)).toHaveText("10,100");
  await page.waitForTimeout(300);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("dua tekanan panah yang cepat pindah dua langkah", async ({ page }) => {
  await page.goto("/#lahan");
  await page.getByRole("tab", { name: "Lahan" }).evaluate((tab) => {
    tab.focus();
    for (let count = 0; count < 2; count += 1) document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
  });
  await expect(page).toHaveURL(/#paket$/);
  await expect(page.locator("main.page-paket").getByRole("tab", { name: /Paket/ })).toBeFocused();
});

test("tombol panah berpindah langkah dan fokusnya tetap di tab", async ({ page }) => {
  await page.goto("/#lahan");
  await page.getByRole("tab", { name: "Lahan" }).focus();
  for (const name of [/Solusi/, /Paket/, /Laporan/, /Pantau/]) {
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name })).toBeFocused();
  }
});
for (const [width, height] of [[1366, 768], [390, 844], [360, 640]]) {
  test(`${width} x ${height}: pengguna baru mengisi lahannya sendiri, dari Beranda sampai Pantau`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const errors = watchErrors(page);
    const step = (name) => page.getByRole("tab", { name });
    const next = async (name) => {
      const button = page.locator(MAIN);
      await expect(button).toHaveText(name);
      await expect(button).toBeInViewport({ ratio: 1 });
      await button.click();
    };
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Coba contoh dulu" })).toBeInViewport({ ratio: 1 });
    await page.getByRole("slider").fill("100");
    await page.evaluate(() => scrollTo(0, 0));
    await next("Hitung lahanku");

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Apa yang ada di lahanmu?");
    await expect(page.getByText("Lahan contoh")).toHaveCount(0);
    await expect(step("Paket")).toHaveAccessibleName(/3 Paket ?, isi lahan dulu/);
    await expect(page.getByLabel("Luas atap")).toBeInViewport({ ratio: 1 });
    // Isiannya tidak boleh tertutup tombol yang menempel di bawah.
    await page.getByLabel("Luas atap").click({ trial: true, timeout: 3000 });
    await page.getByRole("radio", { name: "Beton" }).check();
    await page.getByLabel(/^Luas beton/).fill("60");
    await next("Tambah beton atau aspal");
    await expect(big(page)).toHaveText("5.400");
    await page.getByRole("button", { name: "Tambah zona" }).click();
    await page.getByRole("dialog").getByLabel("Luas").fill("80");
    await page.getByRole("dialog").getByRole("button", { name: "Tambah zona" }).click();
    await expect(big(page)).toHaveText("12.200");

    await next("Lanjut: pilih solusi");
    await expect(step("Lahan")).toHaveAccessibleName(/selesai/);
    await next("Pasang tangki dulu");
    await next("Lanjut: bandingkan paket");
    await next("Jadikan rencana");
    await expect(big(page)).toHaveText("12.200");
    await next("Tangki sudah terpasang");
    await expect(big(page)).toHaveText("11.200");
    await next("Pantau lahanku");
    await expect(page.getByRole("button", { name: "Tangki hujan, Perlu Cek" })).toHaveAttribute("aria-pressed", "true");
    await expect(step("Laporan")).toHaveAccessibleName(/selesai/);

    // Kembali ke Beranda, tombolnya membuka lahan yang tadi, juga setelah melihat contoh.
    await visit(page, "beranda");
    await page.getByRole("button", { name: "Buka proyek contoh" }).click();
    await expect(page.locator(".sample-bar")).toContainText("Lahan contoh");
    await visit(page, "beranda");
    await next("Lanjutkan di Pantau");
    await visit(page, "lahan");
    await expect(big(page)).toHaveText("12.200");
    await expect(page.locator(".sample-bar")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test("Beranda menampilkan lahan sendiri dan lahan contoh di layar pertama", async ({ page }) => {
  for (const [width, height] of [[360, 640], [390, 844], [1366, 768]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    for (const name of ["Hitung lahanku", "Coba contoh dulu"]) {
      await expect(page.getByRole("button", { name })).toBeInViewport({ ratio: 1 });
      await page.getByRole("button", { name }).click({ trial: true });
    }
  }
});

test("daftar kerja: angka turun tiap kali dipasang, bisa dibatalkan, dan tetap ada setelah dimuat ulang", async ({ page }) => {
  await withPlan(page);
  await expect(big(page)).toHaveText("10.100");
  await expect(page.locator(".headline-unit")).toHaveText("liter, target 5.234");
  await expect(page.locator(".job")).toContainText("Rp3 jt, contoh");
  await page.getByRole("button", { name: "Tangki sudah terpasang" }).click();
  await expect(big(page)).toHaveText("8.100");
  await expect(page.locator(".job-progress")).toContainText("1 dari 3 terpasang");
  await page.getByRole("button", { name: "Urungkan" }).click();
  await expect(big(page)).toHaveText("10.100");
  // Urutannya bebas: rain garden boleh lebih dulu.
  await page.getByRole("button", { name: "Rain garden, belum terpasang" }).click();
  await page.getByRole("button", { name: "Rain garden sudah terpasang" }).click();
  await expect(page.getByRole("button", { name: "Tangki sudah terpasang" })).toBeVisible();
  await installAll(page);
  await expect(big(page)).toHaveText("5.234");
  await expect(page.locator(".headline-unit")).toHaveText("liter, target tercapai");
  await page.waitForTimeout(300);
  await page.reload();
  await expect(big(page)).toHaveText("5.234");
  await page.getByRole("button", { name: "Sumur resapan, sudah terpasang" }).click();
  await page.getByRole("button", { name: "Batalkan tanda" }).click();
  await expect(page.locator(".job-progress")).toContainText("2 dari 3 terpasang");
  await visit(page, "pantau");
  await expect(page.getByRole("button", { name: "Sumur resapan, Rencana" })).toBeVisible();
});

test("usulan: isinya mengikuti pilihan, bisa diubah, dan dibuka di WhatsApp tanpa nomor", async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, "clipboard", { value: { writeText: async (text) => { window.copied = text; } } }); });
  await withPlan(page);
  await page.getByRole("button", { name: "Kirim usulan" }).click();
  const sheet = page.getByRole("dialog");
  const text = sheet.getByRole("textbox");
  await expect(text).toHaveValue(/^CONTOH: [\s\S]*Kepala Sekolah,[\s\S]*10\.100 liter[\s\S]*Rp8\.500\.000 \(memakai harga contoh[\s\S]*persetujuan/);
  await sheet.getByRole("radio", { name: "Ketua RT" }).click();
  await sheet.getByRole("radio", { name: "Dana" }).click();
  await expect(text).toHaveValue(/Ketua RT,[\s\S]*dukungan dana/);
  await text.fill("Halo & salam, 50% lebih kering?");
  const link = sheet.getByRole("link", { name: "Buka WhatsApp" });
  await expect(link).toHaveAttribute("href", `https://wa.me/?text=${encodeURIComponent("Halo & salam, 50% lebih kering?")}`);
  await sheet.getByRole("button", { name: "Salin teks" }).click();
  await expect(sheet.getByRole("status")).toHaveText("Tersalin");
  expect(await page.evaluate(() => window.copied)).toBe("Halo & salam, 50% lebih kering?");
  // Tulisan pengguna tidak hilang kalau lembarnya tertutup.
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Kirim usulan" }).click();
  await expect(text).toHaveValue("Halo & salam, 50% lebih kering?");
});

test("usulan: penerima bisa diisi sendiri tanpa menghapus tulisan pengguna", async ({ page }) => {
  await withPlan(page);
  await page.getByRole("button", { name: "Kirim usulan" }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByRole("radiogroup", { name: "Permintaan" })).toBeVisible();
  const text = sheet.getByLabel("Isi pesan, boleh diubah");
  await sheet.getByRole("radio", { name: "Isi sendiri" }).click();
  await expect(text).toHaveValue(/Yth\. Bapak\/Ibu,\n/);
  const who = sheet.getByLabel("Nama atau jabatan penerima");
  await who.fill("Pihak yang berwenang");
  await expect(text).toHaveValue(/Yth\. Pihak yang berwenang,\n/);
  await text.fill(`${await text.inputValue()}\nSalam dari kelas kami.`);
  await who.fill("Bu Lurah");
  await expect(text).toHaveValue(/Yth\. Bu Lurah,\n[\s\S]*Salam dari kelas kami\.$/);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Kirim usulan" }).click();
  await expect(who).toHaveValue("Bu Lurah");
  await expect(text).toHaveValue(/Yth\. Bu Lurah,\n[\s\S]*Salam dari kelas kami\.$/);
});

test("bukti: menit sebelum dan sesudah tersimpan, masuk laporan, dan tidak mengubah hitungan", async ({ page }) => {
  await withPlan(page);
  await page.getByRole("link", { name: /Ukur genangan dulu/ }).click();
  await page.getByRole("button", { name: "Catat sebelum dipasang" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("button", { name: "Simpan" }).click();
  await expect(sheet.getByRole("alert").filter({ hasText: "Isi angka lebih dari 0" })).toBeVisible();
  await sheet.getByLabel("Lama surut, menit").fill("45");
  await sheet.getByLabel(/^Tanggal/).fill("2999-01-01");
  await sheet.getByRole("button", { name: "Simpan" }).click();
  await expect(sheet.getByRole("alert").filter({ hasText: "paling lambat hari ini" })).toBeVisible();
  await sheet.getByLabel(/^Tanggal/).fill("2026-12-01");
  await sheet.getByLabel(/^Dalam genangan/).fill("2,5");
  await sheet.getByLabel(/^Tempat/).fill("Depan kelas");
  await sheet.getByRole("button", { name: "Simpan" }).click();
  await expect(page.locator(".proof-list")).toContainText("45 menit 1 Des 2026, Depan kelas, dalam 2,5 cm");

  await installAll(page);
  await visit(page, "laporan-bukti");
  await page.getByRole("button", { name: "Catat sesudah dipasang" }).click();
  await sheet.getByLabel("Lama surut, menit").fill("6");
  await sheet.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/45\s+6 menit/);
  await page.waitForTimeout(300);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/45\s+6 menit/);
  await visit(page, "laporan-cek");
  await expect(big(page)).toHaveText("48%");
  const report = await printed(page);
  for (const part of ["Uji genangan oleh pengguna", "45 menit (1 Desember 2026, Depan kelas, dalam 2,5 cm)", "bukan bukti sebab-akibat", "Sudah terpasang"]) expect(report).toContain(part);
  await visit(page, "laporan-bukti");
  await page.getByRole("button", { name: "Ubah: Sesudah dipasang" }).click();
  await sheet.getByRole("button", { name: "Hapus catatan" }).click();
  await expect(page.locator(".proof-list")).toContainText("Belum diukur");
});

test("tempat dari rencana lahan lain membuka daftar kerja lahan itu", async ({ page }) => {
  await withPlan(page);
  await visit(page, "beranda");
  await page.getByRole("button", { name: "Hitung lahanku" }).click();
  await visit(page, "pantau");
  await page.getByRole("button", { name: "Sumur resapan, Rencana" }).click();
  await page.getByRole("button", { name: "Buka daftar kerja" }).click();
  await expect(page.locator(".job-pictures button")).toHaveCount(3);
});
