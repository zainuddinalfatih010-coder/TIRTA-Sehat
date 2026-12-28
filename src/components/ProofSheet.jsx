import { useState } from "react";
import { MAX_DEPTH, MAX_MINUTES } from "../logic/proof.js";
import { useText } from "../text/useText.js";
import { MainButton } from "./MainButton.jsx";
import { NumberField } from "./NumberField.jsx";
import { Sheet } from "./Sheet.jsx";

/** Mencatat berapa menit genangan surut. from dan to: batas tanggalnya, supaya sebelum tidak lewat dari sesudah. */
export function ProofSheet({ title, entry, from, to, onSave, onClose }) {
  const { t, number } = useText();
  const b = t.bukti;
  const [values, setValues] = useState(entry ?? { date: to, minutes: null, depth: null, place: "" });
  const [tried, setTried] = useState(false);
  const set = (key) => (value) => setValues((now) => ({ ...now, [key]: value }));
  const wrongDate = !values.date || values.date > to || (from && values.date < from);

  const submit = (event, close) => {
    event.preventDefault();
    setTried(true);
    if (values.minutes === null || wrongDate || event.currentTarget.querySelector("[aria-invalid=true]")) return;
    close();
    onSave({ ...values, place: values.place.trim() });
  };

  return (
    <Sheet title={title} onClose={onClose}>
      {(close) => (
        <form noValidate onSubmit={(event) => submit(event, close)}>
          <NumberField label={b.lama} value={values.minutes} emptyValue={null} invalid={b.salahMenit} check={(value) => (value > 0 && value <= MAX_MINUTES ? null : b.salahMenit)} onChange={set("minutes")} />
          {tried && values.minutes === null && <p className="field-error" role="alert">{b.salahMenit}</p>}
          <label className="paper-field">
            <span>{b.tanggal}</span>
            <input type="date" value={values.date} min={from ?? undefined} max={to} onChange={(event) => set("date")(event.target.value)} />
          </label>
          {tried && wrongDate && <p className="field-error" role="alert">{b.salahTanggal}</p>}
          <NumberField label={b.kedalaman} value={values.depth} emptyValue={null} unit="cm" format={(value) => number(value, 1)} invalid={b.salahDalam} check={(value) => (value <= MAX_DEPTH ? null : b.salahDalam)} onChange={set("depth")} />
          <label className="paper-field">
            <span>{b.tempat}</span>
            <input value={values.place} maxLength={60} onChange={(event) => set("place")(event.target.value)} />
          </label>
          <MainButton type="submit">{b.simpan}</MainButton>
          {entry && <button type="button" className="link-button" onClick={() => { close(); onSave(null); }}>{b.hapus}</button>}
        </form>
      )}
    </Sheet>
  );
}
