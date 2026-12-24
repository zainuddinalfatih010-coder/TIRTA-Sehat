import { useText } from "../text/useText.js";

const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;
const VOICES = { id: "id-ID", en: "en-GB" };

/** Membacakan kata dengan suara bawaan perangkat. Tidak muncul kalau browser tidak punya suara. */
export function ListenButton({ text, label = text, language }) {
  const { t } = useText();
  if (!canSpeak) return null;
  const speak = () => {
    const words = new SpeechSynthesisUtterance(text);
    words.lang = VOICES[language];
    words.rate = 0.9;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(words);
  };
  return (
    <button type="button" className="button listen" aria-label={t.glossary.listen(label)} onClick={speak}>
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
        <path d="M2 7h4l5-4v14l-5-4h-4z" fill="currentColor" />
        <path d="M14 6q3 4 0 8M16.500 3.500q5 6.500 0 13" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
      {t.glossary.listenShort}
    </button>
  );
}
