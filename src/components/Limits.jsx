import { useState } from "react";
import { readRupiah } from "../logic/numbers.js";
import { MAX_NUMBER } from "../logic/project.js";
import { useText } from "../text/useText.js";
import { NumberField } from "./NumberField.jsx";
import { Sheet } from "./Sheet.jsx";
import { StatusIcon } from "./Status.jsx";

function Meter({ label, value, limit, over }) {
  return (
    <span className={`meter ${over ? "is-over" : ""}`}>
      <span className="meter-text"><span>{label}</span><span>{over && <StatusIcon status="risky" size={20} />}<strong>{value.text}</strong> {limit.text}</span></span>
      <span className="meter-line"><i style={{ transform: `scaleX(${limit.amount ? Math.min(1, value.amount / limit.amount) : 0})` }} /></span>
    </span>
  );
}

/** Dua batang biaya dan lahan. Ditekan untuk mengubah batasnya. */
export function Limits({ cost, land, limits, onChange }) {
  const { t, fill, number, money } = useText();
  const [open, setOpen] = useState(false);
  const limitText = (amount, text) => (amount === null ? t.solusi.atur : fill(t.solusi.dari, { batas: text(amount) }));
  const rupiah = (amount) => money(amount).replace("Rp", "");
  const metres = (amount) => `${number(amount, 1)} m²`;
  const tooMuch = fill(t.umum.salahAngkaMaks, { maks: number(MAX_NUMBER) });
  const field = (key, label, more) => <NumberField label={label} value={limits[key]} emptyValue={null} format={(value) => number(value, 2)} invalid={t.umum.salahAngka} check={(value) => (value > MAX_NUMBER ? tooMuch : null)} {...more} onChange={(value) => onChange({ ...limits, [key]: value })} />;

  return (
    <>
      <button type="button" className="limits" onClick={() => setOpen(true)}>
        <span className="sr-only">{t.solusi.ubahBatas}. </span>
        <Meter label={t.solusi.biaya} value={{ amount: cost, text: money(cost) }} limit={{ amount: limits.budget, text: limitText(limits.budget, rupiah) }} over={limits.budget !== null && cost > limits.budget} />
        <Meter label={t.solusi.lahan} value={{ amount: land, text: metres(land) }} limit={{ amount: limits.land, text: limitText(limits.land, metres) }} over={limits.land !== null && land > limits.land} />
      </button>
      {open && (
        <Sheet title={t.solusi.ubahBatas} onClose={() => setOpen(false)}>
          {(close) => (
            <>
              {field("budget", t.solusi.batasBiaya, { read: readRupiah, invalid: t.umum.salahRupiah })}
              {field("land", t.solusi.batasLahan)}
              <p className="paper-label">{t.solusi.tanpaBatas}</p>
              <button type="button" className="soft-button strong" onClick={close}>{t.umum.selesai}</button>
            </>
          )}
        </Sheet>
      )}
    </>
  );
}
