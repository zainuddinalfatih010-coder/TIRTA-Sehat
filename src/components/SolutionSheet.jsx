import { SOLUTION_DEFAULTS } from "../data/projectDefaults.js";
import { SOLUTIONS } from "../data/solutions.js";
import { UNIT_CAPACITY } from "../logic/formulas.js";
import { readRupiah } from "../logic/numbers.js";
import { MAX_COUNT, MAX_NUMBER } from "../logic/project.js";
import { useText } from "../text/useText.js";
import { NumberField } from "./NumberField.jsx";
import { Sheet } from "./Sheet.jsx";

const MOST = { porosity: 1, rate: 1000, hours: 24 };

/** Ukuran, harga, dan lahan satu solusi. Semua perubahan yang sah langsung dihitung. */
export function SolutionSheet({ id, project, onChange, onClose }) {
  const { t, fill, number, litres } = useText();
  const unit = project.solutions[id];
  const { room, soak } = UNIT_CAPACITY[id](unit, project.soil);
  const setUnit = (values) => onChange({ ...project, solutions: { ...project.solutions, [id]: { ...unit, ...values } } });

  const field = (key, label, value, change, max = MOST[key] ?? MAX_NUMBER) => {
    const problem = key in MOST || max !== MAX_NUMBER ? fill(t.umum.salahAngkaMaks, { maks: number(max) }) : t.umum.salahAngka;
    const rupiah = key === "price" ? { read: readRupiah, invalid: t.umum.salahRupiah } : {};
    return <NumberField key={key} label={label} value={value} format={(shown) => number(shown, 3)} invalid={problem} check={(typed) => (typed > max ? fill(t.umum.salahAngkaMaks, { maks: number(max) }) : null)} onChange={change} {...rupiah} />;
  };

  return (
    <Sheet title={t.solusi[SOLUTIONS[id].text]} onClose={onClose}>
      {(close) => (
        <>
          <p className="unit-room"><span>{t.solusi.kapasitas}</span><strong>{fill(t.umum.liter, { n: litres(room + soak) })}</strong></p>
          <div className="field-grid">
            {field("count", id === "garden" ? t.solusi.ukuranM2 : t.solusi.ukuran, unit.count, (count) => setUnit({ count: Math.round(count) }), MAX_COUNT)}
            {Object.keys(SOLUTION_DEFAULTS[id]).map((key) => field(key, t.solusi[key], unit[key], (value) => setUnit({ [key]: value })))}
            {id === "tank" && field("reuse", t.solusi.dipakai, project.reuse * 1000, (value) => onChange({ ...project, reuse: value / 1000 }))}
          </div>
          {id !== "tank" && (
            <>
              <p className="paper-label">{t.solusi.tanah}</p>
              <div className="field-grid">
                {field("rate", t.solusi.serapan, project.soil.rate, (rate) => onChange({ ...project, soil: { ...project.soil, rate } }))}
                {field("hours", t.solusi.lama, project.soil.hours, (hours) => onChange({ ...project, soil: { ...project.soil, hours } }))}
              </div>
            </>
          )}
          <button type="button" className="soft-button strong" onClick={close}>{t.umum.selesai}</button>
        </>
      )}
    </Sheet>
  );
}
