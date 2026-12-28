// Rumus di bab 5.3 proposal. Semua volume dalam m³, ukuran dalam meter, dan waktu dalam jam.
// Hujan (mm) dan laju resapan (mm/jam) dibagi 1.000 supaya menjadi meter.

/** Vlim = P × Σ(C × A) */
export function runoffVolume(rain, areas) {
  return (rain / 1000) * areas.reduce((sum, area) => sum + area.c * area.size, 0);
}

/** Air yang meresap = f × luas bidang resapan × t */
export function soakVolume(soil, surface) {
  return (soil.rate / 1000) * surface * soil.hours;
}

/**
 * Kemampuan satu unit solusi. room adalah ruang tampungnya, soak adalah air yang meresap selama hujan.
 * Dasar sumur dan biopori tidak dihitung, jadi hanya dindingnya yang meresapkan air.
 */
export const UNIT_CAPACITY = {
  tank: (unit) => ({ room: unit.volume, soak: 0 }),
  // Ruang π r² H, dinding 2 π r H
  well: (unit, soil) => ({
    room: Math.PI * unit.radius ** 2 * unit.depth,
    soak: soakVolume(soil, 2 * Math.PI * unit.radius * unit.depth),
  }),
  // Ruang A × d × n, bidang resapan A, dengan A = 1 m²
  garden: (unit, soil) => ({ room: unit.depth * unit.porosity, soak: soakVolume(soil, 1) }),
  // Ruang π r² L, dinding π D L
  biopore: (unit, soil) => ({
    room: Math.PI * (unit.diameter / 2) ** 2 * unit.depth,
    soak: soakVolume(soil, Math.PI * unit.diameter * unit.depth),
  }),
};

/**
 * Permukaan berpori: ruang A × tebal lapisan × n, resapan f × A × t.
 * Tidak ikut di neraca air, karena C paving berpori yang kecil sudah memperhitungkan air yang meresap.
 * Kalau dua-duanya dipakai, air yang sama dihitung dua kali.
 */
export function porousCapacity({ size, depth, porosity }, soil) {
  return { room: size * depth * porosity, soak: soakVolume(soil, size) };
}
