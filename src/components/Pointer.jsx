/** Garis tipis dari label ke satu titik di gambar. Semua angka dalam persen bingkai gambar. */
export function Pointer({ from, to }) {
  if (!to) return null;
  return (
    <>
      <svg className="pointer" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} vectorEffect="non-scaling-stroke" />
      </svg>
      <i className="pointer-dot" style={{ left: `${to.x}%`, top: `${to.y}%` }} aria-hidden="true" />
    </>
  );
}
