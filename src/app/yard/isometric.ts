import type { Point } from "../../domain/model";

/** Draws ground coordinates (metres) as a raised, angled view. `z` is height above the ground. */
export type Projector = (x: number, y: number, z?: number) => Point;

const COS = Math.cos(Math.PI / 6);
const SIN = 0.5;

export const project: Projector = (x, y, z = 0) => ({ x: (x - y) * COS, y: (x + y) * SIN - z });

export const path = (points: readonly Point[]): string =>
  points.length ? `M${points.map((p) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join("L")}Z` : "";

export const ground = (polygon: readonly Point[], z = 0): string =>
  path(polygon.map((p) => project(p.x, p.y, z)));

export function bounds(points: readonly Point[]) {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/** Rescales any drawing so its longest side is 20 units; diagrams and measured plans then look alike. */
export function normalise(polygons: readonly (readonly Point[])[]): Point[][] {
  const box = bounds(polygons.flat());
  const scale = 20 / Math.max(box.width, box.height, 1e-6);
  return polygons.map((polygon) => polygon.map((p) => ({ x: (p.x - box.x) * scale, y: (p.y - box.y) * scale })));
}

export function contains(polygon: readonly Point[], p: Point): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i]!;
    const b = polygon[j]!;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

export function edgeDistance(polygon: readonly Point[], p: Point): number {
  return Math.min(
    ...polygon.map((a, i) => {
      const b = polygon[(i + 1) % polygon.length]!;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const length = dx * dx + dy * dy;
      const along = length ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / length)) : 0;
      return Math.hypot(p.x - a.x - along * dx, p.y - a.y - along * dy);
    }),
  );
}

export type Wall = { from: Point; to: Point; facesRight: boolean; length: number };

/** The walls of an extruded shape that the viewer can see, farthest first. */
export function visibleWalls(polygon: readonly Point[]): Wall[] {
  const area = polygon.reduce((sum, a, i) => {
    const b = polygon[(i + 1) % polygon.length]!;
    return sum + a.x * b.y - b.x * a.y;
  }, 0);
  const side = area >= 0 ? 1 : -1;
  return polygon
    .map((from, i) => {
      const to = polygon[(i + 1) % polygon.length]!;
      const normal = { x: (to.y - from.y) * side, y: -(to.x - from.x) * side };
      return {
        wall: { from, to, facesRight: normal.x > normal.y, length: Math.hypot(to.x - from.x, to.y - from.y) },
        visible: normal.x + normal.y > 1e-9,
        depth: from.x + from.y + to.x + to.y,
      };
    })
    .filter((w) => w.visible)
    .sort((a, b) => a.depth - b.depth)
    .map((w) => w.wall);
}

/** Evenly spread spots inside a shape, always the same for the same shape. */
export function spotsInside(polygon: readonly Point[], spacing: number, margin: number): Point[] {
  const box = bounds(polygon);
  const spots: Point[] = [];
  let row = 0;
  for (let y = box.y + spacing / 2; y < box.y + box.height; y += spacing, row++) {
    for (let x = box.x + spacing / 2 + (row % 2 ? spacing / 2 : 0); x < box.x + box.width; x += spacing) {
      const p = { x: x + Math.sin(x * 12.9 + y * 7.3) * spacing * 0.18, y: y + Math.cos(x * 5.1 + y * 9.7) * spacing * 0.18 };
      if (contains(polygon, p) && edgeDistance(polygon, p) >= margin) spots.push(p);
    }
  }
  return spots.sort((a, b) => a.x + a.y - b.x - b.y);
}
