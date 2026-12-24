import { setLanguage, t, useLanguage, type Language } from "../../i18n";

const LANGUAGES: { id: Language; label: string; name: string }[] = [
  { id: "id", label: "ID", name: "Bahasa Indonesia" },
  { id: "en", label: "EN", name: "English" },
];

export function LanguageSwitch() {
  const language = useLanguage();
  return (
    <div className="tm-lang-switch" role="group" aria-label={t("Bahasa")}>
      {LANGUAGES.map((item) => (
        <button
          key={item.id}
          type="button"
          lang={item.id}
          aria-label={item.name}
          aria-pressed={language === item.id}
          onClick={() => setLanguage(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
