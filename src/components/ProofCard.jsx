import { formatDay } from "../logic/dates.js";
import { proofDetail } from "../logic/proof.js";
import { useText } from "../text/useText.js";

/** Dua hasil ukur pengguna, masing-masing dengan tombol untuk mencatat atau mengubahnya. */
export function ProofCard({ proof, onEdit }) {
  const tools = useText();
  const { t, fill, number, locale } = tools;
  const b = t.bukti;
  const day = (value) => formatDay(value, locale, { dateStyle: "medium" });
  return (
    <>
      <p className="proof-way">{b.cara}</p>
      <ul className="proof-list">
        {[["before", b.sebelum], ["after", b.sesudah]].map(([when, title]) => {
          const entry = proof[when];
          return (
            <li key={when}>
              <div>
                <h2>{title}</h2>
                <p>{entry ? <><strong>{fill(b.menit, { n: number(entry.minutes, 1) })}</strong> {proofDetail(entry, day, tools)}</> : b.belum}</p>
              </div>
              <button type="button" className="soft-button" aria-label={`${entry ? b.ubah : b.catat}: ${title}`} onClick={() => onEdit(when)}>{entry ? b.ubah : b.catat}</button>
            </li>
          );
        })}
      </ul>
      <p className="paper-note">{b.catatan}</p>
    </>
  );
}
