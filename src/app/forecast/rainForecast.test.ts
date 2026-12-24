import { describe, expect, it } from "vitest";
import { CITIES, nextCheckDate, parseForecast } from "./rainForecast";

const body = {
  daily: {
    time: ["2026-12-30", "2026-12-31", "2027-01-01"],
    precipitation_sum: [3, 37.5, null],
    precipitation_probability_max: [90, 100, null],
  },
};

describe("rain forecast", () => {
  it("reads the service's daily table", () => {
    const { days } = parseForecast(body, 1);
    expect(days[1]).toEqual({ date: "2026-12-31", rainMm: 37.5, chance: 100 });
    expect(days[2]).toEqual({ date: "2027-01-01", rainMm: 0, chance: null });
  });

  it("rejects an answer it does not understand", () => {
    expect(() => parseForecast({ error: true }, 1)).toThrow();
    expect(() => parseForecast({ daily: { ...body.daily, precipitation_sum: [-4] } }, 1)).toThrow();
  });

  it("asks for a check once the first rainy spell ends, across a new year", () => {
    expect(nextCheckDate(parseForecast(body, 1).days)).toBe("2027-01-01");
    const spell = [25, 31, 22, 4].map((rainMm, i) => ({ date: `2026-12-0${i + 1}`, rainMm, chance: null }));
    expect(nextCheckDate(spell)).toBe("2026-12-04");
    expect(nextCheckDate([{ date: "2026-12-30", rainMm: 5, chance: 50 }])).toBeNull();
  });

  it("lists each city once, inside Indonesia", () => {
    expect(new Set(CITIES.map((c) => c.id)).size).toBe(CITIES.length);
    for (const c of CITIES) {
      expect(c.latitude).toBeGreaterThan(-11);
      expect(c.latitude).toBeLessThan(6);
      expect(c.longitude).toBeGreaterThan(95);
      expect(c.longitude).toBeLessThan(141);
    }
  });
});
