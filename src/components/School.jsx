import { useText } from "../text/useText.js";
import { SURFACE_COLORS } from "./AreaBlock.jsx";
import { isoDrawer } from "./iso.js";
import { Plant } from "./Plant.jsx";
import { Puddle } from "./Puddle.jsx";

const SCALE = 25;
const WALL = 2.7;
const iso = isoDrawer(SCALE, [398, 88]);

const ROOF = [[0, 0], [10, 0], [10, 3], [6, 3], [6, 8], [0, 8]];
const GROUNDS = [
  { surface: "paved", corners: [[6, 3], [14, 3], [14, 8], [20, 8], [20, 10], [6, 10]] },
  { surface: "soil", corners: [[14, 3], [20, 3], [20, 8], [14, 8]] },
  { surface: "garden", corners: [[10, 0], [20, 0], [20, 3], [10, 3]] },
  { surface: "porous", corners: [[0, 8], [6, 8], [6, 10], [0, 10]] },
];

const range = (from, to, step) => Array.from({ length: Math.ceil((to - from) / step) }, (_, index) => from + index * step);
const PAVED_LINES = [
  ...range(8, 20, 2).map((x) => iso.line([x, x < 14 ? 3 : 8], [x, 10])),
  ...range(4, 10, 2).map((y) => iso.line([6, y], [y < 8 ? 14 : 20, y])),
].join("");
const POROUS_LINES = [
  ...range(0.75, 6, 0.75).map((x) => iso.line([x, 8], [x, 10])),
  ...range(8.5, 10, 0.5).map((y) => iso.line([0, y], [6, y])),
].join("");
const ROOF_LINES = range(0.7, 8, 0.7).map((y) => iso.line([0, y], [y < 3 ? 10 : 6, y], WALL)).join("");

const FRONT_WALLS = [[[0, 8], [6, 8]], [[6, 3], [10, 3]]];
const SIDE_WALLS = [[[6, 3], [6, 8]], [[10, 0], [10, 3]]];
const WINDOWS = [
  ...[0.7, 2.5, 4.3].map((x) => [[x, 8], [x + 1, 8]]),
  ...[6.8, 8.4].map((x) => [[x, 3], [x + 0.9, 3]]),
  ...[4, 6].map((y) => [[6, y + 1], [6, y]]),
  [[10, 2], [10, 1]],
];

// Titik yang ditunjuk, lalu letak tulisannya. end: tulisan rata kanan.
const LABELS = [
  { area: "a1", from: iso.point(8.6, 0.4, WALL), to: [598, 78] },
  { area: "a4", from: iso.point(18, 0.6), to: [752, 214] },
  { area: "a3", from: iso.point(19.4, 6), to: [724, 448] },
  { area: "a2", from: iso.point(9.4, 9.3), to: [262, 420], end: true },
  { area: "a5", from: iso.point(1.6, 9.5), to: [148, 296], end: true },
];

const TANK_SPOTS = [[6.9, 7.2], [6.9, 5.2]];
const WELL_SPOTS = [[13, 9], [16.6, 9]];

function Tank({ x, y }) {
  const [left, bottom] = iso.point(x, y);
  return (
    <g transform={`translate(${left.toFixed(1)} ${bottom.toFixed(1)})`}>
      <path d="M-17 -44v40a17 9 0 0 0 34 0v-40" fill="#2c6be0" stroke="#fbfcff" strokeWidth="2.5" />
      <ellipse cy="-44" rx="17" ry="9" fill="#dcebfb" stroke="#fbfcff" strokeWidth="2.5" />
      <path d="M-17 -30a17 9 0 0 0 34 0M-17 -17a17 9 0 0 0 34 0" fill="none" stroke="#101a4c" strokeWidth="1.6" />
    </g>
  );
}

function Well({ x, y }) {
  const [left, top] = iso.point(x, y);
  return (
    <g transform={`translate(${left.toFixed(1)} ${top.toFixed(1)})`}>
      <ellipse rx="24" ry="13" fill="#fbfcff" stroke="#14215a" strokeWidth="2.5" />
      <ellipse rx="16" ry="8.5" fill="#101a4c" />
      <path d="M-15 0h30M-12 -4h24M-12 4h24" stroke="#8199cc" strokeWidth="1.6" />
    </g>
  );
}

/** Gambar sekolah contoh. balance adalah hasil waterBalance, counts adalah solusi yang terpasang. */
export function School({ areas, balance, rain, counts, compact }) {
  const { t, number } = useText();
  const share = (id, full) => Math.sqrt(balance.leftByArea[id] / full);
  const paved = share("a2", 3060) * 4;
  const soil = share("a3", 300) * 1.6;

  return (
    <svg className="school" viewBox={compact ? "172 8 668 492" : "76 4 772 500"} role="img" aria-label={t.home.picture}>
      <path d={iso.wall([0, 10], [20, 10], 0, -1)} fill="#0c1540" />
      <path d={iso.wall([20, 0], [20, 10], 0, -1)} fill="#1b2c73" />
      {GROUNDS.map(({ surface, corners }) => <path key={surface} d={iso.flat(corners)} fill={SURFACE_COLORS[surface]} />)}
      <path d={PAVED_LINES} stroke="#aebfe0" strokeWidth="1.4" />
      <path d={POROUS_LINES} stroke="#8199cc" strokeWidth="1.2" />
      <clipPath id="school-paved"><path d={iso.flat(GROUNDS[0].corners)} /></clipPath>
      <clipPath id="school-soil"><path d={iso.flat(GROUNDS[1].corners)} /></clipPath>
      <g clipPath="url(#school-paved)">{paved > 0.2 && <Puddle center={iso.point(10.4, 6.6)} radius={paved * SCALE} rain={rain} />}</g>
      <g clipPath="url(#school-soil)">{soil > 0.2 && <Puddle center={iso.point(17, 5.5)} radius={soil * SCALE} rain={rain} />}</g>
      {WELL_SPOTS.slice(0, counts.well).map(([x, y]) => <Well key={x} x={x} y={y} />)}
      {[[12, 0.9], [13.6, 1.9], [15.4, 0.8], [17, 1.8], [18.7, 0.9]].map(([x, y], index) => (
        <Plant key={x} at={iso.point(x, y)} height={26 + (index % 2) * 9} />
      ))}
      {SIDE_WALLS.map(([a, b]) => <path key={String(a)} d={iso.wall(a, b, WALL)} fill="#ccd8ee" />)}
      {FRONT_WALLS.map(([a, b]) => <path key={String(a)} d={iso.wall(a, b, WALL)} fill="#fbfcff" />)}
      {WINDOWS.map(([a, b]) => <path key={String(a)} d={iso.wall(a, b, 1.9, 0.9)} fill="#14215a" />)}
      <path d={iso.flat(ROOF, WALL)} fill={SURFACE_COLORS.roof} stroke="#fbfcff" strokeWidth="3" />
      <path d={ROOF_LINES} stroke="#4d66b8" strokeWidth="1.6" />
      {TANK_SPOTS.slice(0, counts.tank).reverse().map(([x, y]) => <Tank key={y} x={x} y={y} />)}

      {!compact && LABELS.map(({ area, from, to, end }) => {
        const { surface } = areas.find((item) => item.id === area);
        const x = to[0] + (end ? -9 : 9);
        return (
          <g key={area} className="school-label" textAnchor={end ? "end" : "start"} fill="#fbfcff" aria-hidden="true">
            <path d={`M${from[0].toFixed(1)} ${from[1].toFixed(1)}L${to[0]} ${to[1]}`} stroke="#fbfcff" strokeWidth="2" />
            <circle cx={from[0]} cy={from[1]} r="4.5" />
            <text x={x} y={to[1] - 1} fontSize="19" fontWeight="700">{t.surfaces[surface].short}</text>
            <text x={x} y={to[1] + 25} fontSize="26" fontWeight="900">{number(balance.leftByArea[area])} L</text>
          </g>
        );
      })}
    </svg>
  );
}
