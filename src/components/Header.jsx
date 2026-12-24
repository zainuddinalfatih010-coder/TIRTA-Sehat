import { useText } from "../text/useText.js";

const PAGES = ["calculator", "check", "glossary"];
export const PATHS = { home: "#/", calculator: "#/hitung", check: "#/cek", glossary: "#/kamus", about: "#/tentang" };

export function Header({ page, onLanguage }) {
  const { t, language } = useText();
  const other = language === "id" ? "en" : "id";
  return (
    <header className="header">
      <a className="logo" href={PATHS.home} aria-current={page === "home" ? "page" : undefined}>
        TIRTA<span> Sehat</span>
      </a>
      <nav aria-label={t.menu.label}>
        {PAGES.map((id) => (
          <a key={id} href={PATHS[id]} aria-current={page === id ? "page" : undefined}>
            {t.menu[id]}
            {id === "check" && <span className="menu-more">{t.menu.checkMore}</span>}
          </a>
        ))}
      </nav>
      <button type="button" lang={other} aria-label={t.switchLanguage.hint} onClick={() => onLanguage(other)}>
        <span className="menu-more">{t.switchLanguage.label}</span>
        <span className="menu-short">{t.switchLanguage.short}</span>
      </button>
    </header>
  );
}

export function Footer() {
  const { t } = useText();
  return (
    <footer className="footer">
      <strong>TIRTA Sehat</strong>
      <p>{t.footer}</p>
      <a href={PATHS.about}>{t.menu.about}</a>
    </footer>
  );
}
