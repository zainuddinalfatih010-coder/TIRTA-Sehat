import { SOLUTIONS } from "../data/solutions.js";
import { pictureUrl } from "../gambar/assets.js";
import { hasSamplePrice } from "../logic/plan.js";
import { solutionTotals } from "../logic/balance.js";
import { solutionSize } from "../logic/solutionNames.js";
import { useText } from "../text/useText.js";
import { Icon } from "./Icon.jsx";

/** Daftar kerja: deretan gambar solusi yang terisi air kalau sudah terpasang, dan rincian satu yang sedang dibuka. */
export function JobList({ project, jobs, shown, onShow, onUndo, measureFirst }) {
  const tools = useText();
  const { t, fill, number, litres, money } = tools;
  const k = t.kerja;
  const name = (id) => t.solusi[SOLUTIONS[id].text];
  const job = jobs.find(({ id }) => id === shown);
  const done = jobs.filter(({ installed }) => installed).length;
  const { cost, land } = solutionTotals(project, shown);
  const price = hasSamplePrice(project, [shown]) ? fill(t.laporan.contohNilai, { n: money(cost) }) : money(cost);
  const key = SOLUTIONS[shown].text;

  return (
    <>
      <div className="job-progress">
        <p>{fill(k.maju, { n: done, total: jobs.length })}</p>
        <div className="job-pipe" aria-hidden="true"><i style={{ width: `${(done / jobs.length) * 100}%` }} /></div>
        <ul className="job-pictures" aria-label={k.judul}>
          {jobs.map(({ id, installed }) => (
            <li key={id}>
              <button type="button" className={installed ? "is-installed" : ""} aria-pressed={id === shown} aria-label={`${name(id)}, ${(installed ? k.terpasang : k.belum).toLowerCase()}`} onClick={() => onShow(id)}>
                <img src={pictureUrl(SOLUTIONS[id].thumb)} alt="" />
                {installed && <span className="job-check"><Icon name="check" size={16} /></span>}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="job" key={shown}>
        <h2 className="card-title">{shown === "well" ? t.solusi.sumurPendek : name(shown)}</h2>
        <p className="job-held">{fill(k.tahan, { n: litres(job.held) })}</p>
        <p className="job-size">{solutionSize(project, shown, tools)}<br />{fill(k.ringkas, { biaya: price, luas: number(land, 2) })}</p>
        {job.installed ? (
          <button type="button" className="link-button" onClick={() => onUndo(shown)}>{k.batal}</button>
        ) : (
          <>
            <h3 className="sr-only">{k.langkah}</h3>
            <ol className="job-steps">{["periksa", `${key}1`, `${key}2`].map((step) => <li key={step}>{k.cara[step]}</li>)}</ol>
          </>
        )}
        {measureFirst && <a className="link-button" href="#laporan-bukti">{k.ukurDulu}</a>}
      </div>
    </>
  );
}
