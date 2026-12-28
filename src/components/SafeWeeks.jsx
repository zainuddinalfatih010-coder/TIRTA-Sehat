import { GOAL } from "../logic/rounds.js";
import { useText } from "../text/useText.js";

/** Kemajuan pantauan: titik untuk tiap minggu aman, dan tulisannya. */
export function SafeWeeks({ count }) {
  const { t, fill } = useText();
  return (
    <p className="safe-weeks">
      <span aria-hidden="true">{Array.from({ length: GOAL }, (_, index) => <i key={index} className={index < count ? "is-safe" : ""} />)}</span>
      {fill(t.pantau.hitungan, { n: count })}
    </p>
  );
}
