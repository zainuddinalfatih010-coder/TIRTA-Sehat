import { GUIDE_STEPS } from "../data/guide.js";
import { useText } from "../text/useText.js";

/** Hasil Siaga Hujan: yang harus dikerjakan, laporan PDF, dan mulai lagi. issues: nomor langkah yang bermasalah. */
export function RainResult({ issues, onPdf, onRestart }) {
  const { t } = useText();
  const g = t.panduan;
  return (
    <div className={`step-result ${issues.length > 0 ? "has-issues" : ""}`} role="status">
      <p className="card-title">{issues.length > 0 ? g.kerjakan : g.semuaAman}</p>
      {issues.length > 0 ? <ul>{issues.map((index) => <li key={index}>{g[`t_${GUIDE_STEPS[index].text}`]}</li>)}</ul> : <p>{g.cekLagi}</p>}
      <p className="step-saved">{g.tersimpan}</p>
      <div className="step-links">
        <button type="button" className="soft-button" onClick={onPdf}>{t.laporan.pdf}</button>
        <button type="button" className="link-button" onClick={onRestart}>{g.ulang}</button>
      </div>
    </div>
  );
}
