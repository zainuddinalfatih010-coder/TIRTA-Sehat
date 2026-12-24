import { expect, test } from "vitest";
import { EXAMPLE_AREAS } from "../../src/data/example.js";
import { NO_SOLUTIONS } from "../../src/data/solutions.js";
import { roomOf, runoff, totalWater, waterBalance } from "../../src/logic/water.js";

const roof = { id: "r", surface: "roof", size: 60 };
const paved = { id: "p", surface: "paved", size: 100 };

test("contoh sekolah menghasilkan 6.315 liter pada hujan 50 mm", () => {
  expect(totalWater(EXAMPLE_AREAS, 50)).toBeCloseTo(6315);
  expect(totalWater(EXAMPLE_AREAS, 0)).toBe(0);
});

test("hasilnya sama dengan mesin hitung lama untuk angka yang sama", () => {
  const old = [[60, 0.85], [68, 0.9], [30, 0.2], [30, 0.12], [12, 0.3]];
  expect(old.reduce((sum, [size, factor]) => sum + runoff(size, 50, factor), 0)).toBeCloseTo(6270);
  const { heldBy } = waterBalance([roof], { tank: 3500, well: 0, garden: 0, biopore: 0 }, 50);
  expect(6270 - heldBy.tank).toBeCloseTo(3720);
});

test("tangki hanya menampung air atap", () => {
  const result = waterBalance([roof, paved], roomOf({ ...NO_SOLUTIONS, tank: 10 }), 50);
  expect(result.held).toBeCloseTo(2550);
  expect(result.left).toBeCloseTo(4500);
  expect(result.leftByArea).toEqual({ r: 0, p: 4500 });
});

test("air yang ditampung tidak melebihi daya tampung atau air yang ada", () => {
  const small = waterBalance([paved], roomOf({ ...NO_SOLUTIONS, well: 1 }), 50);
  expect(small.held).toBeCloseTo(1571);
  const big = waterBalance([paved], roomOf({ ...NO_SOLUTIONS, well: 5 }), 50);
  expect(big.held).toBeCloseTo(4500);
  expect(big.left).toBeCloseTo(0);
});

test("sisa tiap area kalau dijumlahkan sama dengan sisa total", () => {
  const result = waterBalance(EXAMPLE_AREAS, roomOf({ tank: 1, well: 1, garden: 3, biopore: 5 }), 90);
  const sum = Object.values(result.leftByArea).reduce((a, b) => a + b, 0);
  expect(sum).toBeCloseTo(result.left);
  expect(result.held + result.left).toBeCloseTo(result.total);
});

test("hujan 0 mm tidak menghasilkan angka rusak", () => {
  const result = waterBalance(EXAMPLE_AREAS, roomOf({ ...NO_SOLUTIONS, tank: 1 }), 0);
  expect(result).toMatchObject({ total: 0, held: 0, left: 0 });
  expect(Object.values(result.leftByArea).every((value) => value === 0)).toBe(true);
});
