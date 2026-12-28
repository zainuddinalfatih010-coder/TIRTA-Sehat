import { useText } from "../text/useText.js";

/** Pesan kecil dengan tombol Urungkan. Wadahnya selalu ada supaya isinya dibacakan. */
export function Toast({ toast, onClose }) {
  const { t } = useText();
  return (
    <div className="toast-area" role="status">
      {toast && (
        <div className="toast" key={toast.key}>
          <span>{toast.text}</span>
          {toast.action && <button type="button" onClick={() => { toast.action(); onClose(); }}>{t.umum.urungkan}</button>}
        </div>
      )}
    </div>
  );
}
