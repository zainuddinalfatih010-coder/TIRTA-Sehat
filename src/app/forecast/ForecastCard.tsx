import { useEffect, useMemo, useState } from "react";
import { ArrowClockwise, CloudRain, MapPin } from "@phosphor-icons/react";
import type { ProjectV2 } from "../../domain/projectV2";
import { rainOutcome } from "../../domain/rainWhatIf";
import { fmt } from "../shared/productionBridge";
import { numberLocale, t } from "../../i18n";
import { CITIES, loadForecast, nextCheckDate, type Forecast } from "./rainForecast";
import "./forecast.css";

const CITY_KEY = "tirta-forecast-city";

function savedCity(): string {
  try {
    return localStorage.getItem(CITY_KEY) ?? "";
  } catch {
    return "";
  }
}

const dayLabel = (date: string, style: "short" | "long") =>
  new Date(`${date}T12:00:00`).toLocaleDateString(numberLocale(), { weekday: style });

/** Turns the week's rain forecast into litres of runoff in the visitor's own yard. */
export function ForecastCard({ project }: { project: ProjectV2 | null }) {
  const [cityId, setCityId] = useState(savedCity);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; forecast: Forecast | null } | null>(null);
  const city = CITIES.find((c) => c.id === cityId) ?? null;
  const requestKey = `${cityId}/${attempt}`;

  useEffect(() => {
    if (!city) return;
    const abort = new AbortController();
    loadForecast(city, abort.signal).then(
      (forecast) => !abort.signal.aborted && setResult({ key: requestKey, forecast }),
      () => !abort.signal.aborted && setResult({ key: requestKey, forecast: null }),
    );
    return () => abort.abort();
  }, [city, requestKey]);

  const chooseCity = (id: string) => {
    setCityId(id);
    try {
      localStorage.setItem(CITY_KEY, id);
    } catch {
      /* The choice still applies until the page closes. */
    }
  };

  const current = result?.key === requestKey ? result : null;
  const forecast = current?.forecast ?? null;
  const days = useMemo(() => {
    if (!forecast) return [];
    const scenario = project?.scenarios[0]?.id;
    const solutions =
      project?.selectedPlan?.definition ??
      project?.components.filter((c) => c.enabled && c.family !== "permeable").map((c) => c.id) ??
      [];
    return forecast.days.map((day) => {
      const outcome = project && scenario ? rainOutcome(project, scenario, day.rainMm, solutions) : null;
      return { ...day, residualM3: outcome?.residualM3 ?? null };
    });
  }, [forecast, project]);

  const wettest = days.reduce<(typeof days)[number] | null>((top, d) => (!top || d.rainMm > top.rainMm ? d : top), null);
  const scale = Math.max(30, wettest?.rainMm ?? 0);
  const checkDate = nextCheckDate(days);

  return (
    <section className="forecast" aria-label={t("Prakiraan hujan 7 hari")}>
      <div className="forecast-head">
        <h2>{t("Prakiraan hujan 7 hari")}</h2>
        <label className="forecast-city">
          <MapPin size={15} weight="duotone" aria-hidden="true" />
          <select aria-label={t("Kota prakiraan")} value={cityId} onChange={(e) => chooseCity(e.target.value)}>
            <option value="" disabled>{t("Pilih kota")}</option>
            {CITIES.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
      </div>

      {!city ? (
        <div className="forecast-empty">
          <CloudRain size={30} weight="duotone" aria-hidden="true" />
          <p>{t("Pilih kota terdekat untuk melihat hujan minggu ini dan perkiraan air yang meluap di halamanmu.")}</p>
        </div>
      ) : !current ? (
        <div className="forecast-days is-loading" role="status" aria-label={t("Memuat prakiraan…")}>
          {Array.from({ length: 7 }, (_, i) => <span key={i} />)}
        </div>
      ) : !forecast ? (
        <div className="forecast-empty" role="alert">
          <p>{t("Prakiraan belum bisa dimuat. Periksa koneksi internet, lalu coba lagi.")}</p>
          <button type="button" className="tm-btn-pale" onClick={() => setAttempt((n) => n + 1)}>
            <ArrowClockwise size={15} weight="bold" aria-hidden="true" />
            <span>{t("Coba lagi")}</span>
          </button>
        </div>
      ) : (
        <>
          {wettest && (
            <p className="forecast-headline">
              {wettest.rainMm < 1
                ? t("Hampir tidak ada hujan minggu ini. Waktu yang tepat untuk membersihkan talang.")
                : wettest.residualM3 === null
                  ? t("Paling deras {0}: {1} mm.", dayLabel(wettest.date, "long"), fmt(wettest.rainMm))
                  : t("Paling deras {0}: {1} mm, sekitar {2} L meluap dari halamanmu.", dayLabel(wettest.date, "long"), fmt(wettest.rainMm), fmt(Math.round(wettest.residualM3 * 1000)))}
            </p>
          )}
          <ol className="forecast-days">
            {days.map((day) => (
              <li key={day.date} data-peak={day === wettest && day.rainMm >= 1 ? true : undefined}>
                <span className="forecast-bar">
                  <b>{fmt(Math.round(day.rainMm))}<small> mm</small></b>
                  <i aria-hidden="true" style={{ flexGrow: day.rainMm / scale }} />
                </span>
                <span className="forecast-day">{dayLabel(day.date, "short")}</span>
                {day.residualM3 !== null && <small className="forecast-out">{fmt(Math.round(day.residualM3 * 1000))} L</small>}
              </li>
            ))}
          </ol>
          <p className="forecast-advice">
            {checkDate
              ? t("Cek genangan dan jentik hari {0}, setelah rangkaian hujan di atas 20 mm selesai.", dayLabel(checkDate, "long"))
              : t("Tidak ada hujan di atas 20 mm. Jadwal cek mingguan biasa sudah cukup.")}
          </p>
          <small className="forecast-source">
            {days.some((d) => d.residualM3 !== null) && `${t("L = air yang meluap, dihitung seolah hujan sehari turun sekaligus.")} `}
            {t("Data cuaca:")}{" "}
            <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>
            {" (CC BY 4.0), "}
            {new Date(forecast.fetchedAt).toLocaleTimeString(numberLocale(), { hour: "2-digit", minute: "2-digit" })}
          </small>
        </>
      )}
    </section>
  );
}
