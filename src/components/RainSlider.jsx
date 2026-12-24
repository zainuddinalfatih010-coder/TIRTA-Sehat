import { useId } from "react";
import { MAX_RAIN } from "../data/surfaces.js";
import { useText } from "../text/useText.js";

function rainClass(rain) {
  if (rain === 0) return "none";
  if (rain < 20) return "light";
  if (rain < 50) return "medium";
  if (rain < 100) return "heavy";
  return "veryHeavy";
}

export function RainSlider({ rain, onChange }) {
  const { t } = useText();
  const id = useId();
  const reading = `${rain} mm, ${t.rain.classes[rainClass(rain)]}`;
  return (
    <div className="rain-slider">
      <div className="rain-slider-text">
        <label htmlFor={id}>{t.rain.label}</label>
        <output htmlFor={id}>{reading}</output>
      </div>
      <input
        id={id}
        type="range"
        min="0"
        max={MAX_RAIN}
        step="5"
        value={rain}
        aria-valuetext={reading}
        style={{ "--fill": `${(rain / MAX_RAIN) * 100}%` }}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}
