import { expect, test } from "vitest";
import en from "../../src/text/en.js";
import id from "../../src/text/id.js";

/** Daftar semua kunci beserta jenisnya, misalnya "home.headline: function(2)". */
function shape(value, path = "") {
  if (typeof value === "function") return [`${path}: function(${value.length})`];
  if (typeof value === "object") return Object.entries(value).flatMap(([key, child]) => shape(child, `${path}.${key}`));
  return [`${path}: ${typeof value}`];
}

test("dua bahasa punya tulisan yang sama lengkapnya", () => {
  expect(shape(en).sort()).toEqual(shape(id).sort());
});

test("tidak ada tulisan yang kosong", () => {
  const empty = (value) => (typeof value === "object" ? Object.values(value).some(empty) : value === "");
  expect(empty(id) || empty(en)).toBe(false);
});
