import { FIELD_TEST } from "../data/fieldTest.js";
import { pictureUrl } from "../gambar/assets.js";

const { before, after } = FIELD_TEST;

/** Satu titik untuk tiap menit sebelum ada biopori. Yang menyala adalah menit sesudahnya. */
export function FieldTest() {
  const dots = Array.from({ length: before }, (_, index) => {
    const angle = ((index - (after - 1) / 2) / before) * 2 * Math.PI;
    return { index, x: Math.sin(angle) * 272, y: -Math.cos(angle) * 272 };
  });
  return (
    <div className="field-test" aria-hidden="true">
      <svg viewBox="-300 -300 600 600">
        {dots.map(({ index, x, y }) => <circle key={index} cx={x} cy={y} r={index < after ? 6.5 : 4} className={index < after ? "is-lit" : ""} />)}
      </svg>
      <img src={pictureUrl("biopori")} alt="" />
    </div>
  );
}
