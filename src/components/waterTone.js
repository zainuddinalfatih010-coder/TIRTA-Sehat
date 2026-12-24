// Warna lapisan Mega Mendung: biru paling tua di tengah, makin pucat ke tepi.
const DEEP = [142, 176, 234];
const MIDDLE = [193, 214, 246];
const PALE = [232, 240, 252];

const mix = (from, to, t) => `rgb(${from.map((value, index) => Math.round(value + (to[index] - value) * t)).join(" ")})`;

/** t = 0 untuk lapisan paling dalam, t = 1 untuk lapisan paling luar. */
export function waterTone(t) {
  return t < 0.5 ? mix(DEEP, MIDDLE, t * 2) : mix(MIDDLE, PALE, (t - 0.5) * 2);
}

/** Setiap 10 mm hujan menambah satu lapis, dibulatkan ke atas. */
export const layersFor = (rain) => Math.ceil(rain / 10);
