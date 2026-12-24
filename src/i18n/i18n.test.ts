import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { en } from "./en";
import { getLanguage, numberLocale, setLanguage, t } from "./index";

const slotsOf = (text: string) => [...new Set(text.match(/\{\d+\}/g) ?? [])].sort();

afterEach(() => setLanguage("id"));

describe("translation", () => {
  it("returns the Indonesian source and fills its slots by default", () => {
    expect(getLanguage()).toBe("id");
    expect(t("{0} area", 3)).toBe("3 area");
  });

  it("switches text and number format to English", () => {
    setLanguage("en");
    expect(t("Beranda")).toBe("Home");
    expect(t("{0} area", 3)).toBe("3 areas");
    expect(numberLocale()).toBe("en-US");
  });

  it("translates messages the domain already filled in, including their numbers", () => {
    setLanguage("en");
    expect(t("Masih ada sisa air meluap 1.234,5 m³ tanpa penahan.")).toBe("1,234.5 m³ of overflow is still not held.");
    expect(t("Tangki atap + Biopori halaman")).toBe("Roof tank + Yard biopores");
  });

  it("does not mistake a name for a short slotted message", () => {
    setLanguage("en");
    expect(t("Sumur / area resapan")).toBe("Infiltration well / area");
    expect(t("Rumah Bu Sari")).toBe("Rumah Bu Sari");
  });
});

describe("English dictionary", () => {
  it("keeps the same slots as each source string", () => {
    const broken = Object.entries(en).filter(([key, value]) => slotsOf(key).join() !== slotsOf(value).join());
    expect(broken).toEqual([]);
  });

  it("covers every literal passed to t() in the interface", () => {
    const app = join(import.meta.dirname, "../app");
    const files = (readdirSync(app, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && !f.includes(".test."));
    const missing = files.flatMap((file) =>
      [...readFileSync(join(app, file), "utf8").matchAll(/\bt\(\s*("(?:[^"\\]|\\.)*")/g)]
        .map((match) => JSON.parse(match[1]!) as string)
        .filter((key) => /\p{L}{2,}/u.test(key) && !(key in en))
        .map((key) => `${file}: ${key}`),
    );
    expect(missing).toEqual([]);
  });
});
