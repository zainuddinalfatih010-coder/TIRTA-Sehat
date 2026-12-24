import { afterEach, expect, test, vi } from "vitest";
import { TERMS } from "../../src/data/terms.js";
import { checkPlace, newPlace, readNumber } from "../../src/logic/places.js";
import { quizQuestion } from "../../src/logic/quiz.js";
import { decodePlace, encodePlace } from "../../src/logic/shareLink.js";
import { loadState, saveState } from "../../src/logic/storage.js";

const place = newPlace("SMA 1 “Taman Sari”", {
  rain: 80,
  areas: [{ id: "x", surface: "roof", size: 12.5, name: "Atap" }],
  counts: { tank: 2, well: 0, garden: 0, biopore: 0 },
  prices: { tank: 900_000 },
  city: "bogor",
  checks: [{ date: "2026-12-20" }],
});

afterEach(() => vi.unstubAllGlobals());

test("koma dan titik desimal sama-sama diterima", () => {
  expect(readNumber("12,5")).toBe(12.5);
  expect(readNumber(" 12.5 ")).toBe(12.5);
  for (const text of ["", "-3", "1.200,5", "12m", "1e3"]) expect(readNumber(text)).toBeNull();
});

test("tautan membawa rencana dan harga, tetapi bukan kota atau riwayat cek", () => {
  const code = encodePlace(place);
  expect(code).toMatch(/^[\w-]+$/);
  const opened = decodePlace(code);
  expect(opened).toMatchObject({ name: place.name, rain: 80, counts: place.counts, prices: { tank: 900_000 }, city: "", checks: [] });
  expect(opened.areas[0]).toMatchObject({ surface: "roof", size: 12.5, name: "Atap" });
  expect(opened.id).not.toBe(place.id);
});

test("tautan rusak atau dibuat-buat ditolak", () => {
  expect(decodePlace("bukan-tautan")).toBeNull();
  const fake = (data) => btoa(JSON.stringify(data));
  expect(decodePlace(fake({ areas: [{ surface: "lava", size: 5 }] }))).toBeNull();
  expect(decodePlace(fake({ areas: [{ surface: "roof", size: -5 }] }))).toBeNull();
  expect(decodePlace(fake({ areas: [{ surface: "roof", size: 5000 }] }))).toBeNull();
});

test("jumlah solusi yang tidak muat diturunkan", () => {
  expect(checkPlace({ areas: [{ surface: "paved", size: 40 }], counts: { tank: 3, well: 9 } }).counts).toEqual({ tank: 0, well: 2, garden: 0, biopore: 0 });
});

test("simpanan yang rusak atau diblokir tidak menghentikan aplikasi", () => {
  vi.stubGlobal("localStorage", { getItem: () => "{rusak", setItem: () => { throw new Error("penuh"); } });
  expect(loadState().places).toEqual([]);
  expect(saveState({})).toBe(false);
});

test("satu tempat rusak tidak menghapus tempat lain", () => {
  vi.stubGlobal("localStorage", { getItem: () => JSON.stringify({ language: "en", activeId: "hilang", places: [{ areas: "?" }, place] }) });
  expect(loadState()).toMatchObject({ language: "en", activeId: place.id, places: [{ name: place.name, city: "bogor" }] });
});

test("kuis menanyakan semua istilah satu kali", () => {
  const rounds = TERMS.map((_, round) => quizQuestion(round));
  expect(new Set(rounds.map((question) => question.answer.key)).size).toBe(TERMS.length);
  for (const { answer, choices } of rounds) {
    expect(new Set(choices).size).toBe(3);
    expect(choices).toContain(answer);
  }
});
