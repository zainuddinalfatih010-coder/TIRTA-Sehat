import { SOLUTIONS } from "../data/solutions.js";
import { pictureUrl } from "../gambar/assets.js";
import { packageName } from "../logic/solutionNames.js";
import { useText } from "../text/useText.js";
import { FactList } from "./FactList.jsx";
import { MainButton } from "./MainButton.jsx";

/** Kartu rekomendasi dan tiga unduhannya. */
export function ReportSummary({ ids, rows, onPdf, onHtml, onCalendar }) {
  const { t } = useText();
  return (
    <>
      <div>
        <p className="paper-label">{t.laporan.rekomendasi}</p>
        <h2 className="card-title">{packageName(ids, t, true)}</h2>
      </div>
      <div className="plan-pictures" aria-hidden="true">{ids.map((id) => <span key={id}><img src={pictureUrl(SOLUTIONS[id].thumb)} alt="" /></span>)}</div>
      <FactList rows={rows} />
      <div className="report-actions">
        <MainButton onClick={onPdf}>{t.laporan.pdf}</MainButton>
        <button type="button" className="soft-button" onClick={onHtml}>{t.laporan.html}</button>
        <button type="button" className="soft-button" onClick={onCalendar}><span className="only-wide">{t.laporan.ics}</span><span className="only-narrow">{t.laporan.icsPendek}</span></button>
      </div>
    </>
  );
}
