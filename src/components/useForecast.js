import { useEffect, useState } from "react";
import { CITIES } from "../data/cities.js";
import { loadForecast } from "../logic/forecast.js";

const NONE = { status: "idle", days: [] };

/** Prakiraan untuk satu kota. status: idle, loading, ready, atau failed. */
export function useForecast(cityId) {
  const [result, setResult] = useState({ key: "", ...NONE });
  const [attempt, setAttempt] = useState(0);
  const key = `${cityId}-${attempt}`;

  useEffect(() => {
    const city = CITIES.find((item) => item.id === cityId);
    if (!city) return undefined;
    const stop = new AbortController();
    loadForecast(city, stop.signal)
      .then((days) => setResult({ key, status: "ready", days }))
      .catch(() => { if (!stop.signal.aborted) setResult({ key, status: "failed", days: [] }); });
    return () => stop.abort();
  }, [cityId, key]);

  let current = NONE;
  if (cityId) current = result.key === key ? result : { status: "loading", days: [] };
  return { status: current.status, days: current.days, retry: () => setAttempt(attempt + 1) };
}
