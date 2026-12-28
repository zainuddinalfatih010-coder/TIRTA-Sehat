import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

// Penyimpanan diuji langsung, tanpa halaman, supaya data yang rusak dan data lama bisa disiapkan.
test.use({ serviceWorkers: "block" });

test.beforeEach(async ({ page }) => {
  await page.route("**/uji-src/**", async (route) => {
    const file = new URL(route.request().url()).pathname.replace("/uji-src/", "");
    await route.fulfill({ contentType: "text/javascript", body: await readFile(`src/${file}`, "utf8") });
  });
  await page.route("**/uji.html", (route) => route.fulfill({ contentType: "text/html", body: "<title>Uji</title>" }));
  await page.goto("/uji.html");
});

const OLD = JSON.stringify({
  language: "en",
  activeId: "lama",
  places: [
    { id: "lama", name: "Rumah", rain: 60, areas: [{ surface: "roof", size: 40 }], counts: { tank: 1 }, prices: {}, checks: [] },
    { id: "rusak", areas: "?" },
  ],
});

test("proyek tersimpan, terbaca lagi setelah halaman dimuat ulang, dan bisa dihapus", async ({ page }) => {
  await page.evaluate(async () => {
    const store = await import("/uji-src/logic/projectStore.js");
    const { newArea, newProject } = await import("/uji-src/logic/project.js");
    await store.saveProject(newProject("Pertama", { id: "p1", createdAt: 1 }));
    await store.saveProject(newProject("Kedua", { id: "p2", createdAt: 2, areas: [newArea("paving", 20, { c: 0.75 })] }));
    await store.writeSetting("language", "en");
  });
  await page.reload();
  const result = await page.evaluate(async () => {
    const store = await import("/uji-src/logic/projectStore.js");
    const before = await store.loadProjects();
    await store.deleteProject("p1");
    return { before, after: await store.loadProjects(), language: await store.readSetting("language"), none: await store.readSetting("tidak-ada") };
  });
  expect(result.before.projects.map((project) => project.name)).toEqual(["Pertama", "Kedua"]);
  expect(result.before.projects[1].areas[0].c).toBe(0.75);
  expect(result.after.projects.map((project) => project.id)).toEqual(["p2"]);
  expect(result).toMatchObject({ language: "en", none: null });
});

test("tempat lama dipindahkan sekali saja, dan simpanan lamanya tetap ada", async ({ page }) => {
  await page.evaluate((old) => localStorage.setItem("tirta-sehat", old), OLD);
  const result = await page.evaluate(async () => {
    const store = await import("/uji-src/logic/projectStore.js");
    const first = await store.loadProjects();
    await store.deleteProject("lama");
    return { first, second: await store.loadProjects(), language: await store.readSetting("language"), old: localStorage.getItem("tirta-sehat") };
  });
  expect(result.first.projects).toHaveLength(1);
  expect(result.first.projects[0]).toMatchObject({ id: "lama", name: "Rumah", rain: { mm: 60 }, plan: ["tank"] });
  expect(result.second.projects).toEqual([]);
  expect(result.language).toBe("en");
  expect(result.old).toBe(OLD);
});

test("proyek yang rusak dilaporkan dan tidak dihapus", async ({ page }) => {
  const results = await page.evaluate(async () => {
    const store = await import("/uji-src/logic/projectStore.js");
    await store.saveProject({ id: "aneh", version: 1, areas: "?" });
    return [await store.loadProjects(), await store.loadProjects()];
  });
  for (const result of results) expect(result).toEqual({ projects: [], broken: 1 });
});
