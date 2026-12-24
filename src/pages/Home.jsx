import { PATHS } from "../components/Header.jsx";
import { ListenButton } from "../components/ListenButton.jsx";
import { PlaceList } from "../components/PlaceList.jsx";
import { QuickCount } from "../components/QuickCount.jsx";
import { RainRule } from "../components/RainRule.jsx";
import { wordOfTheDay } from "../logic/quiz.js";
import { useText } from "../text/useText.js";
import "../styles/home.css";

export function Home({ places, onSolve, onNew, onExample, onOpen, onRemove }) {
  const { t, language } = useText();
  const word = wordOfTheDay(new Date());
  const learning = language === "id" ? "en" : "id";

  return (
    <>
      <QuickCount onSolve={onSolve} />
      <PlaceList places={places} onNew={onNew} onExample={onExample} onOpen={onOpen} onRemove={onRemove} />
      <RainRule />
      <section className="home-more">
        <div>
          <h2>{t.home.wordTitle}</h2>
          <p className="big-word" lang={learning}>{word.word[learning]}</p>
          <p><strong>{word.word[language]}.</strong> {word.meaning[language]}</p>
          <div className="actions">
            <ListenButton text={word.word[learning]} language={learning} />
            <a className="link" href={PATHS.glossary}>{t.home.wordLink}</a>
          </div>
        </div>
        <div>
          <h2>{t.home.checkTitle}</h2>
          <p>{t.home.checkText}</p>
          <a className="link" href={PATHS.check}>{t.home.checkLink}</a>
        </div>
      </section>
    </>
  );
}
