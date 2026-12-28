import { useState } from "react";
import { MAX_TOTAL_SIZE } from "../data/surfaces.js";
import { newArea } from "../logic/project.js";
import { useText } from "../text/useText.js";
import { MainButton } from "./MainButton.jsx";
import { NumberField } from "./NumberField.jsx";
import { Sheet } from "./Sheet.jsx";
import { SurfaceSelect } from "./SurfaceSelect.jsx";

/** Menambah zona: pilih bahan dan isi luasnya. start: bahan yang dipilih lebih dulu. room: sisa luas yang masih boleh diisi. */
export function AddZoneSheet({ start, room, onAdd, onClose }) {
  const { t, fill, number } = useText();
  const [surface, setSurface] = useState(start);
  const [size, setSize] = useState(null);
  const [name, setName] = useState("");
  const [tried, setTried] = useState(false);
  const checkSize = (value) => (value < 0.01 ? t.lahan.salahLuas : value > room ? fill(t.lahan.salahTotal, { maks: number(MAX_TOTAL_SIZE) }) : null);

  const submit = (event, close) => {
    event.preventDefault();
    const typed = event.currentTarget.querySelector("[aria-invalid=true]");
    setTried(true);
    if (size === null || typed) return;
    close();
    onAdd(newArea(surface, size, { name: name.trim() }));
  };

  return (
    <Sheet title={t.lahan.tambah} onClose={onClose}>
      {(close) => (
        <form noValidate onSubmit={(event) => submit(event, close)}>
          <SurfaceSelect value={surface} onChange={setSurface} />
          <NumberField label={t.lahan.luas} value={size} emptyValue={null} unit="m²" format={(value) => number(value, 2)} invalid={t.lahan.salahLuas} check={checkSize} onChange={setSize} />
          {tried && size === null && <p className="field-error" role="alert">{t.lahan.salahLuas}</p>}
          <label className="paper-field">
            <span>{t.lahan.namaZona}</span>
            <input value={name} maxLength={40} onChange={(event) => setName(event.target.value)} />
          </label>
          <MainButton type="submit">{t.lahan.tambah}</MainButton>
        </form>
      )}
    </Sheet>
  );
}
