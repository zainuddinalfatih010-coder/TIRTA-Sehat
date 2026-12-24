import { useId, useState } from "react";
import { MAX_TOTAL_SIZE, SURFACE_IDS } from "../data/surfaces.js";
import { readNumber } from "../logic/places.js";
import { useText } from "../text/useText.js";
import { SURFACE_COLORS } from "./AreaBlock.jsx";

/** Membaca ukuran dari isian. Hasilnya null kalau belum lengkap atau bukan angka. */
function readSize(mode, fields) {
  if (mode === "size") return readNumber(fields.size) || null;
  const length = readNumber(fields.length);
  const width = readNumber(fields.width);
  return length && width ? length * width : null;
}

/** Formulir satu area. used adalah luas area lain, untuk menjaga batas total. */
export function AreaForm({ area, used, onSave, onCancel }) {
  const { t, language, number } = useText();
  const id = useId();
  const [surface, setSurface] = useState(area?.surface ?? "roof");
  const [mode, setMode] = useState(area ? "size" : "sides");
  const [fields, setFields] = useState({ length: "", width: "", size: area ? String(area.size).replace(".", language === "id" ? "," : ".") : "", name: area?.name ?? "" });
  const [error, setError] = useState("");
  const size = readSize(mode, fields);
  const write = (key) => (event) => { setFields({ ...fields, [key]: event.target.value }); setError(""); };

  const submit = (event) => {
    event.preventDefault();
    if (!size) return setError(t.areas.errorNumber);
    const total = used + size;
    if (total > MAX_TOTAL_SIZE) return setError(t.areas.errorTotal(number(total, 1)));
    return onSave({ surface, size: Math.round(size * 100) / 100, name: fields.name.trim() });
  };

  const input = (key, label) => (
    <label className="field">
      <span>{label}</span>
      <input inputMode="decimal" autoComplete="off" value={fields[key]} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} onChange={write(key)} />
    </label>
  );

  return (
    <form className="area-form" onSubmit={submit} noValidate>
      <fieldset className="surface-choice">
        <legend>{t.areas.surface}</legend>
        {SURFACE_IDS.map((key) => (
          <label key={key}>
            <input type="radio" name={`${id}-surface`} value={key} checked={surface === key} onChange={() => setSurface(key)} />
            <span className="swatch" style={{ background: SURFACE_COLORS[key] }} />
            <span><strong>{t.surfaces[key].name}</strong> <small>{t.surfaces[key].hint}</small></span>
          </label>
        ))}
      </fieldset>
      <fieldset className="tabs">
        <legend className="visually-hidden">{t.areas.measure}</legend>
        {[["sides", t.areas.bySides], ["size", t.areas.bySize]].map(([key, label]) => (
          <label key={key}>
            <input type="radio" name={`${id}-mode`} checked={mode === key} onChange={() => { setMode(key); setError(""); }} />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
      <div className="fields">
        {mode === "sides" ? <>{input("length", t.areas.length)}{input("width", t.areas.width)}</> : input("size", t.areas.size)}
      </div>
      {mode === "sides" && size > 0 && <p className="size-result">{t.areas.sizeResult(number(size, 2))}</p>}
      <label className="field">
        <span>{t.areas.name}</span>
        <input maxLength={40} autoComplete="off" value={fields.name} onChange={write("name")} />
      </label>
      <p className="error" id={`${id}-error`} role="alert">{error}</p>
      <div className="actions">
        <button type="submit" className="button solid">{area ? t.areas.save : t.areas.add}</button>
        {onCancel && <button type="button" className="button" onClick={onCancel}>{t.cancel}</button>}
      </div>
    </form>
  );
}
