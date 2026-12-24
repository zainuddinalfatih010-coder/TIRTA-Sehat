import { memo, useId, useMemo } from "react";
import type { Point, Surface } from "../../domain/model";
import { fmt } from "../shared/productionBridge";
import { t } from "../../i18n";
import { bounds, ground, path, project, spotsInside, visibleWalls } from "./isometric";
import { ROOF_HEIGHT, type YardModel, type YardSolution, type YardZone } from "./yardModel";

const TOP: Record<Surface | "none", string> = {
  roof: "#c9643f",
  paved: "#9fb0ba",
  porous: "#c3b494",
  soil: "#a3764c",
  vegetation: "#4fa06a",
  none: "#7f97a4",
};

const at = (p: Point, z = 0) => project(p.x, p.y, z);
const line = (a: Point, b: Point, z = 0) => {
  const from = at(a, z);
  const to = at(b, z);
  return `M${from.x.toFixed(2)} ${from.y.toFixed(2)}L${to.x.toFixed(2)} ${to.y.toFixed(2)}`;
};

/** Slab joints for concrete, a finer weave for porous paving, tile rows for roofs. */
function surfaceLines(zone: YardZone): string {
  const step = zone.surface === "paved" ? 2 : zone.surface === "porous" ? 0.6 : zone.surface === "roof" ? 0.5 : 0;
  if (!step) return "";
  const box = bounds(zone.polygon);
  const z = zone.surface === "roof" ? ROOF_HEIGHT : 0;
  const lines: string[] = [];
  for (let x = box.x + step; x < box.x + box.width; x += step)
    lines.push(line({ x, y: box.y }, { x, y: box.y + box.height }, z));
  if (zone.surface !== "roof")
    for (let y = box.y + step; y < box.y + box.height; y += step)
      lines.push(line({ x: box.x, y }, { x: box.x + box.width, y }, z));
  return lines.join("");
}

function Tree({ spot, size }: { spot: Point; size: number }) {
  const p = at(spot);
  return (
    <g>
      <ellipse cx={p.x} cy={p.y} rx={size * 0.62} ry={size * 0.3} fill="#0a3a2c" opacity={0.28} />
      <path d={`M${p.x} ${p.y}v${-size * 0.8}`} stroke="#6d4a2f" strokeWidth={0.14} />
      <circle cx={p.x} cy={p.y - size * 1.05} r={size * 0.56} fill="#2f7d50" />
      <circle cx={p.x - size * 0.16} cy={p.y - size * 1.22} r={size * 0.36} fill="#5bb277" />
    </g>
  );
}

function House({ zone }: { zone: YardZone }) {
  const inset = zone.polygon.map((p) => ({
    x: p.x + (zone.anchor.x - p.x) * 0.06,
    y: p.y + (zone.anchor.y - p.y) * 0.06,
  }));
  return (
    <>
      {visibleWalls(zone.polygon).map((wall, i) => {
        const along = (share: number): Point => ({
          x: wall.from.x + (wall.to.x - wall.from.x) * share,
          y: wall.from.y + (wall.to.y - wall.from.y) * share,
        });
        const windows = Math.floor(wall.length / 1.9);
        return (
          <g key={i}>
            <path
              d={path([at(wall.from), at(wall.to), at(wall.to, ROOF_HEIGHT), at(wall.from, ROOF_HEIGHT)])}
              fill={wall.facesRight ? "#d9e2e2" : "#f6f1e6"}
            />
            {Array.from({ length: windows }, (_, w) => {
              const middle = (w + 0.5) / windows;
              const half = 0.42 / wall.length;
              const a = along(middle - half);
              const b = along(middle + half);
              return (
                <path key={w} d={path([at(a, 0.95), at(b, 0.95), at(b, 1.85), at(a, 1.85)])} fill="#ffd98a" stroke="#8c6a4a" strokeWidth={0.06} />
              );
            })}
          </g>
        );
      })}
      <path d={ground(zone.polygon, ROOF_HEIGHT)} fill={TOP.roof} stroke="#8f3f24" strokeWidth={0.1} />
      <path d={ground(inset, ROOF_HEIGHT)} fill="none" stroke="#ffffff" strokeOpacity={0.28} strokeWidth={0.08} />
    </>
  );
}

function Solution({ item }: { item: YardSolution }) {
  const p = at(item.at);
  if (item.kind === "tank") {
    const height = 1.9;
    const water = height * Math.max(0.08, item.fill);
    return (
      <g>
        <ellipse cx={p.x} cy={p.y + 0.08} rx={1} ry={0.5} fill="#062433" opacity={0.35} />
        <path d={`M${p.x - 0.8} ${p.y - height}V${p.y}A.8 .4 0 0 0 ${p.x + 0.8} ${p.y}V${p.y - height}Z`} fill="#e9f7fa" />
        <path className="yard-level" d={`M${p.x - 0.8} ${p.y - water}V${p.y}A.8 .4 0 0 0 ${p.x + 0.8} ${p.y}V${p.y - water}Z`} fill="#2f8fe0" />
        <ellipse cx={p.x} cy={p.y - height} rx={0.8} ry={0.4} fill="#0d6e76" />
        <ellipse cx={p.x} cy={p.y - height} rx={0.26} ry={0.13} fill="#bfe9ec" />
      </g>
    );
  }
  if (item.kind === "well")
    return (
      <g>
        <ellipse cx={p.x} cy={p.y} rx={1.05} ry={0.54} fill="#dfe8ea" />
        <ellipse cx={p.x} cy={p.y} rx={0.78} ry={0.4} fill="#0a2c3d" />
        <ellipse className="yard-level" cx={p.x} cy={p.y + 0.05} rx={0.7 * Math.max(0.35, item.fill)} ry={0.34 * Math.max(0.35, item.fill)} fill="#2f8fe0" />
      </g>
    );
  if (item.kind === "garden")
    return (
      <g>
        <ellipse cx={p.x} cy={p.y} rx={1.75} ry={0.9} fill="#2d6b46" />
        <ellipse className="yard-level" cx={p.x} cy={p.y + 0.06} rx={1.4 * Math.max(0.3, item.fill)} ry={0.68 * Math.max(0.3, item.fill)} fill="#3aa0d8" />
        {[-1.15, -0.45, 0.4, 1.1].map((x, i) => (
          <path
            key={x}
            d={`M${p.x + x} ${p.y + (i % 2 ? 0.35 : -0.15)}q-.24-.5-.32-.85M${p.x + x} ${p.y + (i % 2 ? 0.35 : -0.15)}q.2-.55.34-.8M${p.x + x} ${p.y + (i % 2 ? 0.35 : -0.15)}v-1`}
            fill="none"
            stroke="#8fd9a3"
            strokeWidth={0.13}
            strokeLinecap="round"
          />
        ))}
      </g>
    );
  return (
    <g>
      {[[-0.75, 0], [0, -0.38], [0.75, 0], [0, 0.38]].map(([x, y]) => (
        <g key={`${x},${y}`}>
          <ellipse cx={p.x + x!} cy={p.y + y!} rx={0.3} ry={0.16} fill="#dfe8ea" />
          <ellipse cx={p.x + x!} cy={p.y + y!} rx={0.19} ry={0.1} fill="#0a2c3d" />
        </g>
      ))}
    </g>
  );
}

/** Falling rain. More and longer streaks as the depth grows; still lines when motion is reduced. */
const Rain = memo(function Rain({ viewBox, rainMm }: { viewBox: string; rainMm: number }) {
  const [x = 0, y = 0, width = 1, height = 1] = viewBox.split(" ").map(Number);
  const count = Math.round(Math.min(1, rainMm / 150) * 90);
  return (
    <g className="yard-rain" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const across = (i * 0.618034) % 1;
        const down = (i * 0.381966 * 1.7) % 1;
        const length = 0.7 + ((i * 7) % 5) * 0.16;
        return (
          <path
            key={i}
            d={`M${(x + across * width).toFixed(2)} ${(y + down * height * 0.8).toFixed(2)}l-.12 ${length.toFixed(2)}`}
            style={{ animationDelay: `${-((i * 0.137) % 0.9).toFixed(2)}s` }}
          />
        );
      })}
    </g>
  );
});

export function YardScene({
  model,
  rainMm,
  highlightId,
  onZoneClick,
  showValues = true,
}: {
  model: YardModel;
  rainMm: number;
  highlightId?: string | null;
  onZoneClick?: (id: string) => void;
  showValues?: boolean;
}) {
  const clip = useId().replace(/[^a-zA-Z0-9]/g, "");
  const { parcel, zones } = model;
  const decor = useMemo(
    () =>
      zones
        .filter((z) => z.surface === "vegetation")
        .flatMap((z) => spotsInside(z.polygon, 2.1, 0.55).map((spot, i) => ({ spot, size: 1 + (i % 3) * 0.22 }))),
    [zones],
  );
  /* Upright things are drawn from the back to the front so nearer ones cover farther ones. */
  const upright = [
    ...zones.filter((z) => z.surface === "roof").map((z) => ({ depth: z.anchor.x + z.anchor.y, key: z.id, node: <House zone={z} />, zone: z })),
    ...model.solutions.map((s) => ({ depth: s.at.x + s.at.y, key: s.id, node: <Solution item={s} />, zone: null })),
    ...decor
      .filter(({ spot }) => model.solutions.every((s) => Math.hypot(s.at.x - spot.x, s.at.y - spot.y) > 1.9))
      .map(({ spot, size }, i) => ({ depth: spot.x + spot.y, key: `tree-${i}`, node: <Tree spot={spot} size={size} />, zone: null })),
  ].sort((a, b) => a.depth - b.depth);

  const box = bounds(parcel);
  const right = box.x + box.width;
  const front = box.y + box.height;
  const drain = [
    { x: box.x, y: front + 0.35 },
    { x: right + 0.35, y: front + 0.35 },
    { x: right + 0.35, y: front + 1.25 },
    { x: box.x, y: front + 1.25 },
  ];
  const slab = visibleWalls(parcel);
  const clickable = (id: string) =>
    onZoneClick ? { onClick: () => onZoneClick(id), "data-clickable": true } : {};

  return (
    <svg className="yard-scene" viewBox={model.viewBox} role="img" aria-label={t("Gambar 3D halaman saat hujan {0} mm", fmt(rainMm))}>
      <defs>
        {zones.map((z) => (
          <clipPath key={z.id} id={`${clip}-${z.id}`}>
            <path d={ground(z.polygon, z.surface === "roof" ? ROOF_HEIGHT : 0)} />
          </clipPath>
        ))}
      </defs>

      {slab.map((wall, i) => (
        <path key={i} d={path([at(wall.from), at(wall.to), at(wall.to, -0.7), at(wall.from, -0.7)])} fill={wall.facesRight ? "#5d4330" : "#76563d"} />
      ))}
      <path d={ground(drain, -0.7)} fill="#0b2b3b" />
      <path className="yard-drain" d={ground(drain, -0.55)} fill="#e07b1a" style={{ opacity: model.overflow > 0.01 ? 0.3 + model.overflow * 0.7 : 0 }} />
      <path d={ground(parcel)} fill="#7f97a4" />

      {zones.filter((z) => z.surface !== "roof").map((z) => (
        <g key={z.id} className="yard-zone" data-active={highlightId === z.id || undefined} {...clickable(z.id)}>
          <title>{t(z.name)}</title>
          <path className="yard-top" d={ground(z.polygon)} fill={TOP[z.surface ?? "none"]} />
          <g clipPath={`url(#${clip}-${z.id})`}>
            <path d={surfaceLines(z)} fill="none" stroke="#08293d" strokeOpacity={0.16} strokeWidth={0.06} />
            <path
              className="yard-puddle"
              d={ground(z.polygon)}
              style={{ transform: `scale(${z.flooded})`, transformOrigin: `${at(z.anchor).x}px ${at(z.anchor).y}px` }}
            />
          </g>
          <path className="yard-edge" d={ground(z.polygon)} />
        </g>
      ))}

      {upright.map((item) =>
        item.zone ? (
          <g key={item.key} className="yard-zone" data-active={highlightId === item.zone.id || undefined} {...clickable(item.zone.id)}>
            <title>{t(item.zone.name)}</title>
            {item.node}
            <g clipPath={`url(#${clip}-${item.zone.id})`}>
              <path d={surfaceLines(item.zone)} fill="none" stroke="#5e2411" strokeOpacity={0.32} strokeWidth={0.07} />
            </g>
            <path className="yard-edge" d={ground(item.zone.polygon, ROOF_HEIGHT)} />
          </g>
        ) : (
          <g key={item.key} className="yard-prop">{item.node}</g>
        ),
      )}

      <Rain viewBox={model.viewBox} rainMm={rainMm} />

      {showValues &&
        zones.map((z) => {
          const p = at(z.anchor, z.surface === "roof" ? ROOF_HEIGHT : 0);
          const text = `${fmt(z.residualM3)} m³`;
          const width = text.length * 0.42 + 0.7;
          return (
            <g key={z.id} className="yard-tag" data-dry={z.residualM3 < 0.005 || undefined} aria-hidden="true">
              <rect x={p.x - width / 2} y={p.y - 0.62} width={width} height={1.2} rx={0.6} />
              <text x={p.x} y={p.y + 0.26} textAnchor="middle">{text}</text>
            </g>
          );
        })}
    </svg>
  );
}
