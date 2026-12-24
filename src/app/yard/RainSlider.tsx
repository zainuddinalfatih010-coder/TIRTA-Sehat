import type { CSSProperties } from "react";
import { MAX_RAIN_MM } from "../../domain/rainWhatIf";
import { t } from "../../i18n";

export function RainSlider({ value, onChange }: { value: number; onChange: (mm: number) => void }) {
  return (
    <label className="yard-slider" style={{ "--share": value / MAX_RAIN_MM } as CSSProperties}>
      <input
        type="range"
        min={0}
        max={MAX_RAIN_MM}
        step={5}
        value={value}
        aria-label={t("Curah hujan percobaan")}
        aria-valuetext={`${value} mm`}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <output>{value} mm</output>
    </label>
  );
}
