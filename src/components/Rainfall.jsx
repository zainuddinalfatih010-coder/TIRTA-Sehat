/** Garis hujan. Letaknya tetap supaya tidak berkedip saat hujan digeser, jumlahnya mengikuti milimeter. */
export function Rainfall({ width, height, rain }) {
  const count = Math.round((rain * width * height) / 420_000);
  let path = "";
  for (let index = 0; index < count; index++) {
    const x = ((index * 0.61803 + 0.13) % 1) * width;
    const y = ((index * 0.38197 * 1.7) % 1) * height;
    path += `M${x.toFixed(0)} ${y.toFixed(0)}v${16 + (index % 4) * 7}`;
  }
  return (
    <svg className="rainfall" width={width} height={height} aria-hidden="true">
      <path d={path} stroke="#fbfcff" strokeWidth="1.6" opacity="0.6" />
    </svg>
  );
}
