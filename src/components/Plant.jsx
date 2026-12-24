/** Tanaman kecil. at adalah letak pangkal batangnya. */
export function Plant({ at: [x, y], height }) {
  const s = height / 30;
  return (
    <path
      transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(3)})`}
      d="M0 0v-24M0 -9q-13 -3 -15 -16q13 2 15 16M0 -15q13 -3 15 -16q-13 2 -15 16M0 -24q-6 -9 0 -18q6 9 0 18"
      fill="#dff3e4"
      stroke="#dff3e4"
      strokeWidth="2.4"
    />
  );
}
