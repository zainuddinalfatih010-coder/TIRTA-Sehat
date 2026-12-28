import { useId, useState } from "react";
import { readNumber } from "../logic/numbers.js";

/**
 * Isian angka yang menerima koma dan titik. Nilai yang salah tidak diteruskan:
 * pesannya tampil di bawah, dan hitungan tetap memakai nilai sah terakhir.
 * check(angka) menjawab pesan salah, atau null kalau boleh. emptyValue dipakai kalau isian boleh kosong.
 */
export function NumberField({ label, value, format = String, unit, check, onChange, emptyValue, invalid, action, placeholder }) {
  const [text, setText] = useState(null);
  const id = useId();

  const problemOf = (typed) => {
    if (typed.trim() === "" && emptyValue !== undefined) return null;
    const number = readNumber(typed);
    return number === null ? invalid : check?.(number) ?? null;
  };
  const problem = text === null ? null : problemOf(text);

  const type = (typed) => {
    setText(typed);
    if (problemOf(typed) === null) onChange(typed.trim() === "" ? emptyValue : readNumber(typed));
  };

  return (
    <div className="number-field">
      <div className={`paper-field ${problem ? "wrong" : ""}`}>
        <div className="field-top"><label htmlFor={id}>{label}</label>{action}</div>
        <div className="field-value">
          <input id={id} placeholder={placeholder} inputMode="decimal" autoComplete="off" value={text ?? (value === emptyValue ? "" : format(value))} aria-invalid={problem !== null} aria-describedby={`${id}-error`}
            onFocus={(event) => event.target.select()} onChange={(event) => type(event.target.value)} onBlur={() => { if (!problem) setText(null); }} />
          {unit && <span>{unit}</span>}
        </div>
      </div>
      <p className="field-error" id={`${id}-error`} role="alert">{problem}</p>
    </div>
  );
}
