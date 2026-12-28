import { MAX_CUSTOM_RAIN, SOIL_DEFAULTS, SOLUTION_DEFAULTS } from "../data/projectDefaults.js";
import { SOLUTION_IDS } from "../data/solutions.js";
import { MAX_AREAS, MAX_TOTAL_SIZE, SURFACES } from "../data/surfaces.js";
import { newId, readNumber, totalSize } from "./numbers.js";
import { MAX_DEPTH, MAX_MINUTES } from "./proof.js";

export const PROJECT_VERSION = 1;
export const MAX_NUMBER = 1_000_000_000;
export const MAX_COUNT = 1000;
const MAX_TIME = 8_640_000_000_000_000; // batas tanggal JavaScript

export function newProject(name, values = {}) {
  return {
    version: PROJECT_VERSION,
    id: newId(),
    name,
    createdAt: Date.now(),
    // Kapan isinya terakhir diubah pengguna. null: belum pernah, atau dari versi sebelum waktu ini dicatat.
    editedAt: null,
    rain: { mm: 50, source: "" },
    soil: { ...SOIL_DEFAULTS },
    areas: [],
    solutions: Object.fromEntries(SOLUTION_IDS.map((id) => [id, { count: 0, ...SOLUTION_DEFAULTS[id] }])),
    // Air tangki yang dipakai selama hujan (m³), Vguna di rumus.
    reuse: 0,
    limits: { budget: null, land: null },
    // Solusi di paket yang ditetapkan sebagai rencana, misalnya ["tank", "well"].
    plan: null,
    // Solusi yang sudah terpasang dan jumlahnya, misalnya { tank: 1 }.
    installed: {},
    // Menit sampai genangan surut, diukur pengguna sebelum dan sesudah pemasangan.
    proof: { before: null, after: null },
    checks: [],
    ...values,
  };
}

export function newArea(surface, size, values = {}) {
  return { id: newId(), surface, size, name: "", c: SURFACES[surface].runoff, source: "", ...values };
}

/** Membaca isian koefisien C. Hasilnya null kalau bukan angka 0 sampai 1. */
export function readC(text) {
  const value = readNumber(text);
  return value !== null && value <= 1 ? value : null;
}

const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const must = (ok) => { if (!ok) throw new Error("Data proyek tidak valid"); };

/** Data yang kosong diisi nilai awal, tetapi data yang salah ditolak supaya tidak diam-diam berubah. */
function number(value, { min = 0, max = MAX_NUMBER, start } = {}) {
  if (value === undefined && start !== undefined) return start;
  must(Number.isFinite(value) && value >= min && value <= max);
  return value;
}

const text = (value, length) => (typeof value === "string" ? value.slice(0, length) : "");
const part = (value) => { must(value === undefined || isObject(value)); return value ?? {}; };
const list = (value) => { must(value === undefined || Array.isArray(value)); return value ?? []; };
const limit = (value) => (value === undefined || value === null ? null : number(value));

function readArea(area) {
  must(isObject(area) && Object.hasOwn(SURFACES, area.surface));
  return newArea(area.surface, number(area.size, { min: 0.01, max: MAX_TOTAL_SIZE }), {
    ...(typeof area.id === "string" ? { id: area.id } : {}),
    name: text(area.name, 40),
    c: number(area.c, { max: 1, start: SURFACES[area.surface].runoff }),
    source: text(area.source, 200),
  });
}

function readSolution(id, data) {
  const values = part(data);
  const unit = Object.fromEntries(
    Object.entries(SOLUTION_DEFAULTS[id]).map(([key, start]) => [key, number(values[key], { max: key === "porosity" ? 1 : MAX_NUMBER, start })]),
  );
  const count = number(values.count, { max: MAX_COUNT, start: 0 });
  must(Number.isInteger(count));
  return { count, ...unit };
}

export const isDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));

function readInstalled(data) {
  const counts = part(data);
  return Object.fromEntries(SOLUTION_IDS.filter((id) => counts[id] !== undefined).map((id) => [id, number(counts[id], { min: 1, max: MAX_COUNT })]));
}

function readMeasure(entry) {
  if (entry === undefined || entry === null) return null;
  must(isObject(entry) && isDay(entry.date));
  return {
    date: entry.date,
    minutes: number(entry.minutes, { min: 0.01, max: MAX_MINUTES }),
    depth: entry.depth === undefined || entry.depth === null ? null : number(entry.depth, { max: MAX_DEPTH }),
    place: text(entry.place, 60),
  };
}

export function readCheck(check) {
  must(isObject(check) && isDay(check.date));
  const answers = ["puddle", "larvae", "lid"].filter((question) => typeof check[question] === "boolean");
  return { date: check.date, ...Object.fromEntries(answers.map((question) => [question, check[question]])) };
}

/** Memeriksa proyek dari penyimpanan atau berkas cadangan. Hasilnya null kalau datanya rusak. */
export function checkProject(data) {
  try {
    must(isObject(data) && data.version === PROJECT_VERSION && Array.isArray(data.areas) && data.areas.length <= MAX_AREAS);
    const areas = data.areas.map(readArea);
    must(totalSize(areas) <= MAX_TOTAL_SIZE);
    const rain = part(data.rain);
    const soil = part(data.soil);
    const solutions = part(data.solutions);
    const limits = part(data.limits);
    const proof = part(data.proof);
    const chosen = list(data.plan ?? undefined);
    const plan = SOLUTION_IDS.filter((id) => chosen.includes(id));
    return newProject(text(data.name, 60), {
      ...(typeof data.id === "string" && data.id ? { id: data.id } : {}),
      createdAt: number(data.createdAt, { max: Number.MAX_SAFE_INTEGER, start: 0 }),
      editedAt: data.editedAt === undefined || data.editedAt === null ? null : number(data.editedAt, { max: MAX_TIME }),
      rain: { mm: number(rain.mm, { max: MAX_CUSTOM_RAIN, start: 50 }), source: text(rain.source, 200) },
      soil: { rate: number(soil.rate, { max: 1000, start: SOIL_DEFAULTS.rate }), hours: number(soil.hours, { max: 24, start: SOIL_DEFAULTS.hours }) },
      areas,
      solutions: Object.fromEntries(SOLUTION_IDS.map((id) => [id, readSolution(id, solutions[id])])),
      reuse: number(data.reuse, { start: 0 }),
      limits: { budget: limit(limits.budget), land: limit(limits.land) },
      plan: plan.length > 0 ? plan : null,
      installed: readInstalled(data.installed),
      proof: { before: readMeasure(proof.before), after: readMeasure(proof.after) },
      checks: list(data.checks).map(readCheck),
    });
  } catch {
    return null;
  }
}

/** Mengubah tempat dari versi sebelumnya menjadi proyek. Solusi yang dulu dipakai menjadi rencananya. */
export function projectFromPlace(place, createdAt) {
  return checkProject({
    version: PROJECT_VERSION,
    id: place.id,
    name: place.name,
    createdAt,
    rain: { mm: place.rain },
    areas: place.areas,
    solutions: Object.fromEntries(SOLUTION_IDS.map((id) => [id, { count: place.counts?.[id], price: place.prices?.[id] }])),
    plan: SOLUTION_IDS.filter((id) => place.counts?.[id] > 0),
    checks: place.checks,
  });
}
