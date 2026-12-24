/** Golongan hujan harian menurut BMKG, dari milimeter ke kunci di text/id.js bagian rain.classes. */
export function rainClass(rain) {
  if (rain === 0) return "none";
  if (rain < 20) return "light";
  if (rain < 50) return "medium";
  if (rain < 100) return "heavy";
  return "veryHeavy";
}
