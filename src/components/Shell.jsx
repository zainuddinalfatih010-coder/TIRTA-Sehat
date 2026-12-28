import { useEffect, useRef } from "react";
import { useText } from "../text/useText.js";
import { Drop, Icon } from "./Icon.jsx";
import { Toast } from "./Toast.jsx";

const MENU = [["beranda", "planet"], ["pantau", "calendar"], ["panduan", "boot"]];

function Menu({ page, short }) {
  const { t } = useText();
  return (
    <nav className={short ? "bottom-menu" : "top-menu"} aria-label={t.umum.menu}>
      {MENU.map(([id, icon]) => (
        <a key={id} href={`#${id}`} aria-current={id === page ? "page" : undefined}>
          {short && <Icon name={icon} size={26} />}
          <span>{short ? t.umum[`${id}Pendek`] ?? t.umum[id] : t.umum[id]}</span>
        </a>
      ))}
    </nav>
  );
}

/** Kerangka yang sama di semua halaman: logo, menu, panel, dan pesan kecil. */
export function Shell({ page, language, onLanguage, notice, onUpdate, toast, onCloseToast, children }) {
  const { t } = useText();
  const main = useRef(null);
  const lastPage = useRef(page);

  useEffect(() => { document.title = `${t.umum[page]} | ${t.umum.judulSitus}`; }, [page, t]);

  // Saat pindah halaman, mulai dari atas dan pindahkan fokus supaya pembaca layar ikut pindah.
  useEffect(() => {
    if (lastPage.current === page) return;
    lastPage.current = page;
    window.scrollTo(0, 0);
    if (!document.activeElement?.closest("[role=tablist]")) main.current.focus({ preventScroll: true });
  }, [page]);

  return (
    <>
      <button type="button" className="skip" onClick={() => main.current.focus()}>{t.umum.lompat}</button>
      <header className="top">
        <a className="logo" href="#beranda"><Drop /><span>TIRTA</span></a>
        <Menu page={page} />
        <button type="button" className="language" aria-label={t.umum.gantiBahasa} lang={language === "id" ? "id" : "en"} onClick={() => onLanguage(language === "id" ? "en" : "id")}>
          {language === "id" ? "ID" : "EN"}
        </button>
      </header>
      {onUpdate && <p className="notice" role="status">{t.umum.adaVersi} <button type="button" onClick={onUpdate}>{t.umum.muatUlang}</button></p>}
      {notice && <p className="notice" role="status">{notice}</p>}
      <main ref={main} tabIndex={-1} key={page} className={`page page-${page}`}>{children}</main>
      <Menu page={page} short />
      <Toast toast={toast} onClose={onCloseToast} />
    </>
  );
}
