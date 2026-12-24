import { useEffect, useMemo, useState } from "react";
import { EXAMPLE_AREAS, EXAMPLE_RAIN } from "../data/example.js";
import { NO_SOLUTIONS } from "../data/solutions.js";
import { Clouds } from "../components/Clouds.jsx";
import { PATHS } from "../components/Header.jsx";
import { ListenButton } from "../components/ListenButton.jsx";
import { PlaceList } from "../components/PlaceList.jsx";
import { Rainfall } from "../components/Rainfall.jsx";
import { RainRule } from "../components/RainRule.jsx";
import { RainSlider } from "../components/RainSlider.jsx";
import { School } from "../components/School.jsx";
import { useSize } from "../components/useSize.js";
import { solutionList } from "../logic/names.js";
import { packageCost, suggestPackages } from "../logic/packages.js";
import { wordOfTheDay } from "../logic/quiz.js";
import { roomOf, waterBalance } from "../logic/water.js";
import { useText } from "../text/useText.js";
import "../styles/home.css";

const BALANCED = suggestPackages(EXAMPLE_AREAS, EXAMPLE_RAIN, {}).find((pack) => pack.id === "balanced").counts;
const calmMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Pembuka: hujan naik dari 10 ke 50 mm sekali, supaya terlihat awan dan genangan mengikuti hujan. */
function useOpeningRain() {
  const [rain, setRain] = useState(() => (calmMotion() ? EXAMPLE_RAIN : 10));
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (touched || rain >= EXAMPLE_RAIN) return undefined;
    const timer = setTimeout(() => setRain(rain + 10), rain === 10 ? 450 : 220);
    return () => clearTimeout(timer);
  }, [rain, touched]);
  return [rain, (value) => { setTouched(true); setRain(value); }];
}

export function Home({ places, onNew, onExample, onOpen, onRemove }) {
  const { t, language, litres, money, number } = useText();
  const [hero, size] = useSize();
  const [figure, sky] = useSize();
  const [rain, setRain] = useOpeningRain();
  const [solved, setSolved] = useState(false);
  const counts = solved ? BALANCED : NO_SOLUTIONS;
  const balance = useMemo(() => waterBalance(EXAMPLE_AREAS, roomOf(counts), rain), [counts, rain]);
  const small = size.width < 760;
  // Awan paling tebal (150 mm) tidak boleh menutupi judul, jadi ukurannya mengikuti layar.
  let cloudSize = { scale: 1, step: 9 };
  if (small) cloudSize = { scale: 0.62, step: 5 };
  else if (size.width <= 900 || size.height < 780) cloudSize = { scale: 0.8, step: 6 };
  const word = wordOfTheDay(new Date());
  const learning = language === "id" ? "en" : "id";

  let headline = t.home.headline(rain, litres(balance.left));
  if (rain === 0) headline = t.home.headlineDry;
  else if (solved && balance.left < 1) headline = t.home.headlineSolvedDry(solutionList(counts, t, number));
  else if (solved) headline = t.home.headlineSolved(solutionList(counts, t, number), litres(balance.left));

  let intro = t.home.intro;
  if (rain === 0) intro = t.home.introDry;
  else if (solved) intro = t.home.introSolved(litres(balance.held), litres(balance.total), money(packageCost(counts, {})));

  return (
    <>
      <section className="hero" ref={hero}>
        <Clouds width={size.width} rain={rain} {...cloudSize} />
        <div className="hero-text">
          <h1>{headline}</h1>
          <p>{intro}</p>
        </div>
        <figure ref={figure}>
          <Rainfall width={sky.width} height={sky.height} rain={rain} />
          <School areas={EXAMPLE_AREAS} balance={balance} rain={rain} counts={counts} compact={small} />
          <figcaption>{t.home.exampleTag}</figcaption>
        </figure>
        <div className="hero-controls">
          <RainSlider rain={rain} onChange={setRain} />
          <div className="actions">
            <button type="button" className="button light" onClick={onNew}>{t.home.start}</button>
            <button type="button" className="button on-red" aria-pressed={solved} onClick={() => setSolved(!solved)}>
              {solved ? t.home.removeSolutions : t.home.addSolutions}
            </button>
          </div>
        </div>
      </section>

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
