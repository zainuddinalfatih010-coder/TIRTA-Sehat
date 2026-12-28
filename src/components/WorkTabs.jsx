import { useEffect } from "react";
import { go } from "../state/useRoute.js";
import { useText } from "../text/useText.js";
import { Segments } from "./Segments.jsx";

const PAGES = ["lahan", "solusi", "paket", "laporan"];

// Setiap halaman punya deretan sendiri. Catatan ini membuat fokus tetap di tab setelah halamannya berganti.
let movedTo = null;

/** Empat langkah kerja di kiri atas panel. */
export function WorkTabs({ page }) {
  const { t } = useText();
  useEffect(() => {
    if (movedTo === page) document.querySelector(".work-tabs [aria-selected=true]").focus({ preventScroll: true });
    movedTo = null;
  }, [page]);
  const change = (id) => {
    movedTo = id;
    go(id);
  };
  return <Segments className="work-tabs" label={t.umum.ruang} value={page} onChange={change} options={PAGES.map((id) => ({ id, label: t.umum[id] }))} />;
}
