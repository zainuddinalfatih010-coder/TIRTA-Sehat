import { useState } from "react";
import { SpeakerHigh } from "@phosphor-icons/react";
import { getLanguage, t } from "../../i18n";
import { WATER_TERMS, quizQuestion, type WaterTerm } from "./waterTerms";
import "./glossary.css";

const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

function speak(text: string, language: "id" | "en") {
  const words = new SpeechSynthesisUtterance(text);
  words.lang = language === "id" ? "id-ID" : "en-US";
  words.rate = 0.9;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(words);
}

/** Bilingual water words with pronunciation, plus a short quiz in the language being learned. */
export function WaterGlossary() {
  const [mode, setMode] = useState<"words" | "quiz">("words");
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [answer, setAnswer] = useState<WaterTerm | null>(null);
  const learning = getLanguage() === "id" ? "en" : "id";
  const known = getLanguage();
  const finished = round >= WATER_TERMS.length;
  const question = quizQuestion(finished ? 0 : round);

  const restart = () => {
    setRound(0);
    setScore(0);
    setAnswer(null);
  };

  return (
    <section className="glossary" aria-label={t("Kamus Air")}>
      <div className="glossary-head">
        <h2>{t("Kamus Air")}</h2>
        <button type="button" className="tm-btn-pale" onClick={() => { restart(); setMode(mode === "words" ? "quiz" : "words"); }}>
          <span>{mode === "words" ? t("Mulai kuis") : t("Lihat kata")}</span>
        </button>
      </div>

      {mode === "words" ? (
        <dl className="glossary-list">
          {WATER_TERMS.map((term) => (
            <div key={term.id}>
              <dt>
                <span lang={learning}>{term[learning]}</span>
                <small lang={known}>{term[known]}</small>
              </dt>
              <dd>
                {t(term.meaning)}
                {canSpeak && (
                  <button type="button" aria-label={t("Dengarkan {0}", term[learning])} onClick={() => speak(term[learning], learning)}>
                    <SpeakerHigh size={17} weight="duotone" aria-hidden="true" />
                  </button>
                )}
              </dd>
            </div>
          ))}
        </dl>
      ) : finished ? (
        <div className="glossary-quiz" role="status">
          <strong>{t("Selesai! {0} dari {1} benar.", score, WATER_TERMS.length)}</strong>
          <button type="button" className="tm-btn-primary" onClick={restart}><span>{t("Ulangi kuis")}</span></button>
        </div>
      ) : (
        <div className="glossary-quiz">
          <small>{t("Soal {0} dari {1}", round + 1, WATER_TERMS.length)}</small>
          <p>{t(question.term.meaning)}</p>
          <div className="glossary-choices">
            {question.choices.map((choice) => (
              <button
                key={choice.id}
                type="button"
                lang={learning}
                disabled={answer !== null && choice !== answer && choice !== question.term}
                data-result={answer === null ? undefined : choice === question.term ? "right" : choice === answer ? "wrong" : undefined}
                onClick={() => {
                  if (answer) return;
                  setAnswer(choice);
                  if (choice === question.term) setScore(score + 1);
                }}
              >
                {choice[learning]}
              </button>
            ))}
          </div>
          <div className="glossary-next" role="status">
            {answer && (
              <>
                <span>{answer === question.term ? t("Benar!") : t("Jawabannya {0}.", question.term[learning])}</span>
                <button type="button" className="tm-btn-primary" onClick={() => { setAnswer(null); setRound(round + 1); }}>
                  <span>{t("Lanjut")}</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
