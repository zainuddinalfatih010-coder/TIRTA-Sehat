import { useRef, useState } from "react";
import { greeting, proposalLetter, READERS, REQUESTS, whatsAppLink } from "../logic/letter.js";
import { useText } from "../text/useText.js";
import { Icon } from "./Icon.jsx";
import { Segments } from "./Segments.jsx";
import { Sheet } from "./Sheet.jsx";

/**
 * Usulan yang bisa diubah sebelum dikirim. TIRTA hanya menyiapkan teksnya.
 * draft menyimpan pilihan dan tulisan pengguna selama Laporan terbuka. Mengganti penerima hanya mengubah baris salam,
 * sedangkan mengganti permintaan menyusun ulang isinya.
 */
export function LetterSheet({ project, name, isSample, draft, onDraft, onClose }) {
  const tools = useText();
  const u = tools.t.usulan;
  const area = useRef(null);
  const [copied, setCopied] = useState(null);
  const { reader = "sekolah", who = "", request = "izin" } = draft;
  const made = proposalLetter({ project, name, isSample, reader, who, request }, tools);
  const text = draft.from === made ? draft.text : made;
  const change = (next) => { setCopied(null); onDraft({ ...draft, reader, request, ...next }); };
  const address = (next) => {
    const to = { reader, who, ...next };
    if (draft.from !== made) return change(to);
    return change({ ...to, from: proposalLetter({ project, name, isSample, request, ...to }, tools), text: text.replace(greeting({ reader, who }, tools), () => greeting(to, tools)) });
  };
  const choices = (ids, words) => ids.map((id) => ({ id, label: words[id] }));

  const copy = () => navigator.clipboard.writeText(text).then(() => setCopied(true), () => { area.current.select(); setCopied(false); });
  // Pengguna yang menutup lembar bagikan bukan kesalahan, jadi tidak perlu pesan.
  const share = () => navigator.share({ text }).catch(() => {});

  return (
    <Sheet title={u.judul} onClose={onClose}>
      <div className="letter-choice"><span aria-hidden="true">{u.untuk}</span><Segments kind="radiogroup" label={u.untuk} value={reader} onChange={(id) => address({ reader: id })} options={choices(READERS, u.pembaca)} /></div>
      {reader === "lain" && (
        <label className="paper-field letter-who"><span>{u.penerima}</span><input value={who} maxLength={80} placeholder={u.contohPenerima} autoComplete="off" onChange={(event) => address({ who: event.target.value })} /></label>
      )}
      <div className="letter-choice"><span aria-hidden="true">{u.minta_label}</span><Segments kind="radiogroup" label={u.minta_label} value={request} onChange={(id) => change({ request: id })} options={choices(REQUESTS, u.permintaan)} /></div>
      <label className="paper-field letter-text">
        <span>{u.isi}</span>
        <textarea ref={area} rows={9} value={text} onChange={(event) => change({ from: made, text: event.target.value })} />
      </label>
      <a className="main-button" href={whatsAppLink(text)} target="_blank" rel="noopener noreferrer"><span>{u.whatsapp}</span><Icon name="arrow" /></a>
      <div className="report-files">
        <button type="button" className="soft-button" onClick={copy}>{copied ? u.tersalin : u.salin}</button>
        {navigator.share && <button type="button" className="soft-button" onClick={share}>{u.bagikan}</button>}
      </div>
      <p className="letter-note" role="status">{copied === false ? u.gagalSalin : copied ? u.tersalin : u.catatan}</p>
    </Sheet>
  );
}
