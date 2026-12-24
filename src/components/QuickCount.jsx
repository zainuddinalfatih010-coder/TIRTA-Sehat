import { useId, useState } from "react";
import { EXAMPLE_RAIN } from "../data/example.js";
import { MAX_TOTAL_SIZE, SURFACE_IDS } from "../data/surfaces.js";
import { readNumber } from "../logic/places.js";
import { rainClass } from "../logic/rainClass.js";
import { areaWater } from "../logic/water.js";
import { useText } from "../text/useText.js";
import { MegaMendung } from "./MegaMendung.jsx";
import { layersFor } from "./waterTone.js";

const RAIN_CHOICES = [10, 30, 50, 100];
const GALLON = 19;

/** Pembuka Beranda: satu kalimat yang bisa diisi, dan jawabannya langsung keluar. */
export function QuickCount({ onSolve }) {
  const { t, number } = useText();
  const id = useId();
  const [surface, setSurface] = useState("roof");
  const [text, setText] = useState("60");
  const [rain, setRain] = useState(EXAMPLE_RAIN);

  const size = readNumber(text);
  const valid = size > 0 && size <= MAX_TOTAL_SIZE;
  const water = valid ? areaWater({ surface, size }, rain) : 0;
  const gallons = Math.round(water / GALLON);

  const submit = (event) => {
    event.preventDefault();
    if (valid) onSolve({ surface, size }, rain);
  };

  return (
    <form className="quick" onSubmit={submit} noValidate>
      <MegaMendung shape={0} layers={layersFor(rain)} />
      <h1>{t.quick.question}</h1>
      <div className="sentence">
        <Choice label={t.areas.surface} value={surface} onChange={setSurface} options={SURFACE_IDS.map((key) => [key, t.surfaces[key].name])} />
        {" "}{t.quick.sized}{" "}
        <span className="sentence-size">
          <input
            aria-label={t.areas.size}
            aria-invalid={!valid}
            aria-describedby={`${id}-hint`}
            inputMode="decimal"
            autoComplete="off"
            maxLength={7}
            value={text}
            style={{ width: `${Math.max(2, text.length) + 0.4}ch` }}
            onChange={(event) => setText(event.target.value)}
          />{" "}m²
        </span>
        {" "}{t.quick.under}{" "}
        <Choice label={t.quick.rain} value={rain} onChange={(value) => setRain(Number(value))} options={RAIN_CHOICES.map((mm) => [mm, t.rain.classes[rainClass(mm)], `${t.rain.classes[rainClass(mm)]}, ${mm} mm`])} />
      </div>
      <output className="answer">
        <strong>{number(water)}</strong> <span>{t.litres}</span>
      </output>
      <p id={`${id}-hint`}>{valid ? t.quick.meaning(rain, number(gallons)) : t.quick.hint}</p>
      <button type="submit" className="button solid">{t.quick.solve}</button>
    </form>
  );
}

/**
 * Pilihan yang menyatu dengan kalimat. Teksnya biasa, dan select aslinya ditumpuk transparan di atasnya.
 * options: [nilai, tulisan di kalimat, tulisan di daftar pilihan (boleh kosong)]
 */
function Choice({ label, value, options, onChange }) {
  return (
    <span className="choice">
      <span aria-hidden="true">{options.find(([key]) => key === value)[1]}</span>
      <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map(([key, name, detail]) => <option key={key} value={key}>{detail ?? name}</option>)}
      </select>
    </span>
  );
}
