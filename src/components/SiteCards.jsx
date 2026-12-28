import { useEffect, useRef } from "react";
import { SITE_KINDS, STATUS_KEYS } from "../data/sites.js";
import { pictureUrl } from "../gambar/assets.js";
import { siteStatus } from "../logic/monitor.js";
import { siteName } from "../logic/sites.js";
import { useText } from "../text/useText.js";
import { Icon } from "./Icon.jsx";
import { StatusIcon } from "./Status.jsx";

/** Kartu semua tempat yang dipantau, ditambah tombol untuk mengatur daftarnya. */
export function SiteCards({ sites, waiting, today, selected, onSelect, onManage }) {
  const { t } = useText();
  const list = useRef(null);
  // Kartu yang dipilih digeser ke tengah daftar. Halamannya sendiri tidak ikut bergeser.
  useEffect(() => {
    const card = list.current.querySelector("[aria-pressed=true]")?.parentElement;
    if (card) list.current.scrollLeft = card.offsetLeft - (list.current.clientWidth - card.offsetWidth) / 2;
  }, [selected]);
  return (
    <ul ref={list} className={`site-cards ${sites.length > 4 ? "is-many" : ""}`} aria-label={t.pantau.daftar}>
      {sites.map((site) => {
        const status = waiting.includes(site.id) ? "waiting" : siteStatus(site.checks, today);
        const word = t.pantau[STATUS_KEYS[status].short];
        const name = siteName(sites, site, t);
        return (
          <li key={site.id}>
            <button type="button" className="site-card" aria-pressed={site.id === selected} aria-label={`${name}, ${word}`} onClick={() => onSelect(site.id)}>
              <img src={pictureUrl(SITE_KINDS[site.kind].thumb)} alt="" />
              <strong><span className="only-wide">{name}</span><span className="only-narrow">{siteName(sites, site, t, true)}</span></strong>
              <span><StatusIcon status={status} size={24} /><em>{word}</em></span>
            </button>
          </li>
        );
      })}
      <li className="manage-sites"><button type="button" aria-label={t.pantau.kelola} onClick={onManage}><Icon name="plus" /></button></li>
    </ul>
  );
}
