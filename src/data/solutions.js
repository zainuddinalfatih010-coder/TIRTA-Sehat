// Daya tampung memakai volume kosong, dalam liter untuk satu unit.
// Harga adalah perkiraan awal, belum hasil survei. Cek ke toko bangunan, lalu ubah di sini.
export const SOLUTIONS = {
  // Tangki 1.000 liter
  tank: { room: 1000, price: 1_500_000, autoMax: 20 },
  // Lubang diameter 1 m, dalam 2 m: 3,14 × 0,5² × 2 = 1,571 m³
  well: { room: 1571, price: 2_500_000, autoMax: 50 },
  // 1 m² taman yang cekung 15 cm
  garden: { room: 150, price: 500_000, autoMax: 50 },
  // Lubang diameter 10 cm, dalam 1 m
  biopore: { room: 8, price: 75_000, autoMax: 20 },
};

export const SOLUTION_IDS = Object.keys(SOLUTIONS);
export const NO_SOLUTIONS = { tank: 0, well: 0, garden: 0, biopore: 0 };

export const MAX_TANKS = 50;
export const GROUND_PER_WELL = 20;
export const MAX_BIOPORES = 100;
