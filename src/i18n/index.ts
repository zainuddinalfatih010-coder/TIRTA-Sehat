import { useSyncExternalStore } from "react";
import { en } from "./en";

/**
 * Two-language interface (Indonesian / English).
 *
 * Indonesian is the source language, so every string in the code is its own key:
 * `t("Simpan")` returns "Simpan" in Indonesian and its entry from `en.ts` in English.
 * Values go in numbered slots: `t("{0} area tercatat", count)`.
 *
 * Messages built inside the domain layer arrive already filled in ("Tangki: kapasitas 3 m³ ...").
 * For those, `t` matches the text against the slotted keys, so the domain stays free of UI code.
 */
export type Language = "id" | "en";

const STORAGE_KEY = "tirta-language";
const listeners = new Set<() => void>();

function initialLanguage(): Language {
  try {
    const saved = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (saved === "id" || saved === "en") return saved;
  } catch {
    /* Storage can be blocked; fall back to Indonesian. */
  }
  return "id";
}

let current: Language = initialLanguage();

function applyDocumentLanguage(): void {
  if (typeof document !== "undefined") document.documentElement.lang = current;
}
applyDocumentLanguage();

export const getLanguage = (): Language => current;
export const numberLocale = (): string => (current === "en" ? "en-US" : "id-ID");

export function setLanguage(next: Language): void {
  if (next === current) return;
  current = next;
  applyDocumentLanguage();
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, next);
  } catch {
    /* The choice still applies until the page closes. */
  }
  listeners.forEach((notify) => notify());
}

export function useLanguage(): Language {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    getLanguage,
    () => "id",
  );
}

type Slot = string | number | boolean | null | undefined;

const fill = (text: string, slots: readonly Slot[]): string =>
  text.replace(/\{(\d+)\}/g, (_, index: string) => String(slots[Number(index)] ?? ""));

type Pattern = { match: RegExp; order: number[]; target: string };

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Slotted keys that can be recognised in finished text, longest first. Short ones that open with a
 * slot ("{0} area") are left out, because they would also match user text such as "Sumur / area resapan".
 */
const isRecognisable = (key: string): boolean => {
  const letters = key.replace(/\{\d+\}/g, "").replace(/[^\p{L}]/gu, "").length;
  return letters >= 9 || (letters >= 4 && (/^\p{L}{4}/u.test(key) || key.includes(" — ")));
};
const patterns: Pattern[] = Object.entries(en)
  .filter(([key]) => /\{\d+\}/.test(key) && isRecognisable(key))
  .sort(([a], [b]) => b.length - a.length)
  .map(([key, target]) => ({
    match: new RegExp(`^${key.split(/\{\d+\}/).map(escapeRegExp).join("([\\s\\S]+?)")}$`),
    order: [...key.matchAll(/\{(\d+)\}/g)].map((slot) => Number(slot[1])),
    target,
  }));

/** Domain messages carry Indonesian numbers (1.234,5); show them the English way (1,234.5). */
const INDONESIAN_NUMBER = /^-?\d{1,3}(?:\.\d{3})+(?:,\d+)?$|^-?\d+,\d+$/;
const translateSlot = (text: string): string =>
  INDONESIAN_NUMBER.test(text)
    ? text.replace(/[.,]/g, (mark) => (mark === "." ? "," : "."))
    : translate(text);

const cache = new Map<string, string>();

/** Lists ("Tangki atap + Biopori") and named messages ("Tangki atap: ...") translate part by part. */
function translateParts(text: string): string {
  for (const separator of [" + ", ": "]) {
    const at = text.indexOf(separator);
    if (at > 0) return translate(text.slice(0, at)) + separator + translate(text.slice(at + separator.length));
  }
  const numbered = /^(.*\D) (\d+)$/.exec(text);
  return numbered ? `${translate(numbered[1]!)} ${numbered[2]}` : text;
}

function translateFilled(text: string): string {
  const known = cache.get(text);
  if (known !== undefined) return known;
  let result: string | undefined;
  for (const { match, order, target } of patterns) {
    const found = match.exec(text);
    if (!found) continue;
    const slots: string[] = [];
    order.forEach((slot, position) => {
      slots[slot] = translateSlot(found[position + 1] ?? "");
    });
    result = fill(target, slots);
    break;
  }
  result ??= translateParts(text);
  if (cache.size > 2000) cache.clear();
  cache.set(text, result);
  return result;
}

const translate = (text: string): string =>
  en[text] ?? (/\p{L}{2,}/u.test(text) ? translateFilled(text) : text);

/** Translate a source string, or any text the domain produced, into the current language. */
export function t(source: string, ...slots: Slot[]): string;
export function t(source: string | undefined, ...slots: Slot[]): string | undefined;
export function t(source: string | undefined, ...slots: Slot[]): string | undefined {
  if (source === undefined) return undefined;
  if (current === "id") return slots.length ? fill(source, slots) : source;
  return slots.length ? fill(en[source] ?? source, slots) : translate(source);
}
