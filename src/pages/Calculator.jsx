import { useMemo } from "react";
import { AreaList } from "../components/AreaList.jsx";
import { PlanSection } from "../components/PlanSection.jsx";
import { PrintSheet } from "../components/PrintSheet.jsx";
import { ResultSide } from "../components/ResultSide.jsx";
import { SolutionSection } from "../components/SolutionSection.jsx";
import { fitCounts } from "../logic/packages.js";
import { roomOf, waterBalance } from "../logic/water.js";
import { useText } from "../text/useText.js";
import "../styles/calculator.css";

/**
 * Halaman Hitung. Semua angka dihitung ulang dari satu data tempat (place),
 * dan setiap perubahan dikirim ke atas lewat onChange.
 */
export function Calculator({ place, onChange, onSaveShared }) {
  const { t, litres } = useText();
  const { areas, counts, rain } = place;
  const balance = useMemo(() => waterBalance(areas, roomOf(counts), rain), [areas, counts, rain]);
  const change = (values) => onChange({ ...place, ...values });
  const changeAreas = (next) => change({ areas: next, counts: fitCounts(counts, next) });

  return (
    <>
      <div className="split calculator">
        <ResultSide place={place} balance={balance} onRain={(value) => change({ rain: value })} />
        <div className="panel">
          {areas.length > 0 && <p className="result-bar" aria-hidden="true">{t.calculator.barLine(litres(balance.left), rain)}</p>}
          {onSaveShared && (
            <div className="notice">
              <p>{t.calculator.sharedText}</p>
              <button type="button" className="button solid" onClick={onSaveShared}>{t.calculator.sharedSave}</button>
            </div>
          )}
          <label className="place-name">
            <span>{t.calculator.nameLabel}</span>
            <input value={place.name} maxLength={60} placeholder={t.untitled} autoComplete="off" onChange={(event) => change({ name: event.target.value })} />
          </label>
          <AreaList areas={areas} rain={rain} onChange={changeAreas} onRestore={(old) => change(old)} counts={counts} />
          <SolutionSection place={place} onChange={change} />
          <PlanSection place={place} balance={balance} shared={Boolean(onSaveShared)} />
        </div>
      </div>
      {areas.length > 0 && <PrintSheet place={place} balance={balance} />}
    </>
  );
}
