import { layersFor, waterTone } from "./waterTone.js";

// Tiga gumpalan untuk setiap hari: geser x (bagian lebar kolom), letak y, dan jari-jari (bagian lebar kolom).
const LOBES = [[-0.32, 0, 0.17], [0, 6, 0.25], [0.32, -2, 0.18]];

/** Awan satu minggu. Tiap hari punya awan sendiri, makin tebal kalau hujannya makin banyak. */
export function WeekClouds({ days, width, height }) {
  const column = width / days.length;
  const step = Math.min(8, column / 11);
  const most = Math.max(0, ...days.map((day) => layersFor(day.rain)));
  const cloud = (day, order, grow, color) =>
    LOBES.map(([x, y, r]) => <circle key={`${day.date}${x}`} cx={(order + 0.5 + x) * column} cy={y} r={r * column + grow} fill={color} />);

  return (
    <svg className="week-clouds" width={width} height={height} aria-hidden="true">
      {/* Garis tepi putih digambar lebih dulu, lalu lapisan luar ke dalam. */}
      {days.map((day, order) => day.rain > 0 && cloud(day, order, layersFor(day.rain) * step + 3, "#fbfcff"))}
      {Array.from({ length: most }, (_, index) => most - index).map((layer) => (
        <g key={layer}>
          {days.map((day, order) => {
            const layers = layersFor(day.rain);
            return layer <= layers && cloud(day, order, layer * step, waterTone(layers > 1 ? (layer - 1) / (layers - 1) : 0));
          })}
        </g>
      ))}
    </svg>
  );
}
