import { checkPlace, newId } from "./places.js";

/** Isi rencana dijadikan teks di belakang tanda #. Bagian itu tidak dikirim browser ke server. */
export function encodePlace(place) {
  const { name, rain, areas, counts, prices } = place;
  const plain = JSON.stringify({ name, rain, areas: areas.map(({ surface, size, name }) => ({ surface, size, name })), counts, prices });
  const bytes = new TextEncoder().encode(plain);
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

/** Kebalikannya. Tautan yang rusak menghasilkan null. */
export function decodePlace(code) {
  try {
    const bytes = Uint8Array.from(atob(code.replaceAll("-", "+").replaceAll("_", "/")), (char) => char.charCodeAt(0));
    const place = checkPlace(JSON.parse(new TextDecoder().decode(bytes)));
    return place && { ...place, id: newId(), checks: [], city: "" };
  } catch {
    return null;
  }
}
