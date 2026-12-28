// Nilai awal untuk proyek baru. Semuanya bisa diubah pengguna.
// Satuan: meter, m², m³, dan rupiah, sama dengan rumus di logic/formulas.js.

/** Ukuran satu unit tiap solusi. Taman hujan dihitung per 1 m². */
export const SOLUTION_DEFAULTS = {
  tank: { volume: 1, price: 1_500_000, land: 1.5 },
  well: { radius: 0.5, depth: 2, price: 2_500_000, land: 1 },
  // Media tanam sedalam 50 cm yang 30 persennya rongga: 150 liter per m².
  garden: { depth: 0.5, porosity: 0.3, price: 500_000, land: 1 },
  biopore: { diameter: 0.1, depth: 1, price: 75_000, land: 0.01 },
};

/**
 * rate: laju resapan tanah (mm/jam). Angka 20 adalah asumsi kami, ganti kalau tanahnya sudah diukur.
 * hours: lama hujan (jam). Angka 1 juga asumsi kami.
 */
export const SOIL_DEFAULTS = { rate: 20, hours: 1 };

/** Paket selalu dibandingkan pada dua hujan ini. */
export const COMPARE_RAINS = [50, 100];
export const MAX_CUSTOM_RAIN = 500;
