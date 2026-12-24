import { useState } from "react";
import { useText } from "../text/useText.js";

/** Jawaban mana yang berarti masalah: jentik "ya", genangan "ya", tutup rapat "tidak". */
export const isProblem = (question, answer) => (question === "lid" ? answer === false : answer === true);
export const problemsOf = (check) => ["larvae", "puddle", "lid"].filter((question) => isProblem(question, check[question]));

/** Pertanyaan cek. Pertanyaan tutup hanya muncul kalau tempatnya memakai tangki. */
export function CheckForm({ hasTank, onSave }) {
  const { t } = useText();
  const [answers, setAnswers] = useState({});
  const [missing, setMissing] = useState(false);
  const [saved, setSaved] = useState(null);
  const questions = hasTank ? ["larvae", "puddle", "lid"] : ["larvae", "puddle"];

  const submit = (event) => {
    event.preventDefault();
    if (questions.some((question) => answers[question] === undefined)) return setMissing(true);
    onSave(answers);
    setSaved(answers);
    return setAnswers({});
  };

  const problems = saved ? problemsOf(saved) : [];
  return (
    <form className="check-form" onSubmit={submit}>
      <h2>{t.check.formTitle}</h2>
      {questions.map((question) => (
        <fieldset key={question} className="yes-no">
          <legend>{t.check[question]}</legend>
          {[true, false].map((answer) => (
            <label key={String(answer)}>
              <input type="radio" name={question} checked={answers[question] === answer} onChange={() => { setAnswers({ ...answers, [question]: answer }); setMissing(false); }} />
              <span>{answer ? t.check.yes : t.check.no}</span>
            </label>
          ))}
        </fieldset>
      ))}
      {missing && <p className="error" role="alert">{t.check.missing}</p>}
      <button type="submit" className="button solid">{t.check.save}</button>
      <div role="status">
        {saved && problems.length === 0 && <p className="check-safe">{t.check.safe}</p>}
        {problems.length > 0 && (
          <div className="check-steps">
            <h3>{t.check.todo}</h3>
            <ul>{problems.map((problem) => <li key={problem}>{t.check.steps[problem]}</li>)}</ul>
            {problems.includes("larvae") && <p>{t.check.fever}</p>}
          </div>
        )}
      </div>
    </form>
  );
}
