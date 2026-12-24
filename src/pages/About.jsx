import { SOLUTION_IDS, SOLUTIONS } from "../data/solutions.js";
import { SOURCES } from "../data/sources.js";
import { SURFACE_IDS, SURFACES } from "../data/surfaces.js";
import { TEAM } from "../data/team.js";
import { useText } from "../text/useText.js";
import "../styles/about.css";

/** Rumus, angka, batasan, privasi, dan sumber. Angkanya dibaca dari folder data. */
export function About() {
  const { t, number, litres, money, language } = useText();
  return (
    <article className="about">
      <header>
        <h1>{t.about.title}</h1>
        <p>{t.about.intro}</p>
      </header>

      <Part title={t.about.howTitle}>
        <p className="formula">{t.about.formula}</p>
        <p>{t.about.howText}</p>
        <table>
          <thead><tr><th>{t.about.surfaceTable}</th><th>{t.about.shareTable}</th></tr></thead>
          <tbody>
            {SURFACE_IDS.map((id) => <tr key={id}><td>{t.surfaces[id].name}</td><td>{number(SURFACES[id].runoff * 100)}%</td></tr>)}
          </tbody>
        </table>
        <p>{t.about.surfaceNote}</p>
        <table>
          <thead><tr><th>{t.about.solutionTable}</th><th>{t.about.roomTable}</th><th>{t.about.priceTable}</th></tr></thead>
          <tbody>
            {SOLUTION_IDS.map((id) => (
              <tr key={id}><td>{t.solutions[id].name}<small>{t.solutions[id].size}</small></td><td>{litres(SOLUTIONS[id].room)}</td><td>{money(SOLUTIONS[id].price)}</td></tr>
            ))}
          </tbody>
        </table>
        <p>{t.about.solutionNote}</p>
      </Part>

      <Part title={t.about.limitsTitle}>
        <ul>{t.about.limits.map((line) => <li key={line}>{line}</li>)}</ul>
        <p>{t.about.limitsNote}</p>
      </Part>

      <Part title={t.about.privacyTitle}>
        <p>{t.about.privacy}</p>
      </Part>

      <Part title={t.about.sourcesTitle}>
        <ol>
          {SOURCES.map((source) => <li key={source.url}>{t.about.uses[source.use]}. <a href={source.url}>{source.title}</a></li>)}
        </ol>
      </Part>

      {TEAM.length > 0 && (
        <Part title={t.about.teamTitle}>
          <ul>{TEAM.map((person) => <li key={person.name}><strong>{person.name}</strong>, {person.role[language]}</li>)}</ul>
        </Part>
      )}

      <Part title={t.about.aiTitle}>
        <p>{t.about.ai}</p>
      </Part>
    </article>
  );
}

/** Satu bagian: judul di kiri dan isi di kanan, atau bertumpuk di HP. */
function Part({ title, children }) {
  return (
    <section>
      <h2>{title}</h2>
      <div>{children}</div>
    </section>
  );
}
