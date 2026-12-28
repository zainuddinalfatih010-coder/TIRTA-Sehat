import { useText } from "../text/useText.js";

/** Penggeser koefisien C dari 0 (meresap semua) sampai 1 (mengalir semua). */
export function RunoffSlider({ value, onChange }) {
  const { t, coefficient } = useText();
  return (
    <div className="runoff-slider" style={{ "--part": value }}>
      <div className="slider-line">
        <input type="range" min="0" max="1" step="0.01" value={value} aria-label={t.lahan.koef} aria-valuetext={coefficient(value)} onChange={(event) => onChange(Number(event.target.value))} />
        <span className="knob-mark knob-dot" aria-hidden="true" />
      </div>
      <div className="slider-ends" aria-hidden="true"><span>{t.lahan.kiri}</span><span>{t.lahan.kanan}</span></div>
    </div>
  );
}
