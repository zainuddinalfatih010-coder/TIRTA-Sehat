import { layersFor, waterTone } from "./waterTone.js";

const MAX_LAYERS = 15;
const PATTERN_WIDTH = 1440;

// Gumpalan awan: letak x, letak y, dan jari-jari. Polanya diulang ke kanan sampai layar penuh.
const LOBES = [
  [60, 0, 44], [150, 12, 30], [330, -14, 40], [420, 8, 52], [505, 0, 30], [700, -18, 40], [790, 14, 58],
  [880, 12, 40], [1010, -14, 36], [1120, 8, 46], [1210, 20, 62], [1310, 6, 40], [1420, 2, 54],
];

function lobesFor(width, scale) {
  const repeats = Math.ceil(width / (PATTERN_WIDTH * scale)) || 0;
  return Array.from({ length: repeats }, (_, repeat) =>
    LOBES.map(([x, y, r]) => ({ x: (x + repeat * PATTERN_WIDTH) * scale, y: y * scale, r: r * scale })),
  ).flat();
}

/** Satu lapis awan: pita lurus di atas ditambah semua gumpalannya. */
function Layer({ lobes, width, grow, color, hidden }) {
  return (
    <g fill={color}>
      <rect width={width} height={Math.max(0, grow)} />
      {lobes.map((lobe) => (
        <circle key={`${lobe.x}-${lobe.r}`} cx={lobe.x} cy={lobe.y} style={{ r: hidden ? 0 : lobe.r + grow }} />
      ))}
    </g>
  );
}

/** Awan Mega Mendung yang menggantung di bawah menu. Jumlah lapisnya mengikuti hujan. */
export function Clouds({ width, rain, scale = 1, step = 9, lobes = lobesFor(width, scale) }) {
  const layers = layersFor(rain);
  const height = (82 * scale) + MAX_LAYERS * step + 6;
  return (
    <svg className="clouds" width={width} height={height} aria-hidden="true">
      <Layer lobes={lobes} width={width} grow={layers ? layers * step + 4 : 0} color="#fbfcff" hidden={!layers} />
      {Array.from({ length: MAX_LAYERS }, (_, index) => {
        const layer = MAX_LAYERS - index;
        const shown = Math.min(layer, layers);
        const tone = layers > 1 ? (shown - 1) / (layers - 1) : 0;
        return <Layer key={layer} lobes={lobes} width={width} grow={shown * step} color={waterTone(Math.max(0, tone))} hidden={!layers} />;
      })}
    </svg>
  );
}
