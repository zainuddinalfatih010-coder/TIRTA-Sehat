import { useRef, useState } from "react";
import { MAX_TOTAL_SIZE, SURFACE_IDS, SURFACES } from "../data/surfaces.js";
import { pictureUrl } from "../gambar/assets.js";
import { newArea } from "../logic/project.js";
import { useText } from "../text/useText.js";
import { DockAction } from "./DockAction.jsx";
import { MainButton } from "./MainButton.jsx";
import { NumberField } from "./NumberField.jsx";

/** Lahan yang masih kosong: ketuk satu permukaan, isi luasnya, lalu tiang pertamanya muncul. */
export function FirstZone({ onAdd }) {
  const { t, fill, number } = useText();
  const [surface, setSurface] = useState("roof");
  const [size, setSize] = useState(null);
  const [tried, setTried] = useState(false);
  const form = useRef(null);
  const nameOf = (id) => t.permukaan[SURFACES[id].text];
  const name = nameOf(surface).toLowerCase();
  const checkSize = (value) => (value < 0.01 ? t.lahan.salahLuas : value > MAX_TOTAL_SIZE ? fill(t.lahan.salahTotal, { maks: number(MAX_TOTAL_SIZE) }) : null);

  const submit = (event) => {
    event.preventDefault();
    setTried(true);
    if (size === null || form.current.querySelector("[aria-invalid=true]")) form.current.querySelector(".number-field input").focus();
    else onAdd(newArea(surface, size));
  };

  return (
    <form id="first-zone" className="first-zone" noValidate ref={form} onSubmit={submit}>
      <h1>{t.lahan.mulai}</h1>
      <fieldset className="surface-tiles">
        <legend className="sr-only">{t.lahan.jenis}</legend>
        {SURFACE_IDS.map((id) => (
          <label key={id}>
            <input type="radio" name="surface" value={id} checked={id === surface} onChange={() => setSurface(id)} />
            <img src={pictureUrl(`atas_${SURFACES[id].picture}`)} alt="" />
            <span className="only-wide">{nameOf(id)}</span><span className="only-narrow">{t.permukaanPendek[SURFACES[id].text]}</span>
          </label>
        ))}
      </fieldset>
      <div className="first-size paper">
        <NumberField label={fill(t.lahan.luasNama, { nama: name })} value={size} emptyValue={null} unit="m²" placeholder={t.lahan.contohLuas} format={(value) => number(value, 2)} invalid={t.lahan.salahLuas} check={checkSize} onChange={setSize} />
        {tried && size === null && <p className="field-error" role="alert">{t.lahan.salahLuas}</p>}
      </div>
      <DockAction className="sticky-action"><MainButton type="submit" form="first-zone">{fill(t.lahan.tambahNama, { nama: name })}</MainButton></DockAction>
    </form>
  );
}
