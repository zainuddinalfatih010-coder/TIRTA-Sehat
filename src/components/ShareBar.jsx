import { useId } from "react";
import { SURFACE_IDS } from "../data/surfaces.js";
import { pictureUrl } from "../gambar/assets.js";
import { zoneName } from "../logic/land.js";
import { totalSize } from "../logic/numbers.js";
import { useText } from "../text/useText.js";
import { Icon } from "./Icon.jsx";

const TILE = 88;

/** Tekstur bahan yang diulang, dipotong dari satu gambar berisi enam bahan. */
function Texture({ index }) {
  const id = useId();
  return (
    <svg width="100%" height="100%" aria-hidden="true">
      <pattern id={id} width={TILE} height={TILE} patternUnits="userSpaceOnUse">
        <image href={pictureUrl("bahan")} x={-index * TILE} width={TILE * SURFACE_IDS.length} height={TILE} />
      </pattern>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/** Satu balok yang dibagi menurut luas tiap zona. Bukan denah, karena letak zonanya tidak diketahui. */
export function ShareBar({ areas, all, selected, onSelect, onAdd }) {
  const { t, number } = useText();
  const total = totalSize(areas);
  const sorted = [...areas].sort((a, b) => b.size - a.size);
  const indexOf = (area) => SURFACE_IDS.indexOf(area.surface);
  return (
    <div className="shares">
      <div className="share-bar" aria-hidden="true">
        {sorted.map((area) => (
          <i key={area.id} className={area.id === selected ? "chosen" : ""} style={{ flexGrow: area.size / total }} onClick={() => onSelect(area.id)}><Texture index={indexOf(area)} /></i>
        ))}
      </div>
      <ul aria-label={t.lahan.daftarZona}>
        {sorted.map((area) => (
          <li key={area.id}>
            <button type="button" aria-pressed={area.id === selected} onClick={() => onSelect(area.id)}>
              <i className="texture" style={{ "--index": indexOf(area) }} />
              <span><strong>{number((area.size / total) * 100, area.size / total < 0.01 ? 2 : 0)}%</strong>{zoneName(all, area, t)}</span>
            </button>
          </li>
        ))}
        <li><button type="button" onClick={onAdd}><i className="add-dot"><Icon name="plus" size={20} /></i><span>{t.lahan.tambah}</span></button></li>
      </ul>
      <p>{t.lahan.catatanProporsi}</p>
    </div>
  );
}
