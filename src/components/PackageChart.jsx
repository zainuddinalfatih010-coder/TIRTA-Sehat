import { bubbleRadii, niceTicks, scale } from "../logic/bubbles.js";
import { packageName } from "../logic/solutionNames.js";
import { useText } from "../text/useText.js";
import { PackageBubble } from "./PackageBubble.jsx";
import { StatusIcon } from "./Status.jsx";

// Bidang gambar dalam satuan rancangan: x dari biaya, y dari liter sisa.
const SIZE = { width: 1368, height: 768 };
// right dipakai kalau tidak ada paket "semua solusi" di ujung kanan, supaya gelembung terpilih tidak tertutup tombol.
const PLOT = { left: 254, right: 914, rightWithFull: 1214, top: 264, bottom: 528, costs: 714 };
// Nama gelembung pindah ke atasnya kalau gelembung lain yang lebih rendah terlalu dekat dan akan menutupinya.
const NAME_SPACE = 140;
const percent = (x, y) => ({ left: `${(x / SIZE.width) * 100}%`, top: `${(y / SIZE.height) * 100}%` });

/** Grafik gelembung: mendatar biaya, tegak liter sisa. main: paket yang digambar besar. overText: tanda lewat batas. */
export function PackageChart({ packages, main, selected, onSelect, overText }) {
  const { t, litres, number, money } = useText();
  const left = packages.map((pack) => pack.left);
  // Paket berisi semua solusi diberi nama kalau lewat batas, karena itu yang paling sering ditanyakan.
  const most = Math.max(...packages.map((pack) => pack.ids.length));
  const fullPack = packages.find((pack) => pack.over && pack.ids.length === most && !main.includes(pack));
  const xOf = scale(packages.map((pack) => pack.cost), PLOT.left, fullPack ? PLOT.rightWithFull : PLOT.right);
  const yOf = scale(left, PLOT.bottom, PLOT.top);
  const spots = packages.map((pack) => ({ ...pack, x: xOf(pack.cost), y: yOf(pack.left) }));
  const big = main.map((pack) => spots.find((spot) => spot.id === pack.id));
  const radii = bubbleRadii(big, selected.id);
  const nameAbove = (spot) => big.some((other, index) => other !== spot && other.y > spot.y && Math.abs(other.x - spot.x) < radii[index] + NAME_SPACE);
  const full = spots.find((spot) => spot.id === fullPack?.id);
  const path = [...big, ...(full ? [full] : [])].sort((a, b) => a.cost - b.cost);
  const name = (pack) => packageName(pack.ids, t);
  const label = (pack) => `${name(pack)}, ${litres(pack.left)} ${t.paket.satuan}, ${money(pack.cost)}${pack.over ? `, ${overText(pack)}` : ""}`;

  return (
    <div className="chart">
      {niceTicks(Math.min(...left), Math.max(...left)).map((tick) => (
        <div className="chart-line" key={tick} style={{ top: percent(0, yOf(tick)).top }} aria-hidden="true"><span>{number(tick * 1000)} L</span></div>
      ))}
      <svg className="chart-path" viewBox={`0 0 ${SIZE.width} ${SIZE.height}`} preserveAspectRatio="none" aria-hidden="true">
        {path.slice(1).map((spot, index) => <line key={spot.id} x1={path[index].x} y1={path[index].y} x2={spot.x} y2={spot.y} />)}
      </svg>
      <span className="chart-cost is-title" style={{ top: percent(0, PLOT.costs).top }}>{t.paket.biayaContoh}</span>

      {spots.filter((spot) => !big.includes(spot) && spot !== full).map((spot) => (
        <button key={spot.id} type="button" className="dot" style={percent(spot.x, spot.y)} aria-label={label(spot)} onClick={() => onSelect(spot.id)}><span aria-hidden="true">{name(spot)}</span></button>
      ))}
      {full && (
        <button type="button" className="dot is-full" style={percent(full.x, full.y)} aria-label={label(full)} onClick={() => onSelect(full.id)}>
          <span aria-hidden="true"><strong>{t.paket.semua}</strong>{litres(full.left)} L<em><StatusIcon status="risky" size={20} />{overText(full)}</em></span>
        </button>
      )}
      {big.map((spot, index) => (
        <button key={spot.id} type="button" className="bubble" aria-pressed={spot.id === selected.id} aria-label={label(spot)} onClick={() => onSelect(spot.id)}
          style={{ ...percent(spot.x, spot.y), "--r": radii[index], "--delay": `${index * 90}ms` }}>
          <PackageBubble ids={spot.ids} />
          {spot.id !== selected.id && <span className={`bubble-name ${nameAbove(spot) ? "is-above" : ""}`} aria-hidden="true"><strong>{name(spot)}</strong>{litres(spot.left)} L</span>}
        </button>
      ))}
      {[...new Map([...big, ...(full ? [full] : [])].map((spot) => [spot.cost, spot])).values()].map((spot) => (
        <span key={spot.id} className={`chart-cost ${spot.cost === selected.cost ? "is-chosen" : ""}`} style={percent(spot.x, PLOT.costs)} aria-hidden="true">{money(spot.cost)}</span>
      ))}
    </div>
  );
}
