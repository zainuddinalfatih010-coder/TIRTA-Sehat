import { expect } from "@playwright/test";
import { addDays, toDay } from "../../src/logic/dates.js";

/** 14 hari hujan buatan: 7 hari lalu sampai 6 hari ke depan. Hujan deras jatuh 2 hari dari sekarang. */
const RAIN = [0, 0, 0, 0, 0, 0, 0, 12, 35, 80, 5, 0, 0, 40];

export async function fakeWeather(page) {
  const today = toDay(new Date());
  const daily = { time: RAIN.map((_, index) => addDays(today, index - 7)), precipitation_sum: RAIN };
  await page.route("**/api.open-meteo.com/**", (route) => route.fulfill({ json: { daily }, headers: { "access-control-allow-origin": "*" } }));
}

const area = (id, surface, size, name = "") => ({ id, surface, size, name });

export const SCHOOL = {
  id: "sekolah", name: "SMA Negeri 1", rain: 50, city: "bandung", prices: {}, checks: [],
  areas: [area("a", "roof", 60), area("b", "paved", 68), area("c", "soil", 30), area("d", "garden", 30), area("e", "porous", 12)],
  counts: { tank: 2, well: 2, garden: 0, biopore: 0 },
};

/** Mengisi penyimpanan sebelum halaman dibuka. Hanya sekali, supaya perubahan tidak tertimpa saat dimuat ulang. */
export async function withPlaces(page, places, language = "id") {
  await page.addInitScript((state) => {
    if (!localStorage.getItem("tirta-sehat")) localStorage.setItem("tirta-sehat", JSON.stringify(state));
  }, { language, activeId: places[0]?.id ?? null, places });
}

export async function expectNoSideScroll(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
}
