import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/*
 * Ratchet against "override on top of override". Each number is the debt measured when the ratchet was
 * introduced; it may only go down. When you remove debt, lower the number here in the same change.
 * Fix a style where its rule lives instead of adding a later, louder rule (!important, #workspace).
 */
const LIMITS = { important: 448, idSelectors: 405, files: 39 };

// Every stylesheet of the app: global layers in styles/ and the per-page files beside their components.
const app = join(__dirname, "..");
const files = (readdirSync(app, { recursive: true }) as string[]).filter(f => f.endsWith(".css")).map(f => join(app, f));
const sources = files.map(f => ({ f, css: readFileSync(f, "utf8") }));
const count = (re: RegExp) => sources.reduce((n, s) => n + (s.css.match(re)?.length ?? 0), 0);

describe("CSS hygiene ratchet", () => {
  it("does not add !important", () => {
    expect(count(/!important/g)).toBeLessThanOrEqual(LIMITS.important);
  });
  it("does not add #workspace id selectors", () => {
    expect(count(/#workspace/g)).toBeLessThanOrEqual(LIMITS.idSelectors);
  });
  it("does not add stylesheet files", () => {
    expect(files.length).toBeLessThanOrEqual(LIMITS.files);
  });
  it("every stylesheet has balanced comments and braces", () => {
    for (const { f, css } of sources) {
      expect(css.split("/*").length, `${f}: comment open/close`).toBe(css.split("*/").length);
      const body = css.replace(/\/\*[\s\S]*?\*\//g, "");
      expect(body.split("{").length, `${f}: braces`).toBe(body.split("}").length);
    }
  });
});
