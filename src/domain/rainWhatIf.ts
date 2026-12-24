import { evaluateEventPlan, snapshotPlan, type Plan } from "./planningEngine";
import { productionBaseline } from "./productionBaseline";
import type { ProjectV2 } from "./projectV2";
import { scientificScenarioContext } from "./scientificAuthoring";

export const MAX_RAIN_MM = 150;

export type RainOutcome = {
  rainMm: number;
  /** Runoff before any solution, in m³. */
  baselineM3: number;
  storedM3: number;
  infiltratedM3: number;
  /** Runoff that still leaves the parcel, in m³. */
  residualM3: number;
  residualByZone: Record<string, number>;
  /** Water each solution takes in, in m³. */
  handledBySolution: Record<string, number>;
  /** False when the chosen solutions still miss data, so only the baseline is shown. */
  solutionsCounted: boolean;
};

type Evidence = NonNullable<Plan["scientificEvidence"]>;

/**
 * The engine rejects a capacity that was reviewed for a different rain. A trial keeps the entered
 * capacity on purpose, so reviews that were valid for the saved rain follow the trial rain.
 * Reviews that were already out of date stay out of date.
 */
function followRain(evidence: Evidence, from: ProjectV2, to: ProjectV2, scenarioId: string): Evidence {
  const before = scientificScenarioContext(from, scenarioId);
  const after = scientificScenarioContext(to, scenarioId);
  return Object.fromEntries(
    Object.entries(evidence).map(([id, item]) => {
      const review = item.performance[scenarioId];
      const current =
        review && (Object.keys(before) as (keyof typeof before)[]).every((key) => review[key] === before[key]);
      return [
        id,
        current ? { ...item, performance: { ...item.performance, [scenarioId]: { ...review, ...after } } } : item,
      ];
    }),
  );
}

/** A copy of the project whose chosen scenario has a different rain depth. Nothing is saved. */
export function withRainDepth(project: ProjectV2, scenarioId: string, rainMm: number): ProjectV2 {
  const rainfallId = project.scenarios.find((s) => s.id === scenarioId)?.rainfall.id;
  const trial: ProjectV2 = {
    ...project,
    parameters: project.parameters.map((p) => (p.id === rainfallId ? { ...p, value: rainMm } : p)),
  };
  if (project.science)
    trial.science = {
      ...project.science,
      interventions: followRain(project.science.interventions, project, trial, scenarioId),
    };
  return trial;
}

/**
 * Runs the normal water balance at any rain depth. Solution capacity stays as entered for the
 * scenario, because capacity belongs to the tank or well and not to the rain.
 */
export function rainOutcome(
  project: ProjectV2,
  scenarioId: string,
  rainMm: number,
  solutions: readonly string[] | Plan,
): RainOutcome | null {
  const trial = withRainDepth(project, scenarioId, rainMm);
  const baseline = productionBaseline(trial, scenarioId);
  if (!baseline.ok) return null;
  const untouched: RainOutcome = {
    rainMm,
    baselineM3: baseline.value.runoffM3,
    storedM3: 0,
    infiltratedM3: 0,
    residualM3: baseline.value.runoffM3,
    residualByZone: Object.fromEntries(baseline.value.zones.map((z) => [z.id, z.runoffM3])),
    handledBySolution: {},
    solutionsCounted: true,
  };
  const plan =
    "components" in solutions
      ? { ...solutions, scientificEvidence: followRain(solutions.scientificEvidence ?? {}, project, trial, scenarioId) }
      : null;
  if (!plan && (solutions as readonly string[]).length === 0) return untouched;
  try {
    const result = evaluateEventPlan(
      trial,
      plan ?? snapshotPlan(trial, [...(solutions as readonly string[])], "what-if", "Pratinjau"),
      scenarioId,
    );
    if (!result.ok) return { ...untouched, solutionsCounted: false };
    const { stored, reused, infiltrated, residual, remainingByZone, components } = result.value;
    return {
      ...untouched,
      storedM3: stored + reused,
      infiltratedM3: infiltrated,
      residualM3: residual,
      residualByZone: { ...untouched.residualByZone, ...remainingByZone },
      handledBySolution: Object.fromEntries(components.map((c) => [c.id, c.handled])),
    };
  } catch {
    return { ...untouched, solutionsCounted: false };
  }
}
