import { FIELD_TEST } from "../data/fieldTest.js";
import { useText } from "../text/useText.js";
import { FactList } from "./FactList.jsx";
import { References } from "./References.jsx";

/** Hasil ukur di lapangan dan asumsi hitungan ditulis terpisah, supaya tidak tertukar. */
export function ReportSources({ soil }) {
  const { t, fill, number } = useText();
  const l = t.laporan;
  return (
    <>
      <div>
        <h2>{l.diukur}</h2>
        <FactList rows={[[l.paving, `${number(FIELD_TEST.paving)} m²`], [l.pipa, l.pipaIsi]]} />
      </div>
      <div>
        <h2>{l.asumsi}</h2>
        <FactList rows={[[l.serapan, fill(l.serapanIsi, { n: number(soil.rate, 1) })], [l.lama, fill(l.jam, { n: number(soil.hours, 2) })], [l.harga, l.contoh]]} />
      </div>
      <p className="paper-note">{l.terpisah}</p>
      <References title={l.pustaka} />
    </>
  );
}
