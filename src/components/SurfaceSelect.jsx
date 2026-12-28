import { SURFACE_IDS, SURFACES } from "../data/surfaces.js";
import { useText } from "../text/useText.js";

export function SurfaceSelect({ value, onChange }) {
  const { t } = useText();
  return (
    <label className="paper-field">
      <span>{t.lahan.jenis}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {SURFACE_IDS.map((id) => <option key={id} value={id}>{t.permukaan[SURFACES[id].text]}</option>)}
      </select>
    </label>
  );
}
