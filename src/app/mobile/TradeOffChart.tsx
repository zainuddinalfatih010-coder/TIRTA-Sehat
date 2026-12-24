import { fmt, money } from "../shared/productionBridge";
import { t } from "../../i18n";

export type TradeOffPoint = { id: string; number: number; cost: number; residualM3: number };

const PLOT = { left: 48, right: 20, top: 18, bottom: 44 };

/** Rounds an axis end up to 1, 2, 2.5 or 5 times a power of ten, per step. */
function niceStep(max: number, steps: number): number {
  const raw = Math.max(max, 1e-6) / steps;
  const power = 10 ** Math.floor(Math.log10(raw));
  return ([1, 2, 2.5, 5, 10].find((n) => n * power >= raw - 1e-12) ?? 10) * power;
}

/** Each package as a dot: cheaper to the left, drier at the bottom. */
export function TradeOffChart({
  points,
  baselineM3,
  activeId,
  onPick,
  compact,
}: {
  points: readonly TradeOffPoint[];
  baselineM3: number;
  activeId: string | null;
  onPick: (id: string) => void;
  /** Narrow columns get a smaller drawing area, so the text keeps its size. */
  compact: boolean;
}) {
  const WIDTH = compact ? 330 : 560;
  const HEIGHT = compact ? 230 : 300;
  const maxX = Math.max(1, ...points.map((p) => p.cost)) * 1.1;
  const maxY = Math.max(baselineM3, 0.1) * 1.12;
  const stepX = niceStep(maxX, compact ? 4 : 5);
  const stepY = niceStep(maxY, 4);
  const ticks = (max: number, step: number) => Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step);
  const x = (cost: number) => PLOT.left + (cost / maxX) * (WIDTH - PLOT.left - PLOT.right);
  const y = (m3: number) => HEIGHT - PLOT.bottom - (m3 / maxY) * (HEIGHT - PLOT.top - PLOT.bottom);
  const active = points.find((p) => p.id === activeId);

  return (
    <figure className="tm-tradeoff">
      <figcaption>{t("Biaya dibanding sisa air. Kiri lebih murah, bawah lebih kering.")}</figcaption>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={t("Grafik biaya dan sisa air untuk {0} paket", points.length)}>
        {ticks(maxY, stepY).map((m3) => (
          <g key={m3}>
            <path d={`M${PLOT.left} ${y(m3)}H${WIDTH - PLOT.right}`} className="tm-tradeoff-grid" />
            <text x={PLOT.left - 8} y={y(m3) + 4} textAnchor="end">{fmt(m3)}</text>
          </g>
        ))}
        {ticks(maxX, stepX).map((cost) => (
          <text key={cost} x={x(cost)} y={HEIGHT - PLOT.bottom + 18} textAnchor="middle">{fmt(cost / 1_000_000)}</text>
        ))}
        <text x={PLOT.left - 8} y={HEIGHT - 6} textAnchor="start" className="tm-tradeoff-axis">m³ ↑</text>
        <text x={WIDTH - PLOT.right} y={HEIGHT - 6} textAnchor="end" className="tm-tradeoff-axis">{t("Biaya (juta rupiah) →")}</text>
        {active && (
          <path d={`M${PLOT.left} ${y(active.residualM3)}H${x(active.cost)}V${y(0)}`} className="tm-tradeoff-guide" />
        )}
        <circle cx={x(0)} cy={y(baselineM3)} r={5} className="tm-tradeoff-none" />
        <text x={x(0) + 10} y={y(baselineM3) - 8}>{t("Tanpa solusi")}</text>
        {[...points].sort((a, b) => Number(a.id === activeId) - Number(b.id === activeId)).map((p) => (
          <g key={p.id} className="tm-tradeoff-dot" data-active={p.id === activeId || undefined} onClick={() => onPick(p.id)}>
            <title>{`${t("Paket {0}", p.number)}: ${money(p.cost)}, ${fmt(p.residualM3)} m³`}</title>
            <circle cx={x(p.cost)} cy={y(p.residualM3)} r={16} fill="transparent" />
            <circle cx={x(p.cost)} cy={y(p.residualM3)} r={p.id === activeId ? 8 : 6} />
            <text x={x(p.cost) + 12} y={y(p.residualM3) + 4.5}>{p.number}</text>
          </g>
        ))}
      </svg>
    </figure>
  );
}
