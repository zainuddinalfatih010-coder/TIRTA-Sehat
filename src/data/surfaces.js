// Angka limpasan: bagian air hujan yang tidak meresap. 0,85 berarti 85 dari 100 liter.
// Rentangnya mengikuti tabel metode rasional (TxDOT Hydraulic Design Manual, Tabel 4-10).
export const SURFACES = {
  roof: { runoff: 0.85, ground: false, open: false },
  paved: { runoff: 0.9, ground: true, open: false },
  porous: { runoff: 0.3, ground: true, open: false },
  soil: { runoff: 0.2, ground: true, open: true },
  garden: { runoff: 0.15, ground: true, open: true },
};

// ground: bisa dipasangi sumur dan biopori. open: tanah terbuka, bisa dijadikan taman hujan.
export const SURFACE_IDS = Object.keys(SURFACES);

export const MAX_AREAS = 8;
export const MAX_TOTAL_SIZE = 1000;
export const MAX_RAIN = 150;
