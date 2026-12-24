import { roomOf, waterBalance } from "./water.js";

const DRY_DAY = 1;
const THREE_HOURS = 3 * 3_600_000;
const ONE_DAY = 24 * 3_600_000;

/** Mengubah jawaban Open-Meteo menjadi [{ date, rain }]. Jawaban yang bentuknya salah ditolak. */
export function parseForecast(body) {
  const { time, precipitation_sum: rain } = body?.daily ?? {};
  if (!Array.isArray(time) || !Array.isArray(rain) || time.length === 0) throw new Error("Bentuk data prakiraan tidak dikenal");
  return time.map((date, index) => ({ date, rain: Math.max(0, Number(rain[index]) || 0) }));
}

/** Tujuh hari ke belakang ikut diambil, karena hujan kemarin menentukan jadwal cek hari ini. */
export function forecastUrl(city) {
  const query = new URLSearchParams({
    latitude: city.latitude,
    longitude: city.longitude,
    daily: "precipitation_sum",
    timezone: "auto",
    past_days: 7,
    forecast_days: 7,
  });
  return `https://api.open-meteo.com/v1/forecast?${query}`;
}

function readSaved(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

/** Memakai simpanan yang umurnya di bawah 3 jam. Saat offline, simpanan sampai sehari masih dipakai. */
export async function loadForecast(city, signal) {
  const key = `tirta-hujan-${city.id}`;
  const saved = readSaved(key);
  const age = saved ? Date.now() - saved.at : Infinity;
  if (age < THREE_HOURS) return saved.days;
  try {
    const response = await fetch(forecastUrl(city), { signal });
    if (!response.ok) throw new Error(`Open-Meteo menjawab ${response.status}`);
    const days = parseForecast(await response.json());
    try {
      localStorage.setItem(key, JSON.stringify({ at: Date.now(), days }));
    } catch {
      // Penyimpanan penuh atau diblokir: prakiraan tetap tampil, hanya tidak disimpan.
    }
    return days;
  } catch (error) {
    if (age < ONE_DAY && !signal?.aborted) return saved.days;
    throw error;
  }
}

/**
 * Air tiap hari, tanpa dan dengan solusi. Solusi yang sudah terisi baru dianggap
 * kosong lagi setelah satu hari hampir tanpa hujan.
 */
export function forecastWater(days, areas, counts) {
  let room = roomOf(counts);
  return days.map((day) => {
    if (day.rain < DRY_DAY) room = roomOf(counts);
    const { total, left, heldBy } = waterBalance(areas, room, day.rain);
    room = Object.fromEntries(Object.entries(room).map(([id, litres]) => [id, litres - heldBy[id]]));
    return { ...day, total, left };
  });
}
