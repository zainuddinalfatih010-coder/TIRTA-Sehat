import { CheckForm, problemsOf } from "../components/CheckForm.jsx";
import { ForecastWeek } from "../components/ForecastWeek.jsx";
import { PATHS } from "../components/Header.jsx";
import { useForecast } from "../components/useForecast.js";
import { CITIES } from "../data/cities.js";
import { formatDay, toDay } from "../logic/dates.js";
import { forecastWater } from "../logic/forecast.js";
import { calendarFile, nextCheck } from "../logic/schedule.js";
import { useText } from "../text/useText.js";
import "../styles/check.css";

function downloadCalendar(content) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([content], { type: "text/calendar" }));
  link.download = "cek-jentik.ics";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/** Jadwal cek, prakiraan hujan, pencatatan hasil, dan riwayat untuk satu tempat. */
export function MosquitoCheck({ place, places, onChange, onSelect }) {
  const { t, locale } = useText();
  const today = toDay(new Date());
  const { status, days, retry } = useForecast(place.city);
  const isSaved = places.some((other) => other.id === place.id);
  const checks = place.checks.toSorted((a, b) => b.date.localeCompare(a.date));
  const next = nextCheck({ lastCheck: checks[0]?.date, days, today });
  // Hari yang sudah lewat ikut dihitung supaya solusi yang masih penuh tidak dianggap kosong.
  const week = forecastWater(days, place.areas, place.counts).filter((day) => day.date >= today).slice(0, 7);

  let reason = t.check.reasonWeek;
  if (checks.length === 0) reason = t.check.reasonFirst;
  else if (next.afterRain) reason = t.check.reasonRain;

  const saveCheck = (answers) => {
    const others = place.checks.filter((check) => check.date !== today);
    onChange({ ...place, checks: [...others, { date: today, ...answers }] });
  };

  return (
    <>
      <section className="check-top">
        <div>
          {isSaved ? (
            <>
              <h1>{next.date === today ? t.check.today : t.check.on(formatDay(next.date, locale, { weekday: "long", day: "numeric", month: "long" }))}</h1>
              <p>{reason} {next.late && t.check.reasonLate}</p>
              <button type="button" className="button" onClick={() => downloadCalendar(calendarFile({ title: t.check.calendarTitle(place.name || t.untitled), note: t.check.calendarNote, date: next.date }))}>
                {t.check.calendar}
              </button>
            </>
          ) : (
            <>
              <h1>{t.check.noPlace}</h1>
              <p>{t.check.noPlaceText}</p>
              <a className="button solid" href={PATHS.calculator}>{t.check.noPlaceAction}</a>
            </>
          )}
        </div>
        <div className="check-pick">
          {places.length > 1 && isSaved && (
            <label className="field">
              <span>{t.check.place}</span>
              <select value={place.id} onChange={(event) => onSelect(event.target.value)}>
                {places.map((other) => <option key={other.id} value={other.id}>{other.name || t.untitled}</option>)}
              </select>
            </label>
          )}
          <label className="field">
            <span>{t.check.city}</span>
            <select value={place.city} onChange={(event) => onChange({ ...place, city: event.target.value })}>
              <option value="">{t.check.chooseCity}</option>
              {CITIES.map((city) => <option key={city.id} value={city.id}>{city.name}</option>)}
            </select>
          </label>
        </div>
      </section>

      <section className="check-week" aria-labelledby="week-title">
        <h2 id="week-title" className="visually-hidden">{t.check.week}</h2>
        {status === "ready" && week.length > 0 ? <ForecastWeek days={week} today={today} place={place} /> : (
          <div className="week-message" role="status">
            <p>{{ idle: t.check.askCity, loading: t.check.loading }[status] ?? t.check.failed}</p>
            {(status === "failed" || status === "ready") && <button type="button" className="button light" onClick={retry}>{t.check.retry}</button>}
          </div>
        )}
        <a className="week-source" href="https://open-meteo.com/">{t.check.weatherSource}</a>
      </section>

      {isSaved && (
        <div className="check-work">
          <CheckForm key={place.id} hasTank={place.counts.tank > 0} onSave={saveCheck} />
          <section>
            <h2>{t.check.history}</h2>
            {checks.length === 0 ? <p>{t.check.noHistory}</p> : (
              <ul className="history">
                {checks.map((check) => {
                  const problems = problemsOf(check);
                  return (
                    <li key={check.date} className={problems.length ? "problem" : undefined}>
                      <strong>{formatDay(check.date, locale, { dateStyle: "long" })}</strong>
                      <span>{problems.length ? t.joinList(problems.map((problem) => t.check.resultIssues[problem])) : t.check.resultSafe}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}
    </>
  );
}
