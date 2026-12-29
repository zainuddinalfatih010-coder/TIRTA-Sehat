import { expect, test } from "@playwright/test";
import { ownLand, visit } from "./helpers.js";

test.use({ serviceWorkers: "block", contextOptions: { reducedMotion: "reduce" } });

// Ukuran layar laptop, juga saat zoom 80, 90, 110, dan 125 persen, layar yang sangat pendek, dan jendela yang dibagi dua.
const SCREENS = [[1280, 600], [1280, 720], [1366, 650], [1536, 730], [1920, 950], [1920, 600], [1708, 812], [1518, 722], [1242, 591], [1093, 520], [1745, 864], [1537, 760], [2400, 1188], [820, 1100], [750, 560], [750, 900], [700, 560], [640, 900], [560, 720]];
const SURFACES = ["roof", "paved", "garden", "soil", "porous", "paving"];
const same = (count) => Array.from({ length: count }, (_, index) => [SURFACES[index % 6], 50, 0.8]);

const LANDS = {
  "satu zona": [["paving", 2, 0.75]],
  "empat zona dari laporan pembimbing": [["paved", 5, 0.9], ["roof", 2, 0.85], ["paving", 2, 0.8], ["garden", 2, 0.15]],
  "satu zona jauh lebih besar": [["roof", 100, 0.9], ["soil", 2, 0.4], ["garden", 2, 0.2], ["paving", 2, 0.8], ["porous", 2, 0.3]],
  "jutaan liter": [["roof", 60000, 0.9], ["paved", 40000, 0.9]],
  "dua zona sama besar": same(2),
  "tiga zona sama besar": same(3),
  "empat zona sama besar": same(4),
  "lima zona sama besar": same(5),
  "enam zona sama besar": same(6),
  "dua puluh zona": same(20),
};

/** Mengganti isi proyek yang tersimpan, lalu memuat ulang halaman. */
async function fillProject(page, areas, counts = {}) {
  await page.evaluate(([list, solutions]) => new Promise((resolve) => {
    const opening = indexedDB.open("tirta-sehat");
    opening.onsuccess = () => {
      const change = opening.result.transaction("projects", "readwrite");
      const store = change.objectStore("projects");
      store.getAll().onsuccess = (event) => {
        const project = event.target.result.at(-1);
        project.areas = list.map(([surface, size, c], index) => ({ ...project.areas[0], id: `z${index}`, surface, size, c }));
        for (const [id, count] of Object.entries(solutions)) project.solutions[id].count = count;
        store.put(project);
      };
      change.oncomplete = () => { opening.result.close(); resolve(); };
    };
  }), [areas, counts]);
  await page.reload();
}

/** Pasangan tulisan, tombol, kartu, tiang, atau gambar yang kotaknya bertumpuk. */
const overlaps = () => {
  const panel = document.querySelector("main .panel");
  const items = [];
  const add = (element, box, name) => {
    const clip = element.closest(".package-table, .columns")?.getBoundingClientRect();
    const left = Math.max(box.left, clip?.left ?? -Infinity);
    const right = Math.min(box.right, clip?.right ?? Infinity);
    const top = Math.max(box.top, element.closest(".package-table") ? clip.top : -Infinity);
    const bottom = Math.min(box.bottom, element.closest(".package-table") ? clip.bottom : Infinity);
    if (right - left > 2 && bottom - top > 2) items.push({ element, name, left, right, top, bottom });
  };
  const words = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT);
  while (words.nextNode()) {
    const { data, parentElement } = words.currentNode;
    if (!data.trim() || parentElement.closest(".sr-only, option, dialog") || !parentElement.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const range = document.createRange();
    range.selectNodeContents(words.currentNode);
    const { left, right, top, bottom, height } = range.getBoundingClientRect();
    // Angka tidak punya kaki huruf, jadi seperlima bawah baris angka besar selalu kosong.
    add(parentElement, { left, right, top, bottom: parentElement.closest(".big-number") ? bottom - height * 0.2 : bottom }, data.trim().slice(0, 24));
  }
  // Di susunan HP area sentuh tiang lebih tinggi dari tiangnya, jadi yang diperiksa labelnya.
  const column = matchMedia("(max-width: 759px)").matches ? ".zone-label" : ".zone-column";
  for (const element of panel.querySelectorAll(`${column}, .main-button, .soft-button, .round-button, .zone-card, .segments, .rain-picker, .add-zone, .bubble, .solution-open img`)) {
    if (element.checkVisibility()) add(element, element.getBoundingClientRect(), `[${element.className || element.tagName}]`);
  }
  const group = (element) => element.closest("h1, .bubble, .dot, .zone-column, .largest");
  const found = [];
  items.forEach((one, index) => items.slice(index + 1).forEach((two) => {
    if (one.element.contains(two.element) || two.element.contains(one.element)) return;
    if (group(one.element) && group(one.element) === group(two.element)) return;
    if (one.element.tagName === "IMG" && two.element.tagName === "IMG") return;
    const wide = Math.min(one.right, two.right) - Math.max(one.left, two.left);
    const high = Math.min(one.bottom, two.bottom) - Math.max(one.top, two.top);
    if (wide <= 3 || high <= 5) return;
    // Gelembung itu bulat, jadi yang dibandingkan jarak titik tengahnya.
    if (one.element.matches(".bubble") && two.element.matches(".bubble")) {
      const apart = Math.hypot(one.left + one.right - two.left - two.right, one.top + one.bottom - two.top - two.bottom) / 2;
      if (apart >= (one.right - one.left + two.right - two.left) / 2 - 3) return;
    }
    found.push(`${one.name} × ${two.name} (${Math.round(wide)}x${Math.round(high)})`);
  }));
  return found;
};

async function expectApart(page, label) {
  for (const [width, height] of SCREENS) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.evaluate(overlaps), { message: `${label} di ${width} x ${height}` }).toEqual([]);
  }
}

for (const [name, areas] of Object.entries(LANDS)) {
  test(`Lahan tidak bertumpuk: ${name}`, async ({ page }) => {
    await ownLand(page, "Uji letak");
    await fillProject(page, areas);
    await expect(page.locator(".zone-column")).toHaveCount(areas.length);
    await expectApart(page, name);
  });
}

test("Tinggi tiang tetap sebanding dengan liternya", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 650 });
  await ownLand(page, "Uji skala");
  await fillProject(page, [["paved", 100, 0.9], ["paved", 50, 0.9]]);
  const room = (index) => page.locator(".zone-column").nth(index).evaluate((element) => Number(getComputedStyle(element).getPropertyValue("--room")));
  await expect.poll(async () => {
    const [first, second] = [await room(0), await room(1)];
    return first < 484 && first > second;
  }).toBe(true);
});

for (const [name, areas, counts] of [
  ["biasa", [["roof", 80, 0.9], ["garden", 40, 0.2]], { tank: 1, well: 1, garden: 6 }],
  ["raksasa", [["roof", 100000, 0.9]], { tank: 40, well: 30, garden: 900, biopore: 50 }],
]) {
  test(`Solusi dan Paket tidak bertumpuk: proyek ${name}`, async ({ page }) => {
    test.slow();
    await ownLand(page, "Uji letak");
    await fillProject(page, areas, counts);
    for (const hash of ["solusi", "paket", "paket-daftar"]) {
      await visit(page, hash);
      await expectApart(page, hash);
    }
  });
}

test("Layar awal Lahan: isian dan tombol selebar deretan kartu", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 650 });
  await page.goto("/");
  await page.getByRole("button", { name: "Hitung lahanku" }).click();
  const box = (selector) => page.locator(selector).boundingBox();
  for (const surface of await page.locator(".surface-tiles button, .surface-tiles label").all()) {
    await surface.click();
    const [tiles, size, button] = [await box(".surface-tiles"), await box(".first-size"), await box(".first-zone .main-button")];
    expect(Math.abs(size.x - tiles.x)).toBeLessThan(2);
    expect(Math.abs(button.x + button.width - tiles.x - tiles.width)).toBeLessThan(2);
    expect(Math.abs(size.height - button.height)).toBeLessThan(2);
  }
  await expect(page.locator(".waves, .side-columns").first()).toHaveAttribute("aria-hidden", "true");
  await expectApart(page, "layar awal");
});

test("Tambah zona sejajar dan seukuran label tiang di sebelahnya", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 650 });
  await ownLand(page, "Uji tambah");
  const [column, add] = [await page.locator(".zone-label").last().boundingBox(), await page.locator(".add-zone").boundingBox()];
  expect(Math.abs(column.y + column.height - add.y - add.height)).toBeLessThan(2);
  expect(add.x - column.x - column.width).toBeLessThan(12);
  expect(Math.abs(add.width - column.width)).toBeLessThan(2);
});
