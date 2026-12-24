import { describe, expect, it } from "vitest";
import { currentDemoProject, evaluate } from "../app/shared/productionBridge";
import { rainOutcome } from "./rainWhatIf";

const project = currentDemoProject(true, false);
const all = ["tank", "soak", "garden", "biopori"];

describe("rain what-if", () => {
  it("matches the normal engine at the scenario's own depth", () => {
    for (const [id, mm] of [["r50", 50], ["r100", 100]] as const) {
      const expected = evaluate(project, id, all)!;
      const actual = rainOutcome(project, id, mm, all)!;
      expect(actual.solutionsCounted).toBe(true);
      expect(actual.baselineM3).toBeCloseTo(expected.baseline.runoffM3, 9);
      expect(actual.residualM3).toBeCloseTo(expected.residual, 9);
    }
  });

  it("never loses water and never improves as rain gets heavier", () => {
    let previous = 0;
    for (let mm = 0; mm <= 150; mm += 10) {
      const r = rainOutcome(project, "r50", mm, all)!;
      expect(r.storedM3 + r.infiltratedM3 + r.residualM3).toBeCloseTo(r.baselineM3, 6);
      expect(r.residualM3).toBeGreaterThanOrEqual(previous - 1e-9);
      expect(Object.values(r.residualByZone).reduce((a, b) => a + b, 0)).toBeCloseTo(r.residualM3, 6);
      previous = r.residualM3;
    }
  });

  it("leaves the project unchanged", () => {
    const before = JSON.stringify(project);
    rainOutcome(project, "r50", 120, all);
    expect(JSON.stringify(project)).toBe(before);
  });

  it("falls back to the baseline when a solution is unknown", () => {
    const r = rainOutcome(project, "r50", 50, ["missing"])!;
    expect(r.solutionsCounted).toBe(false);
    expect(r.residualM3).toBe(r.baselineM3);
  });
});
