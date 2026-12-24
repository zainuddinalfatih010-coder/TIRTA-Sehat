import { useText } from "../text/useText.js";
import { PATHS } from "./Header.jsx";

/** Dasar semua hitungan, ditulis sebagai satu kalimat besar. */
export function RainRule() {
  const { t } = useText();
  return (
    <section className="rain-rule">
      <h2>{t.home.ruleTitle}</h2>
      <div>
        <p>{t.home.ruleText}</p>
        <a className="link" href={PATHS.about}>{t.home.ruleLink}</a>
      </div>
    </section>
  );
}
