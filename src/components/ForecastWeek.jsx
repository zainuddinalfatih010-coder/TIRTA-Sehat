import { useState } from "react";
import { formatDay } from "../logic/dates.js";
import { hasSolutions } from "../logic/names.js";
import { useText } from "../text/useText.js";
import { MegaMendung } from "./MegaMendung.jsx";
import { layersFor } from "./waterTone.js";

const wettest = (days) => days.reduce((best, day) => (day.rain > best.rain ? day : best));

/** Tujuh hari ke depan. Pilih satu hari untuk melihat airnya tanpa dan dengan solusi. */
export function ForecastWeek({ days, today, place }) {
  const { t, number, litres, locale } = useText();
  const [chosen, setChosen] = useState("");
  const day = days.find((item) => item.date === chosen) ?? wettest(days);
  const dayName = (date, weekday) => (date === today ? t.check.dayNow : formatDay(date, locale, { weekday }));
  const rain = number(day.rain, day.rain < 10 ? 1 : 0);

  let line = t.check.dayRain(dayName(day.date, "long"), rain);
  if (day.rain < 1) line = t.check.dayDry(dayName(day.date, "long"));
  else if (place.areas.length > 0) line = t.check.dayWater(dayName(day.date, "long"), rain, litres(day.total));

  const showSolved = day.rain >= 1 && place.areas.length > 0 && hasSolutions(place.counts);

  return (
    <div className="week">
      <div className="week-sky">
        {days.map((item, order) => (
          <div key={item.date} style={{ "--size": Math.min(1, 0.5 + item.rain / 120) }}>
            {item.rain >= 1 && <MegaMendung shape={order % 3} layers={layersFor(item.rain)} />}
          </div>
        ))}
      </div>
      <fieldset className="week-days">
        <legend className="visually-hidden">{t.check.week}</legend>
        {days.map((item) => (
          <label key={item.date}>
            <input type="radio" name="forecast-day" checked={item.date === day.date} onChange={() => setChosen(item.date)} />
            <span>
              <strong>{number(item.rain)}<small> mm</small></strong>
              {item.date === today ? t.check.dayNow : formatDay(item.date, locale, { weekday: "short" })}
              <em>{formatDay(item.date, locale, { day: "numeric", month: "short" })}</em>
            </span>
          </label>
        ))}
      </fieldset>
      <p className="week-line" aria-live="polite">
        {line}{" "}
        {showSolved && (day.total - day.left < 1 ? t.check.dayFull : t.check.daySolved(litres(day.left)))}
      </p>
    </div>
  );
}
