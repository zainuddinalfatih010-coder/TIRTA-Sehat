import { useEffect, useId, useState } from "react";
import { useText } from "../text/useText.js";
import { Icon } from "./Icon.jsx";

/** Lembar terang di atas halaman. Elemen dialog mengunci fokus, menutup dengan Esc, dan mengembalikan fokusnya. */
export function Sheet({ title, onClose, children }) {
  const { t } = useText();
  const [dialog, setDialog] = useState(null);
  const id = useId();
  useEffect(() => { dialog?.showModal(); }, [dialog]);
  const close = () => dialog.close();
  return (
    <dialog ref={setDialog} className="sheet" aria-labelledby={id} onClose={onClose} onClick={(event) => { if (event.target === dialog) close(); }}>
      <div className="sheet-body">
        <header>
          <h2 id={id}>{title}</h2>
          <button type="button" className="round-button on-paper" aria-label={t.umum.tutup} onClick={close}><Icon name="close" /></button>
        </header>
        {typeof children === "function" ? children(close) : children}
      </div>
    </dialog>
  );
}
