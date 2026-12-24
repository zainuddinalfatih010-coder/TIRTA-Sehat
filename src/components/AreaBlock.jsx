import { blockBox } from "../logic/layout.js";
import { isoDrawer } from "./iso.js";
import { Plant } from "./Plant.jsx";
import { Puddle } from "./Puddle.jsx";

export const SURFACE_COLORS = { roof: "#14215a", paved: "#dfe7f5", porous: "#b9c9e6", soil: "#e8a820", garden: "#1c7a5a" };
const LINE_COLORS = { roof: "#4d66b8", paved: "#aebfe0", porous: "#8199cc", soil: "#c98a10", garden: "#2f9873" };
const BASE = 12;

// Air 172 liter per m² menutup seluruh permukaan balok. Itu sedikit di atas hujan 150 mm.
const FULL_COVER = 172;

function gridLines(iso, surface, side) {
  const gap = { roof: 1.2, paved: 2, porous: 0.8, soil: 0, garden: 0 }[surface];
  if (!gap) return "";
  const count = Math.min(12, Math.max(2, Math.round(side / gap)));
  const z = surface === "roof" ? side * 0.3 : 0;
  const steps = Array.from({ length: count - 1 }, (_, index) => ((index + 1) * side) / count);
  return steps.map((at) => iso.line([0, at], [side, at], z) + (surface === "roof" ? "" : iso.line([at, 0], [at, side], z))).join("");
}

/** Satu area sebagai satu balok. Luas atasnya sebanding dengan m², genangannya sebanding dengan sisa air. */
export function AreaBlock({ size, surface, left, rain, scale }) {
  const { width, height, rise } = blockBox(size, surface, scale);
  const side = Math.sqrt(size);
  const iso = isoDrawer(scale, [width / 2, rise]);
  const square = [[0, 0], [side, 0], [side, side], [0, side]];
  const base = BASE / scale;
  const puddle = Math.sqrt(left / FULL_COVER / Math.PI) * scale * 1.2247;
  const isRoof = surface === "roof";
  const wallHeight = side * 0.3;

  return (
    <svg className="area-block" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path d={iso.wall([0, side], [side, side], 0, -base)} fill="#0c1540" />
      <path d={iso.wall([side, 0], [side, side], 0, -base)} fill="#1b2c73" />
      <path d={iso.flat(square)} fill={isRoof ? "#dfe7f5" : SURFACE_COLORS[surface]} />
      {isRoof ? (
        <>
          <path d={iso.wall([0, side * 0.84], [side * 0.84, side * 0.84], wallHeight)} fill="#fbfcff" />
          <path d={iso.wall([side * 0.84, 0], [side * 0.84, side * 0.84], wallHeight)} fill="#ccd8ee" />
          <Windows iso={iso} side={side} height={wallHeight} />
          <path d={iso.flat(square.map(([x, y]) => [x * 0.88, y * 0.88]), wallHeight)} fill={SURFACE_COLORS.roof} stroke="#fbfcff" strokeWidth="2" />
          <g transform={`translate(${width / 2} ${0}) scale(0.88) translate(${-width / 2} 0)`}>
            <path d={gridLines(iso, surface, side)} stroke={LINE_COLORS.roof} strokeWidth="1.4" />
          </g>
          {puddle > 1 && <Puddle center={iso.point(side * 0.93, side * 0.93)} radius={Math.min(puddle, width * 0.3)} rain={rain} />}
        </>
      ) : (
        <>
          <path d={gridLines(iso, surface, side)} stroke={LINE_COLORS[surface]} strokeWidth="1.3" />
          {puddle > 1 && <Puddle center={iso.point(side / 2, side / 2)} radius={puddle} rain={rain} />}
          {surface === "garden" && [[0.16, 0.2], [0.5, 0.1], [0.84, 0.16], [0.12, 0.62]].map(([x, y]) => (
            <Plant key={`${x}-${y}`} at={iso.point(side * x, side * y)} height={Math.min(26, side * scale * 0.24)} />
          ))}
        </>
      )}
    </svg>
  );
}

function Windows({ iso, side, height }) {
  const at = [0.12, 0.4, 0.66];
  return (
    <g fill="#14215a">
      {at.map((x) => <path key={x} d={iso.wall([side * x, side * 0.84], [side * (x + 0.12), side * 0.84], height * 0.66, height * 0.25)} />)}
      {at.map((y) => <path key={y} d={iso.wall([side * 0.84, side * y], [side * 0.84, side * (y + 0.12)], height * 0.66, height * 0.25)} />)}
    </g>
  );
}
