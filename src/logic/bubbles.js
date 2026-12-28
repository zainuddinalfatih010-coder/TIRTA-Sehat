const MAX_RADIUS = { chosen: 139, other: 105 };
const MIN_RADIUS = 44;

/** Angka bulat untuk garis bantu, paling banyak lima. */
export function niceTicks(min, max) {
  const raw = (max - min || max || 1) / 3;
  const size = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((times) => times * size).find((value) => value >= raw);
  const ticks = [];
  for (let value = Math.ceil(min / step) * step; value <= max; value += step) ticks.push(value);
  return ticks;
}

/** Skala lurus dari nilai data ke letak di gambar. Kalau semua nilainya sama, letaknya di tengah. */
export function scale(values, from, to) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  return (value) => (max === min ? (from + to) / 2 : from + ((value - min) / (max - min)) * (to - from));
}

/** Jari-jari tiap gelembung utama, dikecilkan kalau letaknya berdekatan supaya tidak bertumpuk. */
export function bubbleRadii(spots, chosenId) {
  return spots.map((spot) => {
    const most = spot.id === chosenId ? MAX_RADIUS.chosen : MAX_RADIUS.other;
    const nearest = Math.min(...spots.filter((other) => other !== spot).map((other) => Math.hypot(other.x - spot.x, other.y - spot.y)), Infinity);
    const part = spot.id === chosenId ? 0.56 : 0.42;
    return Math.max(MIN_RADIUS, Math.min(most, nearest * part));
  });
}
