// Angka limpasan: bagian air hujan yang tidak meresap. 0,85 berarti 85 dari 100 liter.
// Rentangnya mengikuti tabel metode rasional (TxDOT Hydraulic Design Manual, Tabel 4-10).
// text: kunci tulisan di teks.json. picture: nama gambar di public/gambar.
// ground: bisa dipasangi sumur dan biopori. open: tanah terbuka, bisa dijadikan rain garden.
// Urutannya sama dengan urutan bahan di mesin gambar, jadi jangan diubah.
export const SURFACES = {
  roof: { runoff: 0.85, text: "atap", picture: "Atap", ground: false, open: false },
  paved: { runoff: 0.9, text: "beton", picture: "Beton", ground: true, open: false },
  garden: { runoff: 0.15, text: "vegetasi", picture: "Vegetasi", ground: true, open: true },
  soil: { runoff: 0.2, text: "tanah", picture: "Tanah", ground: true, open: true },
  porous: { runoff: 0.3, text: "berpori", picture: "Berpori", ground: true, open: false },
  // Paving biasa memakai baris "Brick" di tabel yang sama, rentangnya 0,70 sampai 0,85.
  paving: { runoff: 0.8, text: "paving", picture: "Paving", ground: true, open: false },
};

export const SURFACE_IDS = Object.keys(SURFACES);

export const MAX_AREAS = 20;
export const MAX_TOTAL_SIZE = 100_000;
