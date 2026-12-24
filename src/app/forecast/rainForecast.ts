import { z } from "zod";

export type City = { id: string; name: string; latitude: number; longitude: number };

/** City centres, so the visitor's own location is never asked for or sent. */
export const CITIES: readonly City[] = [
  { id: "ambon", name: "Ambon", latitude: -3.7, longitude: 128.18 },
  { id: "balikpapan", name: "Balikpapan", latitude: -1.27, longitude: 116.83 },
  { id: "banda-aceh", name: "Banda Aceh", latitude: 5.55, longitude: 95.32 },
  { id: "bandar-lampung", name: "Bandar Lampung", latitude: -5.43, longitude: 105.26 },
  { id: "bandung", name: "Bandung", latitude: -6.91, longitude: 107.61 },
  { id: "banjarmasin", name: "Banjarmasin", latitude: -3.32, longitude: 114.59 },
  { id: "bekasi", name: "Bekasi", latitude: -6.24, longitude: 106.99 },
  { id: "bogor", name: "Bogor", latitude: -6.6, longitude: 106.8 },
  { id: "denpasar", name: "Denpasar", latitude: -8.65, longitude: 115.22 },
  { id: "depok", name: "Depok", latitude: -6.4, longitude: 106.82 },
  { id: "jakarta", name: "Jakarta", latitude: -6.2, longitude: 106.85 },
  { id: "jayapura", name: "Jayapura", latitude: -2.53, longitude: 140.72 },
  { id: "kupang", name: "Kupang", latitude: -10.18, longitude: 123.6 },
  { id: "makassar", name: "Makassar", latitude: -5.15, longitude: 119.43 },
  { id: "malang", name: "Malang", latitude: -7.98, longitude: 112.63 },
  { id: "manado", name: "Manado", latitude: 1.47, longitude: 124.84 },
  { id: "mataram", name: "Mataram", latitude: -8.58, longitude: 116.12 },
  { id: "medan", name: "Medan", latitude: 3.59, longitude: 98.67 },
  { id: "padang", name: "Padang", latitude: -0.95, longitude: 100.35 },
  { id: "palembang", name: "Palembang", latitude: -2.98, longitude: 104.76 },
  { id: "pekanbaru", name: "Pekanbaru", latitude: 0.51, longitude: 101.45 },
  { id: "pontianak", name: "Pontianak", latitude: -0.03, longitude: 109.33 },
  { id: "semarang", name: "Semarang", latitude: -6.97, longitude: 110.42 },
  { id: "surabaya", name: "Surabaya", latitude: -7.25, longitude: 112.75 },
  { id: "tangerang", name: "Tangerang", latitude: -6.18, longitude: 106.63 },
  { id: "yogyakarta", name: "Yogyakarta", latitude: -7.8, longitude: 110.37 },
];

export type ForecastDay = { date: string; rainMm: number; chance: number | null };
export type Forecast = { fetchedAt: number; days: ForecastDay[] };

const responseSchema = z.object({
  daily: z.object({
    time: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).min(1),
    precipitation_sum: z.array(z.number().nonnegative().nullable()),
    precipitation_probability_max: z.array(z.number().nullable()),
  }),
});

export function parseForecast(body: unknown, fetchedAt: number): Forecast {
  const { daily } = responseSchema.parse(body);
  return {
    fetchedAt,
    days: daily.time.map((date, i) => ({
      date,
      rainMm: daily.precipitation_sum[i] ?? 0,
      chance: daily.precipitation_probability_max[i] ?? null,
    })),
  };
}

const HOURS_3 = 3 * 3600_000;
const HOURS_24 = 24 * 3600_000;
const cacheKey = (city: City) => `tirta-forecast-${city.id}`;

function readCache(city: City): Forecast | null {
  try {
    const saved = localStorage.getItem(cacheKey(city));
    return saved ? (JSON.parse(saved) as Forecast) : null;
  } catch {
    return null;
  }
}

/** Uses a copy under 3 hours old, otherwise asks Open-Meteo. Without a connection, a copy up to a day old still helps. */
export async function loadForecast(city: City, signal?: AbortSignal): Promise<Forecast> {
  const cached = readCache(city);
  const age = cached ? Date.now() - cached.fetchedAt : Infinity;
  if (cached && age < HOURS_3) return cached;
  try {
    const query = new URLSearchParams({
      latitude: String(city.latitude),
      longitude: String(city.longitude),
      daily: "precipitation_sum,precipitation_probability_max",
      timezone: "auto",
      forecast_days: "7",
    });
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${query}`, { signal });
    if (!response.ok) throw new Error(`Open-Meteo ${response.status}`);
    const forecast = parseForecast(await response.json(), Date.now());
    try {
      localStorage.setItem(cacheKey(city), JSON.stringify(forecast));
    } catch {
      /* A full or blocked storage only means asking again next time. */
    }
    return forecast;
  } catch (cause) {
    if (cached && age < HOURS_24 && !signal?.aborted) return cached;
    throw cause;
  }
}

/** Check once the first spell of moderate rain is over (20 mm a day, BMKG's "hujan sedang"). */
export function nextCheckDate(days: readonly ForecastDay[]): string | null {
  const start = days.findIndex((d) => d.rainMm >= 20);
  if (start < 0) return null;
  let last = start;
  while ((days[last + 1]?.rainMm ?? 0) >= 20) last++;
  const next = new Date(`${days[last]!.date}T12:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
}
