import { CITIES } from "../data/cities.js";
import { MAX_AREAS, MAX_RAIN, MAX_TOTAL_SIZE, SURFACES } from "../data/surfaces.js";
import { NO_SOLUTIONS, SOLUTION_IDS } from "../data/solutions.js";
import { fitCounts } from "./packages.js";

export const newId = () => Math.random().toString(36).slice(2, 10);

export function newPlace(name, values = {}) {
  return { id: newId(), name, rain: 50, areas: [], counts: { ...NO_SOLUTIONS }, prices: {}, city: "", checks: [], ...values };
}

export const totalSize = (areas) => areas.reduce((sum, area) => sum + area.size, 0);

/** Menerima "12,5" maupun "12.5". Hasilnya null kalau bukan angka. */
export function readNumber(text) {
  const clean = String(text).trim().replace(",", ".");
  return /^\d+(\.\d+)?$/.test(clean) ? Number(clean) : null;
}

const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const clampInt = (value, max) => (Number.isFinite(value) ? Math.min(max, Math.max(0, Math.round(value))) : 0);

/**
 * Memeriksa data dari penyimpanan atau tautan sebelum dipakai.
 * Hasilnya selalu tempat yang aman ditampilkan, atau null kalau datanya rusak.
 */
export function checkPlace(data) {
  if (!isObject(data) || !Array.isArray(data.areas) || data.areas.length > MAX_AREAS) return null;
  const areas = data.areas.map((area) => ({
    id: newId(),
    surface: area?.surface,
    size: area?.size,
    name: typeof area?.name === "string" ? area.name.slice(0, 40) : "",
  }));
  const valid = areas.every((area) => Object.hasOwn(SURFACES, area.surface) && Number.isFinite(area.size) && area.size > 0);
  if (!valid || totalSize(areas) > MAX_TOTAL_SIZE) return null;

  const counts = Object.fromEntries(SOLUTION_IDS.map((id) => [id, clampInt(data.counts?.[id], 1000)]));
  const prices = Object.fromEntries(
    SOLUTION_IDS.filter((id) => Number.isFinite(data.prices?.[id]) && data.prices[id] >= 0).map((id) => [id, data.prices[id]]),
  );
  const checks = (Array.isArray(data.checks) ? data.checks : []).filter((check) => /^\d{4}-\d{2}-\d{2}$/.test(check?.date));
  return newPlace(typeof data.name === "string" ? data.name.slice(0, 60) : "", {
    ...(typeof data.id === "string" ? { id: data.id } : {}),
    rain: clampInt(data.rain, MAX_RAIN),
    areas,
    counts: fitCounts(counts, areas),
    prices,
    city: CITIES.some((city) => city.id === data.city) ? data.city : "",
    checks,
  });
}
