import { useState } from "react";
import { MAX_TOTAL_SIZE, SURFACES } from "../data/surfaces.js";
import { runoffVolume } from "../logic/formulas.js";
import { zoneName } from "../logic/land.js";
import { totalSize } from "../logic/numbers.js";
import { useText } from "../text/useText.js";
import { Icon } from "./Icon.jsx";
import { NumberField } from "./NumberField.jsx";
import { RunoffSlider } from "./RunoffSlider.jsx";
import { Sheet } from "./Sheet.jsx";
import { SurfaceSelect } from "./SurfaceSelect.jsx";

/** Kartu terang untuk mengubah satu zona. Jenis dan namanya ada di lembar yang terbuka dari judulnya. */
export function ZoneCard({ areas, area, rain, onChange, onRemove }) {
  const { t, fill, number, litres, coefficient } = useText();
  const [open, setOpen] = useState(false);
  const [help, setHelp] = useState(false);
  const name = zoneName(areas, area, t);
  const change = (values) => onChange({ ...area, ...values });
  const room = MAX_TOTAL_SIZE - totalSize(areas) + area.size;
  const checkSize = (size) => (size < 0.01 ? t.lahan.salahLuas : size > room ? fill(t.lahan.salahTotal, { maks: number(MAX_TOTAL_SIZE) }) : null);

  return (
    <section className="paper zone-card" aria-label={name}>
      <header>
        <h2>
          <button type="button" aria-label={fill(t.lahan.ubah, { zona: name })} onClick={() => setOpen(true)}><span>{name}</span><Icon name="down" /></button>
        </h2>
        <button type="button" className="zone-delete" aria-label={`${t.umum.hapus} ${name}`} onClick={onRemove}>{t.umum.hapus}</button>
        <span className="zone-runoff-short">{fill(t.umum.liter, { n: litres(runoffVolume(rain, [area])) })}</span>
      </header>
      <div className="zone-fields">
        <NumberField key={`size-${area.id}`} label={t.lahan.luas} value={area.size} unit="m²" format={(value) => number(value, 2).replace(/[.\u00a0](?=\d{3})/g, "")} invalid={t.lahan.salahLuas} check={checkSize} onChange={(size) => change({ size })} />
        <NumberField key={`c-${area.id}`} label={t.lahan.koef} value={area.c} format={coefficient} invalid={t.lahan.salahC} check={(c) => (c > 1 ? t.lahan.salahC : null)} onChange={(c) => change({ c })}
          action={<button type="button" className="help-button" aria-label={t.lahan.apaC} aria-expanded={help} onClick={() => setHelp(!help)}>?</button>} />
      </div>
      {help && <p className="zone-help">{t.lahan.koefArti}</p>}
      <RunoffSlider value={area.c} onChange={(c) => change({ c })} />
      <p className="zone-runoff"><span>{t.lahan.limpasan}</span><strong>{fill(t.umum.liter, { n: litres(runoffVolume(rain, [area])) })}</strong></p>

      {open && (
        <Sheet title={name} onClose={() => setOpen(false)}>
          {(close) => (
            <>
              <SurfaceSelect value={area.surface} onChange={(surface) => change({ surface, c: SURFACES[surface].runoff })} />
              <label className="paper-field">
                <span>{t.lahan.namaZona}</span>
                <input value={area.name} maxLength={40} placeholder={t.permukaan[SURFACES[area.surface].text]} onChange={(event) => change({ name: event.target.value })} />
              </label>
              <p className="paper-label">{t.lahan.koef}: {coefficient(area.c)}</p>
              <RunoffSlider value={area.c} onChange={(c) => change({ c })} />
              <div className="sheet-row">
                <button type="button" className="soft-button" onClick={() => { close(); onRemove(); }}>{t.umum.hapus}</button>
                <button type="button" className="soft-button strong" onClick={close}>{t.umum.selesai}</button>
              </div>
            </>
          )}
        </Sheet>
      )}
    </section>
  );
}
