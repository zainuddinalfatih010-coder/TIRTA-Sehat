import { pictureUrl } from "../gambar/assets.js";

/** Lingkaran titik untuk menit sebelum. Yang menyala adalah menit sesudahnya. */
export function FieldTest({ total, lit, picture }) {
  const dots = Array.from({ length: total }, (_, index) => {
    const angle = ((index - (Math.max(1, lit) - 1) / 2) / total) * 2 * Math.PI;
    return { index, x: Math.sin(angle) * 272, y: -Math.cos(angle) * 272 };
  });
  return (
    <div className="field-test" aria-hidden="true">
      <svg viewBox="-300 -300 600 600">
        {dots.map(({ index, x, y }) => <circle key={index} cx={x} cy={y} r={index < lit ? 6.5 : 4} className={index < lit ? "is-lit" : ""} />)}
      </svg>
      <img src={pictureUrl(picture)} alt="" />
    </div>
  );
}
