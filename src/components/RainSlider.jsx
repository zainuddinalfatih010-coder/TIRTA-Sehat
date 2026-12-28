import { useText } from "../text/useText.js";
import { Drop } from "./Icon.jsx";

const MAX = 100;

/** Penggeser hujan 0 sampai 100 mm. Memakai input range asli, jadi papan ketik dan layar sentuh langsung jalan. */
export function RainSlider({ value, onChange }) {
  const { t, fill } = useText();
  return (
    <div className="rain-slider" style={{ "--part": value / MAX }}>
      <div className="slider-line">
        <input type="range" min="0" max={MAX} step="1" value={value} aria-label={t.beranda.penggeser} aria-valuetext={fill(t.umum.hujanMm, { n: value })} onChange={(event) => onChange(Number(event.target.value))} />
        <span className="knob-mark" aria-hidden="true"><Drop size={20} /></span>
      </div>
      <div className="slider-scale" aria-hidden="true">
        <span className={value < 14 ? "hidden" : ""}>0</span>
        <strong>{value}</strong>
        <span className={value > 72 ? "hidden" : ""}>{MAX} mm</span>
      </div>
    </div>
  );
}
