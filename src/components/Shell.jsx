import { useEffect, useRef, useState } from "react";
import { DockSlot } from "../state/dockSlot.js";
import { useText } from "../text/useText.js";
import { Dock } from "./Dock.jsx";
import { Icon } from "./Icon.jsx";
import { Toast } from "./Toast.jsx";

const MENU = [["beranda", "planet"], ["pantau", "calendar"], ["panduan", "boot"]];

/** alert: id halaman yang diberi tanda karena ada pengingat. */
function Menu({ page, short, alert }) {
  const { t } = useText();
  const place = MENU.findIndex(([id]) => id === page);
  return (
    <nav className={short ? `bottom-menu ${place < 0 ? "is-elsewhere" : ""}` : "top-menu"} style={short && place >= 0 ? { "--place": place } : undefined} aria-label={t.umum.menu}>
      {MENU.map(([id, icon]) => (
        <a key={id} href={`#${id}`} aria-current={id === page ? "page" : undefined}>
          {short && <Icon name={icon} size={22} />}
          <span>{short ? t.umum[`${id}Pendek`] ?? t.umum[id] : t.umum[id]}{id === alert && <><i className="menu-mark" /><span className="sr-only">, {t.pantau.adaPengingat}</span></>}</span>
        </a>
      ))}
    </nav>
  );
}

/** Kerangka yang sama di semua halaman: logo, menu, panel, dan pesan kecil. reminder: pengingat Pantau yang sudah waktunya, { text, onClick }. */
export function Shell({ page, language, onLanguage, notice, isWarning, noticeAction, reminder, onUpdate, toast, onCloseToast, children }) {
  const { t } = useText();
  const main = useRef(null);
  const [slot, setSlot] = useState(null);
  const lastPage = useRef(page);
  const alert = reminder ? "pantau" : null;

  useEffect(() => { document.title = `${t.umum[page]} | ${t.umum.judulSitus}`; }, [page, t]);

  // Saat pindah halaman, mulai dari atas dan pindahkan fokus supaya pembaca layar ikut pindah.
  useEffect(() => {
    if (lastPage.current === page) return;
    lastPage.current = page;
    window.scrollTo(0, 0);
    if (!document.activeElement?.closest("[role=tablist]")) main.current.focus({ preventScroll: true });
  }, [page]);

  return (
    <DockSlot value={slot}>
      <button type="button" className="skip" onClick={() => main.current.focus()}>{t.umum.lompat}</button>
      <header className="top">
        <a className="logo" href="#beranda"><img src="./logo.svg" alt="" width="38" height="45" /><span>TIRTA</span></a>
        <Menu page={page} alert={alert} />
        <button type="button" className="language" aria-label={t.umum.gantiBahasa} lang={language === "id" ? "id" : "en"} onClick={() => onLanguage(language === "id" ? "en" : "id")}>
          {language === "id" ? "ID" : "EN"}
        </button>
      </header>
      {onUpdate && <p className="notice" role="status">{t.umum.adaVersi} <button type="button" onClick={onUpdate}>{t.umum.muatUlang}</button></p>}
      {notice && <p className={`notice ${isWarning ? "is-warning" : ""}`} role={isWarning ? "alert" : "status"}>{notice} {noticeAction && <button type="button" onClick={noticeAction.onClick}>{noticeAction.text}</button>}</p>}
      {reminder && page === "beranda" && <p className="notice is-reminder" role="status"><span>{reminder.text}</span><button type="button" onClick={reminder.onClick}>{t.pantau.cekSekarang}</button></p>}
      <main ref={main} tabIndex={-1} key={page} className={`page page-${page}`}>{children}</main>
      <Dock onSlot={setSlot}><Menu page={page} alert={alert} short /></Dock>
      <Toast toast={toast} onClose={onCloseToast} />
    </DockSlot>
  );
}
