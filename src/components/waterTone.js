// Warna lapisan Mega Mendung: nila tua di tengah, makin pucat ke tepi.
const DEEP = [16, 26, 76];
const MIDDLE = [43, 98, 201];
const PALE = [220, 235, 251];

const mix = (from, to, t) => `rgb(${from.map((value, index) => Math.round(value + (to[index] - value) * t)).join(" ")})`;

/** t = 0 untuk lapisan paling dalam, t = 1 untuk lapisan paling luar. */
export function waterTone(t) {
  return t < 0.5 ? mix(DEEP, MIDDLE, t * 2) : mix(MIDDLE, PALE, (t - 0.5) * 2);
}

/** Setiap 10 mm hujan menambah satu lapis, dibulatkan ke atas. */
export const layersFor = (rain) => Math.ceil(rain / 10);
