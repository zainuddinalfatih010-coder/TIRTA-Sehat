import { SURFACE_IDS, SURFACES } from "../data/surfaces.js";
import { useText } from "../text/useText.js";

/** Enam bulatan bahan. volumes: limpasan tiap permukaan (m³), sizes: luasnya. */
export function Materials({ volumes, sizes, selected, onSelect }) {
  const { t, fill, litres } = useText();
  return (
    <div className="materials" role="group" aria-label={t.beranda.pilihBahan}>
      {SURFACE_IDS.map((id, index) => {
        const name = t.permukaan[SURFACES[id].text];
        const label = sizes[index] > 0 ? `${name}, ${fill(t.umum.liter, { n: litres(volumes[index]) })}` : fill(t.beranda.belumAda, { nama: name });
        return (
          <button key={id} type="button" aria-label={label} aria-pressed={index === selected} disabled={sizes[index] === 0} onClick={() => onSelect(index)}>
            <i className="texture" style={{ "--index": index }} />
            <span className="material-name" aria-hidden="true">{name}</span>
          </button>
        );
      })}
    </div>
  );
}
