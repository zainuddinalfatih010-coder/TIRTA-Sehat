import { useEffect, useRef } from "react";
import { useText } from "../text/useText.js";

/** Pertanyaan sebelum tindakan yang tidak bisa dibatalkan. Tombol Esc dan Batal menutupnya. */
export function ConfirmDialog({ title, text, confirm, onConfirm, onClose }) {
  const { t } = useText();
  const dialog = useRef(null);
  useEffect(() => dialog.current.showModal(), []);
  return (
    <dialog ref={dialog} className="dialog" aria-labelledby="dialog-title" onClose={onClose}>
      <h2 id="dialog-title">{title}</h2>
      <p>{text}</p>
      <div className="actions">
        <button type="button" className="button" autoFocus onClick={() => dialog.current.close()}>{t.cancel}</button>
        <button type="button" className="button danger" onClick={onConfirm}>{confirm}</button>
      </div>
    </dialog>
  );
}
