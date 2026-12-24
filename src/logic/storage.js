import { checkPlace } from "./places.js";

const KEY = "tirta-sehat";
const EMPTY = { language: null, activeId: null, places: [] };

/** Membaca simpanan. Tempat yang datanya rusak dilewati, yang lain tetap terbaca. */
export function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (!saved) return EMPTY;
    const places = (Array.isArray(saved.places) ? saved.places : []).map(checkPlace).filter(Boolean);
    return {
      language: saved.language === "en" || saved.language === "id" ? saved.language : null,
      activeId: places.some((place) => place.id === saved.activeId) ? saved.activeId : (places[0]?.id ?? null),
      places,
    };
  } catch {
    return EMPTY;
  }
}

/** Hasilnya false kalau browser menolak menyimpan. */
export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
