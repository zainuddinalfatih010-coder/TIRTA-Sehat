import { useState } from "react";
import { ListenButton } from "../components/ListenButton.jsx";
import { Quiz } from "../components/Quiz.jsx";
import { TERMS } from "../data/terms.js";
import { wordOfTheDay } from "../logic/quiz.js";
import { useText } from "../text/useText.js";
import "../styles/glossary.css";

/** Kamus Air. Kata ditampilkan dalam bahasa yang sedang dipelajari, artinya dalam bahasa yang dipakai. */
export function Glossary() {
  const { t, language } = useText();
  const [key, setKey] = useState(() => wordOfTheDay(new Date()).key);
  const [quiz, setQuiz] = useState(false);
  const learning = language === "id" ? "en" : "id";
  const term = TERMS.find((item) => item.key === key);

  if (quiz) return <Quiz key={language} learning={learning} onClose={() => setQuiz(false)} />;

  return (
    <div className="glossary">
      <section className="word">
        <h1 className="visually-hidden">{t.glossary.title}</h1>
        <div aria-live="polite">
          <h2 lang={learning}>{term.word[learning]}</h2>
          <p className="word-pair" lang={language}>{term.word[language]}</p>
          <p>{term.meaning[language]}</p>
          <blockquote>
            <p lang={learning}>{term.sentence[learning]}</p>
            <p lang={language}>{term.sentence[language]}</p>
          </blockquote>
        </div>
        <div className="actions">
          <ListenButton text={`${term.word[learning]}. ${term.sentence[learning]}`} label={term.word[learning]} language={learning} />
          <button type="button" className="button solid" onClick={() => setQuiz(true)}>{t.glossary.quiz}</button>
        </div>
      </section>
      <fieldset className="word-list">
        <legend>{t.glossary.list}</legend>
        {TERMS.map((item) => (
          <label key={item.key}>
            <input type="radio" name="word" checked={item.key === key} onChange={() => setKey(item.key)} />
            <span><strong lang={learning}>{item.word[learning]}</strong> <span lang={language}>{item.word[language]}</span></span>
          </label>
        ))}
      </fieldset>
    </div>
  );
}
