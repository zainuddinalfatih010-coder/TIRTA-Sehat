import { useText } from "../text/useText.js";
import { StatusIcon } from "./Status.jsx";

/** Daftar pemeriksaan. Yang belum beres punya tautan ke halaman untuk melengkapinya. */
export function ReportChecks({ checks }) {
  const { t } = useText();
  return (
    <ul className="report-checks">
      {checks.map(({ id, done, noLimit, page }) => (
        <li key={id}>
          <StatusIcon status={done ? "safe" : "due"} size={28} />
          <span><strong>{t.laporan[id]}</strong>{done ? t.laporan.beres : noLimit ? t.laporan.tanpaBatas : t.laporan.perlu}</span>
          {!done && <a href={`#${page}`} aria-label={`${t.laporan.lengkapi}: ${t.laporan[id]}`}>{t.laporan.lengkapi}</a>}
        </li>
      ))}
    </ul>
  );
}
