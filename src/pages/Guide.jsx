import { RainSteps } from "../components/RainSteps.jsx";
import { SafetyBasics } from "../components/SafetyBasics.jsx";
import { Segments } from "../components/Segments.jsx";
import { toDay } from "../logic/dates.js";
import { go } from "../state/useRoute.js";
import { useText } from "../text/useText.js";

/** steps: { date, done }. Centang dari hari lain dianggap kosong lagi. */
export function Guide({ tab, steps, onSteps }) {
  const { t } = useText();
  const today = toDay(new Date());
  const done = steps?.date === today ? steps.done : [];
  return (
    <section className="panel guide">
      <Segments className="guide-tabs" label={t.panduan.bagian} value={tab} onChange={(id) => go("panduan", id)} options={[{ id: "", label: t.panduan.siaga }, { id: "dasar", label: t.panduan.dasar }]} />
      {tab === "dasar" ? <SafetyBasics /> : <RainSteps done={done} today={today} onDone={(next) => onSteps({ date: today, done: next })} />}
    </section>
  );
}
