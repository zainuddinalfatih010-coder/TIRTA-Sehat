import { useText } from "../text/useText.js";

/** Pilihan setelah empat minggu aman: berhenti, atau lanjut dengan putaran baru. */
export function FinishChoice({ onStop, onContinue }) {
  const { t } = useText();
  return (
    <div className="answer" role="group" aria-labelledby="finish-question">
      <p id="finish-question">{t.pantau.tanyaLanjut}</p>
      <button type="button" className="main-button outline" onClick={onStop}>{t.pantau.berhenti}</button>
      <button type="button" className="main-button" onClick={onContinue}>{t.pantau.lanjutPantau}</button>
    </div>
  );
}
