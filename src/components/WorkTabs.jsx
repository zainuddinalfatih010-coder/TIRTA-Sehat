import { useEffect } from "react";
import { go } from "../state/useRoute.js";
import { useText } from "../text/useText.js";
import { Icon } from "./Icon.jsx";
import { Segments } from "./Segments.jsx";

// Setiap halaman punya deretan sendiri. Catatan ini membuat fokus tetap di tab setelah halamannya berganti.
let movedTo = null;

/**
 * Lima langkah kerja di kiri atas panel, dari logic/steps.js. Yang beres bertanda centang.
 * hint: satu kalimat tentang apa yang dikerjakan di sini. Kosong kalau halamannya masih menunggu langkah lain.
 */
export function WorkTabs({ page, steps, hint }) {
  const { t } = useText();
  useEffect(() => {
    if (movedTo === page) document.querySelector(".work-tabs [aria-selected=true]").focus({ preventScroll: true });
    movedTo = null;
  }, [page]);
  const change = (id) => {
    movedTo = id;
    go(id);
  };

  const options = steps.map(({ id, done, missing }, index) => {
    const checked = done && id !== page;
    const state = done ? t.langkah.selesai : missing && t.langkah.kurang[missing];
    return {
      id,
      label: (
        <span className={`step ${checked ? "is-done" : ""} ${missing ? "is-waiting" : ""}`} title={missing ? state : undefined}>
          <i>{checked ? <Icon name="check" size={16} /> : index + 1}</i> {t.langkah[id]}{state && <span className="sr-only">, {state}</span>}
        </span>
      ),
    };
  });
  const text = hint ?? (steps.find((step) => step.id === page).missing ? null : t.langkah.arah[page]);

  return (
    <div className="work-steps">
      <Segments className="work-tabs" label={t.umum.ruang} value={page} onChange={change} options={options} />
      {text && <p className="step-hint">{text}</p>}
    </div>
  );
}
