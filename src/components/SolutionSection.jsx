import { useMemo } from "react";
import { SOLUTION_IDS } from "../data/solutions.js";
import { solutionList } from "../logic/names.js";
import { priceOf, solutionLimits, suggestPackages } from "../logic/packages.js";
import { useText } from "../text/useText.js";
import { NumberField } from "./NumberField.jsx";

const sameCounts = (a, b) => SOLUTION_IDS.every((id) => a[id] === b[id]);

/** Bagian 2: tiga paket siap pakai, lalu pengaturan sendiri. */
export function SolutionSection({ place, onChange }) {
  const { t, number, money } = useText();
  const { areas, counts, prices, rain } = place;
  const packs = useMemo(() => suggestPackages(areas, rain, prices), [areas, rain, prices]);
  const limits = solutionLimits(areas);
  const best = packs.at(-1);
  const percent = (share) => number(Math.floor(share * 100 + 0.001));
  const setCount = (id, value) => onChange({ counts: { ...counts, [id]: value } });

  return (
    <section className="step" aria-labelledby="step-solutions">
      <h2 id="step-solutions"><b>2</b> {t.packs.title}</h2>
      {areas.length === 0 && <p>{t.packs.needArea}</p>}
      {areas.length > 0 && rain === 0 && <p>{t.packs.needRain}</p>}
      {best && (
        <>
          <p>{t.packs.intro(rain)}</p>
          {!best.reached && <p>{t.packs.notReached(percent(best.share))}</p>}
          <ul className="packs">
            {packs.map((pack) => {
              const used = sameCounts(pack.counts, counts);
              const name = t.packs.names[pack.id];
              return (
                <li key={pack.id} className={used ? "used" : undefined}>
                  <h3>{name}</h3>
                  <strong>{money(pack.cost)}</strong>
                  <p>{solutionList(pack.counts, t, number)}</p>
                  <div className="held">
                    <span className="held-bar"><i style={{ width: `${pack.share * 100}%` }} /></span>
                    {t.packs.held(percent(pack.share))}
                  </div>
                  <button type="button" className={used ? "button used" : "button"} aria-pressed={used} aria-label={t.packs.useLabel(name)} onClick={() => onChange({ counts: pack.counts })}>
                    {used ? t.packs.used : t.packs.use}
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {areas.length > 0 && (
        <>
          <h3>{t.packs.custom}</h3>
          <ul className="custom">
            {SOLUTION_IDS.map((id) => (
              <li key={id}>
                <div>
                  <strong>{t.solutions[id].name}</strong>
                  <p>{limits[id] === 0 ? t.solutions[id].blocked : t.solutions[id].size}</p>
                </div>
                <div className="stepper">
                  <button type="button" aria-label={t.packs.less(t.solutions[id].name)} disabled={counts[id] === 0} onClick={() => setCount(id, counts[id] - 1)}>−</button>
                  <NumberField label={t.solutions[id].name} value={counts[id]} max={limits[id]} disabled={limits[id] === 0} onChange={(value) => setCount(id, value)} />
                  <button type="button" aria-label={t.packs.more(t.solutions[id].name)} disabled={counts[id] >= limits[id]} onClick={() => setCount(id, counts[id] + 1)}>+</button>
                </div>
                {counts[id] > 0 && counts[id] === limits[id] && <small>{t.packs.max(number(limits[id]))}</small>}
              </li>
            ))}
          </ul>
          <details>
            <summary>{t.packs.prices}</summary>
            <p>{t.packs.pricesNote}</p>
            <div className="fields">
              {SOLUTION_IDS.map((id) => (
                <label key={id} className="field">
                  <span>{t.solutions[id].name} (Rp)</span>
                  <NumberField value={priceOf(id, prices)} max={1_000_000_000} onChange={(value) => onChange({ prices: { ...prices, [id]: value } })} />
                </label>
              ))}
            </div>
          </details>
        </>
      )}
    </section>
  );
}
