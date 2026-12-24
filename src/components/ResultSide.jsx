import { hasSolutions } from "../logic/names.js";
import { useText } from "../text/useText.js";
import { MegaMendung } from "./MegaMendung.jsx";
import { RainSlider } from "./RainSlider.jsx";
import { layersFor } from "./waterTone.js";

/** Hasil di halaman Hitung: sisa air, bagian yang tertahan solusi, dan penggeser hujan. */
export function ResultSide({ place, balance, onRain }) {
  const { t, litres } = useText();
  const { areas, counts, rain } = place;

  if (areas.length === 0) {
    return (
      <section className="result-side">
        <h1>{t.calculator.startTitle}</h1>
        <p>{t.calculator.startText}</p>
        <MegaMendung shape={1} layers={layersFor(rain)} />
      </section>
    );
  }

  let line = t.calculator.ofTotal(litres(balance.total));
  if (rain === 0) line = t.calculator.noRain;
  else if (balance.left < 1) line = t.calculator.allHeld;

  return (
    <section className="result-side">
      <h1 className="visually-hidden">{t.calculator.title}</h1>
      <p className="left-number"><strong>{litres(balance.left)}</strong> {t.calculator.left}</p>
      <p>{line}</p>
      {hasSolutions(counts) && rain > 0 && (
        <div className="held-share">
          <span className="held-share-bar"><i style={{ width: `${(balance.held / balance.total) * 100}%` }} /></span>
          <p>{t.calculator.heldBySolutions(litres(balance.held))}</p>
        </div>
      )}
      <RainSlider rain={rain} onChange={onRain} />
      {rain > 0 && <MegaMendung shape={1} layers={layersFor(rain)} />}
    </section>
  );
}
