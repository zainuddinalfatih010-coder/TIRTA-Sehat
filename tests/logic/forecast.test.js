import { expect, test } from "vitest";
import { NO_SOLUTIONS } from "../../src/data/solutions.js";
import { forecastWater, parseForecast } from "../../src/logic/forecast.js";

const paved = [{ id: "p", surface: "paved", size: 100 }];
const one = { ...NO_SOLUTIONS, well: 1 };

test("jawaban Open-Meteo dibaca, dan data kosong dianggap 0 mm", () => {
  const body = { daily: { time: ["2026-12-24", "2026-12-25"], precipitation_sum: [12.4, null] } };
  expect(parseForecast(body)).toEqual([{ date: "2026-12-24", rain: 12.4 }, { date: "2026-12-25", rain: 0 }]);
  expect(() => parseForecast({ error: true })).toThrow();
});

test("sumur yang sudah penuh tidak dihitung kosong pada hujan hari berikutnya", () => {
  const days = [{ date: "a", rain: 50 }, { date: "b", rain: 50 }, { date: "c", rain: 0 }, { date: "d", rain: 50 }];
  const left = forecastWater(days, paved, one).map((day) => Math.round(day.left));
  expect(left).toEqual([2929, 4500, 0, 2929]);
});
