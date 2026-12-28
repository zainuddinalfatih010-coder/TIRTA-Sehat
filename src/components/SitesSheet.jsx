import { useState } from "react";
import { SITE_KINDS } from "../data/sites.js";
import { newSite, siteName } from "../logic/sites.js";
import { useText } from "../text/useText.js";
import { Icon } from "./Icon.jsx";
import { MainButton } from "./MainButton.jsx";
import { Sheet } from "./Sheet.jsx";

/** Menambah atau menghapus tempat yang dipantau. */
export function SitesSheet({ sites, fromPlan, onAdd, onRemove, onClose }) {
  const { t, fill } = useText();
  const [kind, setKind] = useState("pot");
  const [name, setName] = useState("");
  return (
    <Sheet title={t.pantau.kelola} onClose={onClose}>
      {(close) => (
        <>
          <ul className="site-list">
            {sites.map((site) => {
              const label = siteName(sites, site, t);
              return (
                <li key={site.id}>
                  <span>{label}{fromPlan.includes(site.id) && <small>{t.pantau.dariRencana}</small>}</span>
                  <button type="button" className="round-button on-paper" aria-label={fill(t.pantau.hapus, { nama: label })} onClick={() => onRemove(site)}><Icon name="close" size={20} /></button>
                </li>
              );
            })}
          </ul>
          <form onSubmit={(event) => { event.preventDefault(); close(); onAdd(newSite(kind, { name: name.trim(), own: true })); }}>
            <label className="paper-field">
              <span>{t.pantau.jenis}</span>
              <select value={kind} onChange={(event) => setKind(event.target.value)}>
                {Object.entries(SITE_KINDS).map(([id, { text }]) => <option key={id} value={id}>{t.pantau.tempat[text]}</option>)}
              </select>
            </label>
            <label className="paper-field">
              <span>{t.pantau.namaTempat}</span>
              <input value={name} maxLength={40} placeholder={t.pantau.tempat[SITE_KINDS[kind].text]} onChange={(event) => setName(event.target.value)} />
            </label>
            <MainButton type="submit">{t.pantau.tambah}</MainButton>
          </form>
        </>
      )}
    </Sheet>
  );
}
