import { useState } from "react";
import { useText } from "../text/useText.js";
import { MainButton } from "./MainButton.jsx";
import { Sheet } from "./Sheet.jsx";

/** Lembar kecil untuk memberi atau mengganti nama proyek. */
export function NameSheet({ title, start = "", action, onSave, onClose }) {
  const { t } = useText();
  const [name, setName] = useState(start);
  return (
    <Sheet title={title} onClose={onClose}>
      {(close) => (
        <form onSubmit={(event) => { event.preventDefault(); close(); onSave(name.trim()); }}>
          <label className="paper-field">
            <span>{t.beranda.namaProyek}</span>
            <input value={name} maxLength={60} placeholder={t.beranda.contohNama} onChange={(event) => setName(event.target.value)} />
          </label>
          <MainButton type="submit">{action}</MainButton>
        </form>
      )}
    </Sheet>
  );
}
