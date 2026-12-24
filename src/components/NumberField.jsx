import { useState } from "react";

/** Isian angka bulat. Selama diketik boleh kosong, dan nilai terakhir yang benar dipakai lagi saat ditinggalkan. */
export function NumberField({ label, value, max, disabled, onChange }) {
  const [draft, setDraft] = useState(null);
  const write = (event) => {
    const text = event.target.value.replace(/\D/g, "");
    setDraft(text);
    if (text !== "") onChange(Math.min(max, Number(text)));
  };
  return <input inputMode="numeric" autoComplete="off" aria-label={label} disabled={disabled} value={draft ?? value} onChange={write} onBlur={() => setDraft(null)} />;
}
