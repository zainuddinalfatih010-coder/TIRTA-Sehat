import type { Point, Surface } from "../../domain/model";
import type { ProjectV2 } from "../../domain/projectV2";
import type { ComponentVariant } from "../../domain/intervention-contract";
import type { RainOutcome } from "../../domain/rainWhatIf";
import { bounds, contains, edgeDistance, normalise, project, spotsInside, visibleWalls } from "./isometric";

export type YardZone = {
  id: string;
  name: string;
  surface: Surface | null;
  polygon: Point[];
  anchor: Point;
  /** 0–1: how much of this area is under water. */
  flooded: number;
  residualM3: number;
};

export type YardSolution = {
  id: string;
  kind: "tank" | "well" | "garden" | "biopori";
  at: Point;
  /** 0–1: how full it is. */
  fill: number;
};

export type YardModel = {
  parcel: Point[];
  zones: YardZone[];
  solutions: YardSolution[];
  viewBox: string;
  schematic: boolean;
  /** 0–1: how much water runs off the parcel into the street drain. */
  overflow: number;
};

export const ROOF_HEIGHT = 2.6;

/** The roomiest spot in a shape, so labels and puddles stay inside it. */
function roomiestSpot(polygon: Point[]): Point {
  const box = bounds(polygon);
  let best = polygon[0]!;
  let room = -1;
  for (let row = 1; row < 16; row++)
    for (let column = 1; column < 16; column++) {
      const p = { x: box.x + (box.width * column) / 16, y: box.y + (box.height * row) / 16 };
      if (!contains(polygon, p)) continue;
      const distance = edgeDistance(polygon, p);
      if (distance > room + 1e-6) {
        room = distance;
        best = p;
      }
    }
  return best;
}

const solutionKind = (c: ComponentVariant): YardSolution["kind"] =>
  c.family === "storage"
    ? "tank"
    : c.family === "rain-garden"
      ? "garden"
      : c.family === "infiltration" && c.infiltrationType === "biopori"
        ? "biopori"
        : "well";

/** Tanks stand against the longest visible wall of the roof they serve. */
function besideRoof(roof: YardZone, parcel: Point[], taken: Point[]): Point | null {
  for (const wall of visibleWalls(roof.polygon).sort((a, b) => b.length - a.length)) {
    for (const along of [0.72, 0.35]) {
      const p = {
        x: wall.from.x + (wall.to.x - wall.from.x) * along + (wall.facesRight ? 1.05 : 0),
        y: wall.from.y + (wall.to.y - wall.from.y) * along + (wall.facesRight ? 0 : 1.05),
      };
      if (contains(parcel, p) && !contains(roof.polygon, p) && taken.every((t) => Math.hypot(t.x - p.x, t.y - p.y) > 1.8))
        return p;
    }
  }
  return null;
}

/** Where a picture of each solution goes. Positions illustrate the plan; they are not a survey. */
function placeSolutions(components: readonly ComponentVariant[], zones: YardZone[], parcel: Point[], outcome: RainOutcome | null): YardSolution[] {
  const taken: Point[] = [];
  /* Keep clear of the spots where each area shows its number. */
  const labels = zones.map((z) => z.anchor);
  const clear = (p: Point, others: Point[], gap: number) => others.every((o) => Math.hypot(o.x - p.x, o.y - p.y) > gap);
  const open = zones.filter((z) => z.surface !== "roof");
  return components.flatMap((c) => {
    if (c.family === "permeable") return [];
    const kind = solutionKind(c);
    const served = zones.filter((z) => c.targets.includes(z.id));
    const installed = zones.find((z) => z.id === c.treatment?.installationZoneId);
    const roof = served.find((z) => z.surface === "roof");
    let at = kind === "tank" && roof ? besideRoof(roof, parcel, [...taken, ...labels]) ?? besideRoof(roof, parcel, taken) : null;
    if (!at) {
      const hosts = [installed, ...served, ...open].filter((z): z is YardZone => !!z && z.surface !== "roof");
      const spots = hosts.flatMap((z) => [z.anchor, ...spotsInside(z.polygon, 2, 0.9)]);
      at =
        spots.find((p) => clear(p, taken, 2.6) && clear(p, labels, 3)) ??
        spots.find((p) => clear(p, taken, 2.6)) ??
        spots[0] ??
        null;
    }
    if (!at) return [];
    taken.push(at);
    const handled = outcome?.handledBySolution[c.id] ?? 0;
    return [{ id: c.id, kind, at, fill: Math.min(1, handled / 3) }];
  });
}

const viewBoxAround = (parcel: Point[], top: number): string => {
  const box = bounds(parcel.map((p) => project(p.x, p.y)));
  return [box.x - 0.9, box.y - top, box.width + 1.8, box.height + top + 1.9].map((n) => n.toFixed(2)).join(" ");
};

/** A bare square plot, shown until the first area is recorded. */
export function emptyYard(areaM2: number): YardModel {
  const side = Math.sqrt(areaM2);
  const parcel = [{ x: 0, y: 0 }, { x: side, y: 0 }, { x: side, y: side }, { x: 0, y: side }];
  return { parcel, zones: [], solutions: [], viewBox: viewBoxAround(parcel, 1.6), schematic: true, overflow: 0 };
}

export function buildYard(source: ProjectV2, components: readonly ComponentVariant[], outcome: RainOutcome | null): YardModel | null {
  const outline = source.parcel?.polygon ?? [];
  const drawn = source.zones.filter((z) => z.polygon.length > 2);
  if (outline.length < 3) return null;
  const [parcel, ...shapes] = normalise([outline, ...drawn.map((z) => z.polygon)]) as [Point[], ...Point[][]];
  const areaOf = (id: string | undefined) => source.parameters.find((p) => p.id === id)?.value ?? 0;
  const zones = drawn.map((z, i): YardZone => {
    const residualM3 = outcome?.residualByZone[z.id] ?? 0;
    const depthMm = (residualM3 / Math.max(1, areaOf(z.area.id))) * 1000;
    return {
      id: z.id,
      name: z.name,
      surface: z.surface,
      polygon: shapes[i]!,
      anchor: roomiestSpot(shapes[i]!),
      flooded: z.surface === "roof" || depthMm < 1 ? 0 : Math.min(1, 0.22 + Math.sqrt(depthMm / 130) * 0.8),
      residualM3,
    };
  });
  const top = zones.some((z) => z.surface === "roof") ? ROOF_HEIGHT + 0.4 : 1.6;
  return {
    parcel,
    zones,
    solutions: placeSolutions(components, zones, parcel, outcome),
    viewBox: viewBoxAround(parcel, top),
    schematic: drawn.some((z) => z.geometryContext === "schematic-area"),
    overflow: outcome && outcome.baselineM3 > 0 ? Math.min(1, outcome.residualM3 / 8) : 0,
  };
}
