import { useState } from "react";
import { questionsFor } from "../logic/findings.js";
import { useText } from "../text/useText.js";
import { Icon } from "./Icon.jsx";

/** Mencatat hasil cek satu pertanyaan demi satu, cukup dengan Ya atau Tidak. onDone menerima semua jawabannya. */
export function CheckQuestions({ kind, onDone, onCancel }) {
  const { t } = useText();
  const [answers, setAnswers] = useState([]);
  const questions = questionsFor(kind);
  const question = questions[answers.length];

  const answer = (event, value) => {
    // Ketukan ganda dihitung sekali, supaya pertanyaan berikutnya tidak ikut terjawab.
    if (event.detail > 1) return;
    const next = [...answers, value];
    if (next.length < questions.length) setAnswers(next);
    else onDone(Object.fromEntries(questions.map((id, index) => [id, next[index]])));
  };

  return (
    <div className="answer" role="group" aria-labelledby="check-question" key={question}>
      <p id="check-question">{t.pantau.tanya[question]}</p>
      <button type="button" className="main-button outline" autoFocus onClick={(event) => answer(event, true)}>{t.pantau.ya}</button>
      <button type="button" className="main-button outline" onClick={(event) => answer(event, false)}>{t.pantau.tidak}</button>
      <button type="button" className="answer-back" aria-label={answers.length > 0 ? t.pantau.kembali : t.umum.batal} onClick={() => (answers.length > 0 ? setAnswers(answers.slice(0, -1)) : onCancel())}>
        <Icon name={answers.length > 0 ? "back" : "close"} />
      </button>
    </div>
  );
}
