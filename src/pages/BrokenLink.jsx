import { PATHS } from "../components/Header.jsx";
import { useText } from "../text/useText.js";

/** Muncul saat tautan bersama terpotong atau rusak. */
export function BrokenLink() {
  const { t } = useText();
  return (
    <section className="message-page">
      <h1>{t.calculator.brokenTitle}</h1>
      <p>{t.calculator.brokenText}</p>
      <a className="button solid" href={PATHS.home}>{t.calculator.brokenAction}</a>
    </section>
  );
}
