import { useState } from "react";
import { agoText } from "../logic/recent.js";
import { watchLine } from "../logic/watchSummary.js";
import { useNow } from "../state/useNow.js";
import { go } from "../state/useRoute.js";
import { useText } from "../text/useText.js";
import { DockAction } from "./DockAction.jsx";
import { Icon } from "./Icon.jsx";
import { MainButton } from "./MainButton.jsx";
import { NameSheet } from "./NameSheet.jsx";
import { StatusIcon } from "./Status.jsx";

/** Untuk pengguna yang kembali: proyek terakhirnya, yang perlu dipantau, dan tombol melanjutkan di langkahnya. last: { name, editedAt, step }. */
export function ContinueCard({ last, saved, watch, onContinue, onNew }) {
  const tools = useText();
  const { t, fill } = tools;
  const [naming, setNaming] = useState(false);
  const now = useNow();
  const line = watch && watchLine(watch, tools);
  return (
    <>
      <div className="continue-card">
        <p><strong>{last.name}</strong>{last.editedAt !== null && <span>{fill(t.beranda.diubah, { waktu: agoText(last.editedAt, now, tools) })}</span>}</p>
        {saved && <p className="saved-mark"><Icon name="check" size={16} />{t.umum.simpan}</p>}
        {line && <button type="button" className="continue-watch" onClick={() => go("pantau")}><StatusIcon status={line.status} size={22} /><span>{line.text}</span><Icon name="next" size={18} /></button>}
      </div>
      <div className="sticky-action">
        <DockAction><MainButton onClick={onContinue}>{fill(t.beranda.lanjutkan, { langkah: t.umum[last.step === "pantau" ? "pantauPendek" : last.step] })}</MainButton></DockAction>
        <button type="button" className="quiet-button" onClick={() => setNaming(true)}>{t.beranda.lahanBaru}</button>
      </div>
      {naming && <NameSheet title={t.beranda.lahanBaru} action={t.beranda.mulai} onSave={onNew} onClose={() => setNaming(false)} />}
    </>
  );
}
