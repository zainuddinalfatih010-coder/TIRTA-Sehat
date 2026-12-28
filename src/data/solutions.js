// text: kunci tulisan di teks.json. picture: gambar besar, thumb: gambar kecil, di public/gambar.
export const SOLUTIONS = {
  tank: { text: "tangki", picture: "tangki", thumb: "k_tangki" },
  well: { text: "sumur", picture: "sumur", thumb: "k_sumur" },
  garden: { text: "garden", picture: "rain-garden", thumb: "k_rain-garden" },
  biopore: { text: "biopori", picture: "biopori", thumb: "k_biopori" },
};

export const SOLUTION_IDS = Object.keys(SOLUTIONS);

// Batas wajar jumlah solusi di satu lahan, untuk peringatan di halaman Solusi.
export const MAX_TANKS = 50;
export const GROUND_PER_WELL = 20;
export const MAX_BIOPORES = 100;
