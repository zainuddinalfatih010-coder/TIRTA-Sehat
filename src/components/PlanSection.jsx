import { useState } from "react";
import { SOLUTION_IDS } from "../data/solutions.js";
import { hasSolutions, solutionList } from "../logic/names.js";
import { packageCost } from "../logic/packages.js";
import { encodePlace } from "../logic/shareLink.js";
import { useText } from "../text/useText.js";
import { PATHS } from "./Header.jsx";

/** Bagian 3: ringkasan, syarat aman, cetak, dan bagikan. */
export function PlanSection({ place, balance, shared }) {
  const { t, number, litres, money } = useText();
  const [copy, setCopy] = useState({ state: "idle", link: "" });

  const share = async () => {
    const link = `${location.origin}${location.pathname}${PATHS.calculator}?d=${encodePlace(place)}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopy({ state: "copied", link });
    } catch {
      setCopy({ state: "failed", link });
    }
  };

  return (
    <section className="step" aria-labelledby="step-plan">
      <h2 id="step-plan"><b>3</b> {t.plan.title}</h2>
      {!hasSolutions(place.counts) ? <p>{t.plan.empty}</p> : (
        <>
          <p className="plan-line">{solutionList(place.counts, t, number)}</p>
          <dl className="plan-numbers">
            <div><dt>{t.plan.cost}</dt><dd>{money(packageCost(place.counts, place.prices))}</dd></div>
            <div><dt>{t.plan.held}</dt><dd>{litres(balance.held)}</dd></div>
            <div><dt>{t.plan.left}</dt><dd>{litres(balance.left)}</dd></div>
          </dl>
          <h3>{t.plan.safety}</h3>
          <ul className="rules">
            {SOLUTION_IDS.filter((id) => place.counts[id] > 0).map((id) => <li key={id}>{t.plan.rules[id]}</li>)}
            <li>{t.plan.flow}</li>
          </ul>
        </>
      )}
      {place.areas.length > 0 && (
        <>
          <div className="actions">
            <button type="button" className="button solid" onClick={() => window.print()}>{t.plan.print}</button>
            <button type="button" className="button" onClick={share}>{t.plan.copy}</button>
          </div>
          <div role="status">
            {copy.state === "copied" && <p>{t.plan.copied}</p>}
            {copy.state === "failed" && <label className="field"><span>{t.plan.copyFailed}</span><input readOnly value={copy.link} onFocus={(event) => event.target.select()} /></label>}
          </div>
          {!shared && <a className="link" href={PATHS.check}>{t.plan.check}</a>}
        </>
      )}
    </section>
  );
}
