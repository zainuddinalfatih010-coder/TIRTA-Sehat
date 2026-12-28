import { expect, test } from "vitest";
import { readNumber, readRupiah, withoutUnit } from "../../src/logic/numbers.js";
import { textTools } from "../../src/text/textTools.js";

test("rupiah: titik, koma, dan spasi di antara tiga angka adalah pemisah ribuan", () => {
  for (const text of ["500.000", "500,000", "500 000", "500\u00a0000", "500000", "Rp500.000", "Rp 500.000", "rp. 500000"]) expect(readRupiah(text), text).toBe(500_000);
  for (const text of ["3.000.000", "3,000,000", "3000000"]) expect(readRupiah(text), text).toBe(3_000_000);
  expect(readRupiah("0")).toBe(0);
});

test("rupiah yang meragukan ditolak, tidak menjadi harga kecil", () => {
  for (const text of ["500.00", "500.0", "500.", "1,5", "3.0000", "3.000,000", "0.500", "3 jt", "-500", "Rp", ""]) expect(readRupiah(text), text).toBeNull();
});

test("angka lain: koma dan titik tetap desimal, ribuan mengikuti bahasa", () => {
  for (const language of ["id", "en"]) {
    expect(["12,5", "12.5", "0.125", "0,125", "1500"].map((text) => readNumber(text, language))).toEqual([12.5, 12.5, 0.125, 0.125, 1500]);
    for (const wrong of ["", "abc", "-1", "1.", "1.50.000", "85%"]) expect(readNumber(wrong, language), wrong).toBeNull();
  }
  expect([readNumber("1.500", "id"), readNumber("1.500", "en")]).toEqual([1500, 1.5]);
  expect([readNumber("1,500", "id"), readNumber("1,500", "en")]).toEqual([1.5, 1500]);
});

test("yang ditampilkan isian terbaca lagi sebagai angka yang sama, di dua bahasa", () => {
  for (const language of ["id", "en"]) {
    const { number, coefficient } = textTools(language);
    for (const value of [0, 0.01, 0.125, 0.9, 1.125, 12.5, 999.999, 1000, 1500, 1500.5, 12_345.678, 100_000, 1_234_567.25, 1_000_000_000]) expect(readNumber(number(value, 3), language), `${language} ${value}`).toBe(value);
    for (const value of [0, 0.35, 1]) expect(readNumber(coefficient(value), language)).toBe(value);
    for (const value of [0, 750, 75_000, 1_500_000, 1_000_000_000]) expect(readRupiah(number(value, 3)), `${language} ${value}`).toBe(value);
  }
});

test("satuan yang ikut diketik dibuang, satuan lain tidak", () => {
  for (const typed of ["80", "80 m2", "80m²", " 80 M2 "]) expect(withoutUnit(typed, "m²")).toBe("80");
  expect(readNumber(withoutUnit("1.200,5 m2", "m²"))).toBe(1200.5);
  expect(readNumber(withoutUnit("80 cm", "m²"))).toBeNull();
  expect(withoutUnit("80 m2", undefined)).toBe("80 m2");
});
