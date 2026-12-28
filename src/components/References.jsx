import { SOURCES } from "../data/sources.js";
import { useText } from "../text/useText.js";
import { Icon } from "./Icon.jsx";

function Fold({ title, children }) {
  return <details className="fold"><summary>{title}<Icon name="down" size={20} /></summary>{children}</details>;
}

/** Daftar pustaka dan batasan, tertutup sampai diketuk. */
export function References({ title }) {
  const { t } = useText();
  const { batasan1, batasan2, batasan3 } = t.laporan;
  return (
    <div className="references">
      <Fold title={title}>
        <ul>{SOURCES.map(({ use, title: name, url }) => <li key={url}>{t.laporan[use]}: <a href={url} target="_blank" rel="noreferrer">{name}</a></li>)}</ul>
      </Fold>
      <Fold title={t.laporan.batasan}>
        <ul>{[batasan1, batasan2, batasan3].map((line) => <li key={line}>{line}</li>)}</ul>
      </Fold>
    </div>
  );
}
