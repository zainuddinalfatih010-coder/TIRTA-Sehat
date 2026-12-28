import { useState } from "react";
import { GUIDE_STEPS, GUIDE_WARNINGS } from "../data/guide.js";
import { pictureUrl } from "../gambar/assets.js";
import { formatDay } from "../logic/dates.js";
import { answerStep } from "../logic/rainNotes.js";
import { rainReport } from "../logic/rainReport.js";
import { printHtml, reportHtml } from "../logic/reportFile.js";
import { go } from "../state/useRoute.js";
import { useText } from "../text/useText.js";
import { DockAction } from "./DockAction.jsx";
import { Headline } from "./Headline.jsx";
import { MainButton } from "./MainButton.jsx";
import { RainResult } from "./RainResult.jsx";
import { StatusIcon } from "./Status.jsx";
import { StepArcs } from "./StepArcs.jsx";

/** Tab Siaga Hujan. steps: { date, done, issues }, jawaban hari ini. Setelah keempatnya dijawab, hasilnya tersimpan sebagai catatan. */
export function RainSteps({ steps, onSteps, onToast }) {
  const tools = useText();
  const { t, fill, locale } = tools;
  const [open, setOpen] = useState(null);
  const [picked, setPicked] = useState(null);
  const g = t.panduan;
  const { date, done, issues = [] } = steps;
  const waiting = GUIDE_STEPS.findIndex((_, index) => !done.includes(index));
  const current = picked ?? waiting;
  const finished = current === -1;
  const shown = GUIDE_STEPS[finished ? 0 : current];
  const parts = (key) => g[key].split("|");
  const stateOf = (index) => (!done.includes(index) ? null : issues.includes(index) ? "risky" : "safe");
  const answer = (event, isSafe) => {
    // Ketukan ganda dihitung sekali, supaya langkah berikutnya tidak ikut terjawab.
    if (event.detail > 1) return;
    onSteps(answerStep(steps, current, isSafe));
    setPicked(null);
  };
  const pdf = () => printHtml(reportHtml(rainReport(steps, tools))).catch(() => onToast(t.laporan.gagal));

  return (
    <>
      {finished ? <Headline size="word" label={fill(g.judulBeres, { tanggal: formatDay(date, locale, { day: "numeric", month: "long" }) })} value={issues.length > 0 ? fill(g.nMasalah, { n: issues.length }) : g.beres} />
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
          {GUIDE_STEPS.map(({ text, thumb }, index) => {
            const state = stateOf(index);
            return (
              <li key={text} className={index === current ? "is-now" : ""}>
                <button type="button" aria-current={index === current ? "step" : undefined} onClick={() => setPicked(index)}>
                  <img src={pictureUrl(thumb)} alt="" />
                  <span className="step-text"><strong>{parts(text)[0]}</strong> {state === "risky" ? g[`t_${text}`] : parts(text)[1]}</span>
                  <span className="step-mark">{state ? <StatusIcon status={state} size={30} /> : <i>{index + 1}</i>}<span className="sr-only">{state && (state === "risky" ? g.masalah : g.aman)}</span></span>
                </button>
              </li>
            );
          })}
        </ul>
        {finished && <RainResult issues={issues} onPdf={pdf} onRestart={() => onSteps({ date, done: [], issues: [] })} />}
        <DockAction>
          {finished ? <MainButton onClick={() => go("pantau")}>{g.kePantau}</MainButton> : (
            <div className="answer rain-answer" role="group" aria-labelledby="rain-question">
              <p id="rain-question"><small>{fill(g.langkah, { n: current + 1 })}</small> {parts(shown.text).join(" ")}</p>
              <button type="button" className="main-button outline" onClick={(event) => answer(event, false)}>{g.masalah}</button>
              <button type="button" className="main-button" onClick={(event) => answer(event, true)}>{g.aman}</button>
            </div>
          )}
        </DockAction>
      </div>
    </>
  );
}
