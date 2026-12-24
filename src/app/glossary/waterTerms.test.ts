import { expect, it } from "vitest";
import { WATER_TERMS, quizQuestion } from "./waterTerms";

it("asks every word once before repeating, with three different answers", () => {
  const rounds = WATER_TERMS.map((_, i) => quizQuestion(i));
  expect(new Set(rounds.map((r) => r.term.id)).size).toBe(WATER_TERMS.length);
  for (const { term, choices } of rounds) {
    expect(new Set(choices).size).toBe(3);
    expect(choices).toContain(term);
  }
  expect(new Set(rounds.map((r) => r.choices.indexOf(r.term))).size).toBe(3);
});
