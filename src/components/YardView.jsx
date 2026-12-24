import { SOLUTION_IDS } from "../data/solutions.js";
import { blockBox, fitScale } from "../logic/layout.js";
import { areaName, hasSolutions } from "../logic/names.js";
import { roomOf } from "../logic/water.js";
import { useText } from "../text/useText.js";
import { AreaBlock } from "./AreaBlock.jsx";
import { Clouds } from "./Clouds.jsx";
import { Rainfall } from "./Rainfall.jsx";
import { RainSlider } from "./RainSlider.jsx";
import { SolutionPicture } from "./SolutionPicture.jsx";
import { useSize } from "./useSize.js";

/** Bagian bergambar di halaman Hitung: awan, sisa air, balok tiap area, solusi, dan penggeser hujan. */
export function YardView({ place, balance, onRain }) {
  const { t, number, litres } = useText();
  const [frame, size] = useSize();
  const [stage, room] = useSize();
  const { areas, counts, rain } = place;
  const small = size.width < 560;
  const tight = small || size.height < 640;
  const empty = areas.length === 0;
  const labelWidth = small ? 76 : 96;
  const capacity = roomOf(counts);
  const scale = empty || !room.width ? 0 : fitScale(areas, { ...room, labelWidth, labelHeight: 54 });

  return (
    <section className="picture-side" ref={frame}>
      <Clouds width={size.width} rain={rain} scale={tight ? 0.56 : 0.78} step={tight ? 4 : 6} />
      <div className="yard-result">
        {empty ? (
          <>
            <h1>{t.calculator.startTitle}</h1>
            <p>{t.calculator.startText}</p>
          </>
        ) : (
          <>
            <h1 className="visually-hidden">{t.calculator.title}</h1>
            <p className="yard-number"><strong>{litres(balance.left)}</strong> {t.calculator.left}</p>
            <p>{rain === 0 ? t.calculator.noRain : balance.left < 1 ? t.calculator.allHeld : t.calculator.ofTotal(litres(balance.total))}</p>
          </>
        )}
      </div>

      <div className="yard-stage" ref={stage}>
        <Rainfall width={room.width} height={room.height} rain={rain} />
        {scale > 0 && (
          <ul className="yard-blocks" aria-label={t.calculator.blocksLabel}>
            {areas.map((area) => (
              <li key={area.id} style={{ width: Math.max(labelWidth, blockBox(area.size, area.surface, scale).width) }}>
                <AreaBlock size={area.size} surface={area.surface} left={balance.leftByArea[area.id]} rain={rain} scale={scale} />
                <span>{areaName(areas, area, t, "short")}</span>
                <strong>{number(balance.leftByArea[area.id])} L</strong>
              </li>
            ))}
          </ul>
        )}
      </div>

      {hasSolutions(counts) && (
        <ul className="yard-solutions">
          {SOLUTION_IDS.filter((id) => counts[id] > 0).map((id) => (
            <li key={id}>
              <SolutionPicture id={id} level={balance.heldBy[id] / capacity[id]} />
              <span>{t.solutions[id].count(number(counts[id]))}</span>
              <strong>{number(balance.heldBy[id])} L</strong>
            </li>
          ))}
        </ul>
      )}
      <RainSlider rain={rain} onChange={onRain} />
      {!empty && <p className="yard-note">{t.calculator.blocksNote}</p>}
    </section>
  );
}
