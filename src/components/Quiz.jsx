import { useState } from "react";
import { TERMS } from "../data/terms.js";
import { quizQuestion } from "../logic/quiz.js";
import { useText } from "../text/useText.js";
import { ListenButton } from "./ListenButton.jsx";

const ROUNDS = 6;

/** Kuis enam soal. Kuis berikutnya memakai enam kata lainnya. */
export function Quiz({ learning, onClose }) {
  const { t, language } = useText();
  const [start, setStart] = useState(0);
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const { answer, choices } = quizQuestion(start + round);

  const pick = (term) => {
    if (picked) return;
    setPicked(term.key);
    if (term.key === answer.key) setScore(score + 1);
  };
  const next = () => { setPicked(null); setRound(round + 1); };
  const again = () => { setStart((start + ROUNDS) % TERMS.length); setRound(0); setScore(0); setPicked(null); };

  if (round === ROUNDS) {
    return (
      <section className="quiz quiz-end">
        <h1>{t.glossary.score(score, ROUNDS)}</h1>
        <div className="actions">
          <button type="button" className="button solid" onClick={again}>{t.glossary.again}</button>
          <button type="button" className="button" onClick={onClose}>{t.glossary.stopQuiz}</button>
        </div>
      </section>
    );
  }

  return (
    <section className="quiz">
      <p>{t.glossary.question(round + 1, ROUNDS)}</p>
      <h1>{t.glossary.ask}</h1>
      <p className="quiz-meaning">{answer.meaning[language]}</p>
      <div className="quiz-choices">
        {choices.map((term) => {
          let result;
          if (picked && term.key === answer.key) result = "right";
          else if (picked === term.key) result = "wrong";
          return <button key={term.key} type="button" lang={learning} className={result} aria-disabled={Boolean(picked)} onClick={() => pick(term)}>{term.word[learning]}</button>;
        })}
      </div>
      <p className="quiz-result" role="status">
        {picked && (picked === answer.key ? t.glossary.right : t.glossary.wrong(answer.word[learning]))}
      </p>
      <div className="actions">
        {picked && <button type="button" className="button solid" onClick={next}>{round === ROUNDS - 1 ? t.glossary.finish : t.glossary.next}</button>}
        {picked && <ListenButton text={answer.word[learning]} language={learning} />}
        <button type="button" className="button" onClick={onClose}>{t.glossary.stopQuiz}</button>
      </div>
    </section>
  );
}
