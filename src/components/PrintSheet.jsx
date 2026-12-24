import { SOLUTION_IDS } from "../data/solutions.js";
import { formatDay, toDay } from "../logic/dates.js";
import { areaName, hasSolutions } from "../logic/names.js";
import { packageCost, priceOf } from "../logic/packages.js";
import { areaWater } from "../logic/water.js";
import { useText } from "../text/useText.js";

/** Lembar rencana. Di layar tersembunyi, dan hanya bagian ini yang muncul saat dicetak. */
export function PrintSheet({ place, balance }) {
  const { t, number, litres, money, locale } = useText();
  const { areas, counts, prices, rain } = place;
  const used = SOLUTION_IDS.filter((id) => counts[id] > 0);
  return (
    <article className="print-sheet" aria-hidden="true">
      <h1>{t.plan.sheetTitle(place.name || t.untitled)}</h1>
      <p>{t.plan.sheetDate(formatDay(toDay(new Date()), locale, { dateStyle: "long" }))}. {t.plan.sheetRain(rain)}.</p>
      <table>
        <thead><tr><th>{t.plan.sheetArea}</th><th>{t.plan.sheetSize}</th><th>{t.plan.sheetWater}</th></tr></thead>
        <tbody>
          {areas.map((area) => (
            <tr key={area.id}><td>{areaName(areas, area, t)}</td><td>{number(area.size, 1)} m²</td><td>{litres(areaWater(area, rain))}</td></tr>
          ))}
          <tr><th>{t.plan.sheetTotal}</th><td>{number(areas.reduce((sum, area) => sum + area.size, 0), 1)} m²</td><td>{litres(balance.total)}</td></tr>
        </tbody>
      </table>
      {hasSolutions(counts) && (
        <>
          <table>
            <thead><tr><th>{t.plan.sheetSolution}</th><th>{t.plan.held}</th><th>{t.plan.sheetCost}</th></tr></thead>
            <tbody>
              {used.map((id) => (
                <tr key={id}><td>{t.solutions[id].count(number(counts[id]))}</td><td>{litres(balance.heldBy[id])}</td><td>{money(counts[id] * priceOf(id, prices))}</td></tr>
              ))}
              <tr><th>{t.plan.sheetTotal}</th><td>{litres(balance.held)}</td><td>{money(packageCost(counts, prices))}</td></tr>
            </tbody>
          </table>
          <h2>{t.plan.safety}</h2>
          <ul>{used.map((id) => <li key={id}>{t.plan.rules[id]}</li>)}<li>{t.plan.flow}</li></ul>
        </>
      )}
      <p className="print-left">{t.plan.left}: <strong>{litres(balance.left)}</strong></p>
      <p>{t.plan.sheetNote}</p>
    </article>
  );
}
