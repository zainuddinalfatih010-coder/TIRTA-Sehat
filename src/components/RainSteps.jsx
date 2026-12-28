import { useState } from "react";
import { GUIDE_STEPS, GUIDE_WARNINGS } from "../data/guide.js";
import { pictureUrl } from "../gambar/assets.js";
import { formatDay } from "../logic/dates.js";
import { go } from "../state/useRoute.js";
import { useText } from "../text/useText.js";
import { DockAction } from "./DockAction.jsx";
import { Headline } from "./Headline.jsx";
import { MainButton } from "./MainButton.jsx";
import { StatusIcon } from "./Status.jsx";
import { StepArcs } from "./StepArcs.jsx";

/** Tab Siaga Hujan. done: nomor langkah yang sudah dicentang hari ini. Kalau semuanya selesai, harinya tersimpan sebagai catatan dan lanjut ke Pantau. */
export function RainSteps({ done, today, onDone }) {
  const { t, fill, locale } = useText();
  const [open, setOpen] = useState(null);
  const g = t.panduan;
  const current = GUIDE_STEPS.findIndex((_, index) => !done.includes(index));
  const finished = current === -1;
  const shown = GUIDE_STEPS[finished ? 0 : current];
  const toggle = (index) => onDone(done.includes(index) ? done.filter((other) => other !== index) : [...done, index]);
  const parts = (key) => g[key].split("|");

  return (
    <>
      {finished ? <Headline size="word" label={fill(g.judulBeres, { tanggal: formatDay(today, locale, { day: "numeric", month: "long" }) })} value={g.beres} />
        : <Headline size="word" label={g.judul} value={g.angka} />}
      <div className="stage">
        <div className="guide-hero">
          <StepArcs done={GUIDE_STEPS.map((_, index) => done.includes(index))} current={current} />
          <img key={shown.picture} src={pictureUrl(shown.picture)} alt="" style={{ "--w": shown.width }} />
        </div>
      </div>
      <ul className="guide-warnings">
        {GUIDE_WARNINGS.map((key) => (
          <li key={key}>
            <button type="button" aria-expanded={open === key} onClick={() => setOpen(open === key ? null : key)}>
              <StatusIcon status="risky" size={28} />
              <span><strong>{g[key]}</strong>{open === key ? g[`${key}arti`] : g[`${key}isi`]}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="paper guide-card">
        <ul className="guide-steps">
          {GUIDE_STEPS.map(({ text, thumb }, index) => (
            <li key={text} className={index === current ? "is-now" : ""}>
              <label>
                <img src={pictureUrl(thumb)} alt="" />
                <span className="step-text"><strong>{parts(text)[0]}</strong> {parts(text)[1]}</span>
                <input type="checkbox" checked={done.includes(index)} onChange={() => toggle(index)} />
              </label>
            </li>
          ))}
        </ul>
        <div className={`step-now ${finished ? "is-finished" : ""}`} role="status">
          {!finished && <p className="paper-label">{fill(g.langkah, { n: current + 1 })}</p>}
          <p className="card-title">{finished ? g.tersimpan : parts(shown.text).join(" ")}</p>
          {finished && <button type="button" className="link-button" onClick={() => onDone([])}>{g.ulang}</button>}
        </div>
        <DockAction><MainButton onClick={() => (finished ? go("pantau") : toggle(current))}>
          {finished ? g.kePantau : <><span className="only-wide">{fill(g.selesaiLangkah, { n: current + 1 })}</span><span className="only-narrow">{g.lanjut}</span></>}
        </MainButton></DockAction>
      </div>
    </>
  );
}
