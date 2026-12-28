import { useState } from "react";
import { COMPARE_RAINS, MAX_CUSTOM_RAIN } from "../data/projectDefaults.js";
import { useText } from "../text/useText.js";
import { MainButton } from "./MainButton.jsx";
import { NumberField } from "./NumberField.jsx";
import { Segments } from "./Segments.jsx";
import { Sheet } from "./Sheet.jsx";

/** Hujan 50 mm, 100 mm, atau Lainnya. withOther: false di Solusi dan Paket, tetapi hujan sendiri tetap ikut tampil. */
export function RainPicker({ rain, onChange, withOther = false }) {
  const { t, fill, number } = useText();
  const [draft, setDraft] = useState(null);
  const isCustom = !COMPARE_RAINS.includes(rain.mm);
  const mmText = (mm) => fill(t.umum.hujanMm, { n: number(mm, 1) });
  const options = COMPARE_RAINS.map((mm) => ({ id: mm, label: mmText(mm) }));
  if (withOther) options.push({ id: "other", label: isCustom ? `${t.lahan.lainnya}, ${mmText(rain.mm)}` : t.lahan.lainnya });
  else if (isCustom) options.push({ id: rain.mm, label: mmText(rain.mm) });

  const choose = (id) => {
    if (id === "other") setDraft({ mm: rain.mm, source: rain.source });
    else if (id !== rain.mm) onChange({ mm: id, source: "" });
  };
  const limitText = fill(t.umum.salahAngkaMaks, { maks: MAX_CUSTOM_RAIN });

  const submit = (event, close) => {
    event.preventDefault();
    if (event.currentTarget.querySelector("[aria-invalid=true]")) return;
    close();
    onChange({ mm: draft.mm, source: draft.source.trim() });
  };

  return (
    <>
      <Segments kind="radiogroup" className="rain-picker" label={t.umum.pilihHujan} options={options} value={withOther && isCustom ? "other" : rain.mm} onChange={choose} />
      {draft && (
        <Sheet title={t.umum.pilihHujan} onClose={() => setDraft(null)}>
          {(close) => (
            <form noValidate onSubmit={(event) => submit(event, close)}>
              <NumberField label={t.lahan.kedalaman} value={draft.mm} format={(value) => number(value, 1)} invalid={limitText} check={(mm) => (mm > MAX_CUSTOM_RAIN ? limitText : null)} onChange={(mm) => setDraft((now) => ({ ...now, mm }))} />
              <label className="paper-field">
                <span>{t.lahan.sumberHujan}</span>
                <input value={draft.source} maxLength={200} placeholder={t.lahan.contohSumber} onChange={(event) => setDraft({ ...draft, source: event.target.value })} />
              </label>
              <MainButton type="submit">{t.umum.selesai}</MainButton>
            </form>
          )}
        </Sheet>
      )}
    </>
  );
}
