import { Icon } from "./Icon.jsx";

/** Judul uji genangan: menit sebelum, lalu menit sesudah yang besar. after null berarti belum diukur. */
export function TestHeadline({ label, before, after, unit, meaning, unknown, note }) {
  return (
    <div className="headline test-headline">
      <h1>
        <span className="headline-label">{label}</span>{" "}
        {before !== null && <><span className="test-before">{before} <Icon name="arrow" size={40} /></span>{" "}</>}
        <span className="test-after">{after === null ? <><strong aria-hidden="true">?</strong><span className="sr-only">{unknown}</span></> : <strong>{after}</strong>} {unit}</span>{" "}
        <span className="test-meaning">{meaning}</span>
      </h1>
      {note && <p className="pill">{note}</p>}
    </div>
  );
}
