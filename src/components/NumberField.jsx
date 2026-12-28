import { useId, useRef, useState } from "react";
import { readNumber, withoutUnit } from "../logic/numbers.js";
import { useText } from "../text/useText.js";

/**
 * Isian angka yang menerima koma dan titik. Nilai yang salah tidak diteruskan:
 * pesannya tampil di bawah, dan hitungan kembali ke nilai sebelum diketik.
 * read(tulisan, bahasa) membaca tulisannya menjadi angka, atau null kalau salah.
 * first: isian ini yang aktif saat lembarnya terbuka.
 * check(angka) menjawab pesan salah, atau null kalau boleh. emptyValue dipakai kalau isian boleh kosong.
 */
export function NumberField({ label, value, format, read = readNumber, unit, check, onChange, emptyValue, invalid, action, placeholder, first }) {
  const { language, number: write } = useText();
  const [text, setText] = useState(null);
  const before = useRef(value);
  const id = useId();

  const problemOf = (typed) => {
    if (typed.trim() === "" && emptyValue !== undefined) return null;
    const number = read(withoutUnit(typed, unit), language);
    return number === null ? invalid : check?.(number) ?? null;
  };
  const problem = text === null ? null : problemOf(text);

  const type = (typed) => {
    if (text === null) before.current = value;
    setText(typed);
    if (problemOf(typed) === null) onChange(typed.trim() === "" ? emptyValue : read(withoutUnit(typed, unit), language));
    else if (value !== before.current) onChange(before.current);
  };

  const shown = value === emptyValue ? "" : format ? format(value) : write(value, 3);

  return (
    <div className="number-field">
      <div className={`paper-field ${problem ? "wrong" : ""}`}>
        <div className="field-top"><label htmlFor={id}>{label}</label>{action}</div>
        <div className="field-value">
          <input id={id} ref={(input) => { if (first) input?.setAttribute("autofocus", ""); }} placeholder={placeholder} inputMode="decimal" autoComplete="off" value={text ?? shown} aria-invalid={problem !== null} aria-describedby={`${id}-error`}
            onFocus={(event) => event.target.select()} onChange={(event) => type(event.target.value)} onBlur={() => { if (!problem) setText(null); }} />
          {unit && <span>{unit}</span>}
        </div>
      </div>
      <p className="field-error" id={`${id}-error`} role="alert">{problem}</p>
    </div>
  );
}
