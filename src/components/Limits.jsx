import { useState } from "react";
import { readRupiah } from "../logic/numbers.js";
import { MAX_NUMBER } from "../logic/project.js";
import { useText } from "../text/useText.js";
import { Icon } from "./Icon.jsx";
import { NumberField } from "./NumberField.jsx";
import { Sheet } from "./Sheet.jsx";
import { StatusIcon } from "./Status.jsx";

function Meter({ label, value, limit, over, onOpen }) {
  return (
    <button type="button" className={`meter ${over ? "is-over" : ""}`} onClick={onOpen}>
      <span className="meter-text"><span>{label}</span><span>{over && <StatusIcon status="risky" size={20} />}<strong>{value.text}</strong></span>{" "}<span className="limit-chip"><Icon name="edit" size={16} />{limit.text}</span></span>
      <span className="meter-line"><i style={{ transform: `scaleX(${limit.amount ? Math.min(1, value.amount / limit.amount) : 0})` }} /></span>
    </button>
  );
}

/** Dua batang biaya dan lahan. Masing-masing ditekan untuk mengubah batasnya sendiri. */
export function Limits({ cost, land, limits, onChange }) {
  const { t, fill, number, money } = useText();
  const [open, setOpen] = useState(null);
  const limitText = (amount, text) => (amount === null ? t.solusi.atur : fill(t.solusi.dari, { batas: text(amount) }));
  const rupiah = (amount) => money(amount).replace("Rp", "");
  const metres = (amount) => `${number(amount, 1)} m²`;
  const tooMuch = fill(t.umum.salahAngkaMaks, { maks: number(MAX_NUMBER) });
  const field = (key, label, more) => <NumberField label={label} value={limits[key]} emptyValue={null} format={(value) => number(value, 2)} first={open === key} invalid={t.umum.salahAngka} check={(value) => (value > MAX_NUMBER ? tooMuch : null)} {...more} onChange={(value) => onChange({ ...limits, [key]: value })} />;

  return (
    <>
      <div className="limits" role="group" aria-label={t.solusi.ubahBatas}>
        <Meter onOpen={() => setOpen("budget")} label={t.solusi.biaya} value={{ amount: cost, text: money(cost) }} limit={{ amount: limits.budget, text: limitText(limits.budget, rupiah) }} over={limits.budget !== null && cost > limits.budget} />
        <Meter onOpen={() => setOpen("land")} label={t.solusi.lahan} value={{ amount: land, text: metres(land) }} limit={{ amount: limits.land, text: limitText(limits.land, metres) }} over={limits.land !== null && land > limits.land} />
      </div>
      {open && (
        <Sheet title={t.solusi.ubahBatas} onClose={() => setOpen(null)}>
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
