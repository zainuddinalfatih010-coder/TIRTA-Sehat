/** Membaca simpanan versi sebelumnya di localStorage. Isinya diperiksa lagi oleh checkProject. */
export function readOldPlaces() {
  try {
    const saved = JSON.parse(localStorage.getItem("tirta-sehat"));
    return {
      places: Array.isArray(saved?.places) ? saved.places.filter((place) => typeof place === "object" && place !== null) : [],
      language: ["id", "en"].includes(saved?.language) ? saved.language : null,
    };
  } catch {
    return { places: [], language: null };
  }
}
