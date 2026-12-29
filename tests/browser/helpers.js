import { expect } from "@playwright/test";

export const PAGES = ["beranda", "lahan", "lahan-proporsi", "solusi", "paket", "paket-daftar", "laporan", "laporan-bukti", "laporan-cek", "laporan-sumber", "pantau", "panduan", "panduan-dasar"];
export const SIZES = [[1440, 900], [1366, 650], [1200, 720], [820, 1100], [390, 844], [360, 640], [320, 568]];

/** Tombol utama halaman: di dalam dok di HP, di dalam halaman di laptop. */
export const MAIN = ":is(main, .dock) .main-button:not(.outline):visible";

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

/** Membuat lahan sendiri dengan atap 80 m², lewat Proyek baru di Beranda. */
export async function ownLand(page, name) {
  await page.goto("/");
  await addLand(page, name);
}

export async function addLand(page, name) {
  await visit(page, "beranda");
  await page.getByRole("button", { name: "Proyek baru" }).click();
  await page.getByLabel("Nama proyek").fill(name);
  await page.getByRole("button", { name: "Mulai isi lahan" }).click();
  await page.getByLabel("Luas atap").fill("80");
  await page.locator(MAIN).click();
  await expect(page.locator(MAIN)).toHaveText("Lanjut: pilih solusi");
}

/** Menandai semua solusi di rencana terpasang, satu per satu lewat tombol utamanya. */
export async function installAll(page) {
  await visit(page, "laporan");
  const main = page.locator(MAIN);
  for (let count = await page.locator(".job-pictures button:not(.is-installed)").count(); count > 0; count -= 1) {
    await main.click();
    await expect(page.locator(".job-pictures button:not(.is-installed)")).toHaveCount(count - 1);
  }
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

/** Menekan Unduh PDF tanpa membuka jendela cetak, lalu menjawab isi laporannya. */
export async function printed(page) {
  await page.addInitScript(() => { window.print = () => { window.top.printed = document.body.innerText; }; });
  await page.evaluate(() => { window.printed = ""; });
  await page.getByRole("button", { name: "Unduh PDF" }).click();
  await expect.poll(() => page.evaluate(() => window.printed)).not.toBe("");
  return page.evaluate(() => window.printed);
}

/** Mengganti isi proyek yang tersimpan, lalu memuat ulang halaman. */
export async function fillProject(page, areas, counts = {}, values = {}) {
  await page.evaluate(([list, solutions, rest]) => new Promise((resolve) => {
    const opening = indexedDB.open("tirta-sehat");
    opening.onsuccess = () => {
      const change = opening.result.transaction("projects", "readwrite");
      const store = change.objectStore("projects");
      store.getAll().onsuccess = (event) => {
        const project = event.target.result.at(-1);
        project.areas = list.map(([surface, size, c], index) => ({ ...project.areas[0], id: `z${index}`, surface, size, c, name: "" }));
        for (const [id, count] of Object.entries(solutions)) project.solutions[id].count = count;
        store.put({ ...project, ...rest });
      };
      change.oncomplete = () => { opening.result.close(); resolve(); };
    };
  }), [areas, counts, values]);
  await page.reload();
}
