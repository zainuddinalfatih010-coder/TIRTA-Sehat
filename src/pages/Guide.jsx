import { RainSteps } from "../components/RainSteps.jsx";
import { SafetyBasics } from "../components/SafetyBasics.jsx";
import { Segments } from "../components/Segments.jsx";
import { toDay } from "../logic/dates.js";
import { go } from "../state/useRoute.js";
import { useText } from "../text/useText.js";

/** steps: { date, done, issues }. Jawaban dari hari lain dianggap kosong lagi. */
export function Guide({ tab, steps, onSteps, onToast }) {
  const { t } = useText();
  const today = toDay(new Date());
  const now = steps?.date === today ? steps : { date: today, done: [], issues: [] };
  return (
    <section className="panel guide">
      <Segments className="guide-tabs" label={t.panduan.bagian} value={tab} onChange={(id) => go("panduan", id)} options={[{ id: "", label: t.panduan.siaga }, { id: "dasar", label: t.panduan.dasar }]} />
      {tab === "dasar" ? <SafetyBasics /> : <RainSteps steps={now} onSteps={onSteps} onToast={onToast} />}
    </section>
  );
}
