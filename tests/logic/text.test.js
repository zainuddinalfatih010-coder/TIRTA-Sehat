import { expect, test } from "vitest";
import { GUIDE_STEPS } from "../../src/data/guide.js";
import { SOURCES } from "../../src/data/sources.js";
import { packageName } from "../../src/logic/solutionNames.js";
import texts from "../../src/text/teks.json";
import { fill, textTools } from "../../src/text/textTools.js";

/** Semua pasangan [Indonesia, Inggris] beserta alamatnya. */
function pairs(value, path = "") {
  if (Array.isArray(value)) return [[path, ...value]];
  return Object.entries(value).flatMap(([key, child]) => pairs(child, `${path}.${key}`));
}
const all = pairs(texts);
const blanks = (text) => (text.match(/\{\w+\}/g) ?? []).sort();

test("setiap tulisan punya dua bahasa yang tidak kosong", () => {
  expect(all.length).toBeGreaterThan(200);
  expect(all.filter((pair) => pair.length !== 3 || pair.slice(1).some((text) => typeof text !== "string" || text.trim() === ""))).toEqual([]);
});

test("isian seperti {nama} sama di kedua bahasa", () => {
  expect(all.filter(([, id, en]) => blanks(id).join() !== blanks(en).join())).toEqual([]);
});

test("setiap sumber dan langkah panduan punya tulisannya", () => {
  const { t } = textTools("id");
  for (const { use } of SOURCES) expect(t.laporan[use]).toBeTruthy();
  for (const { text } of GUIDE_STEPS) expect(t.panduan[text].split("|")).toHaveLength(2);
});

test("angka ditulis menurut bahasanya", () => {
  const id = textTools("id");
  const en = textTools("en");
  expect([id.litres(10.1), en.litres(10.1)]).toEqual(["10.100", "10,100"]);
  expect([id.coefficient(0.9), en.coefficient(0.9)]).toEqual(["0,90", "0.90"]);
  expect([8_500_000, 75_000, 500].map(id.money)).toEqual(["Rp8,5 jt", "Rp75 rb", "Rp500"]);
  expect(fill("{n} dari {tidakAda}", { n: 1 })).toBe("1 dari {tidakAda}");
});

test("nama paket disusun menurut isinya", () => {
  const { t } = textTools("id");
  expect(packageName(["tank"], t, true)).toBe("Tangki");
  expect(packageName(["tank", "well"], t, true)).toBe("Tangki dan sumur");
  expect(packageName(["tank", "well", "garden"], t, true)).toBe("Tangki, sumur, dan rain garden");
  expect(packageName(["tank", "well", "garden"], t)).toBe("Tangki, sumur, rain garden");
});
