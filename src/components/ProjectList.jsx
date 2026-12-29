import { useRef, useState } from "react";
import { SAMPLE_FACTS } from "../data/sample.js";
import { pictureUrl } from "../gambar/assets.js";
import { downloadProject } from "../logic/download.js";
import { runoffVolume } from "../logic/formulas.js";
import { totalSize } from "../logic/numbers.js";
import { readBackup } from "../logic/backup.js";
import { agoText } from "../logic/recent.js";
import { PHONE, useMedia } from "../state/useMedia.js";
import { useNow } from "../state/useNow.js";
import { useText } from "../text/useText.js";
import { Icon } from "./Icon.jsx";
import { NameSheet } from "./NameSheet.jsx";
import { Sheet } from "./Sheet.jsx";

/** Daftar proyek di bawah layar pertama Beranda, yang terakhir diubah di depan. projects: { project, name, step }. watch: catatan Pantau untuk cadangan. onRestore menyimpan proyek tanpa mengubah waktunya. onImport menjawab fungsi untuk mengurungkannya. */
export function ProjectList({ projects, onOpen, onNew, onSample, watch, onChange, onRestore, onImport, onRemove, onToast }) {
  const tools = useText();
  const { t, fill, number, litres } = tools;
  const now = useNow();
  const phone = useMedia(PHONE);
  const [sheet, setSheet] = useState(null);
  const [error, setError] = useState(false);
  const file = useRef(null);
  const managed = projects.find(({ project }) => project.id === sheet);
  const about = ({ editedAt }, step) => [fill(t.beranda.langkahKe, { langkah: t.umum[step === "pantau" ? "pantauPendek" : step] }), editedAt !== null && fill(t.beranda.diubah, { waktu: agoText(editedAt, now, tools) })].filter(Boolean).join(" · ");

  const importFile = async (event) => {
    const [chosen] = event.target.files;
    event.target.value = "";
    if (!chosen) return;
    const backup = await chosen.text().then(JSON.parse).then(readBackup).catch(() => null);
    setError(backup === null);
    if (!backup) return;
    onToast(fill(t.beranda.diimpor, { nama: backup.project.name || t.umum.tanpaNama }), onImport(backup));
  };

  // Lembarnya dilupakan di sini, supaya tidak terbuka sendiri saat proyeknya dikembalikan.
  const remove = ({ project, name }) => {
    setSheet(null);
    onRemove(project.id);
    onToast(fill(t.beranda.dihapus, { nama: name }), () => onRestore(project));
  };

  const isEmpty = projects.length === 0;
  const isPanel = isEmpty && !phone;
  const picture = pictureUrl("tiang-contoh");
  const facts = fill(t.beranda.ringkas, { luas: number(SAMPLE_FACTS.size), liter: number(SAMPLE_FACTS.litres) });
  const intro = <><h2 id="projects-title">{t.beranda.proyek}</h2>{isEmpty && <p>{t.beranda.kosong}</p>}</>;
  const actions = (
    <>
      <div className="project-actions">
        {isPanel && <button type="button" className="sample-open" onClick={onSample}><span>{t.beranda.proyekContoh}</span><Icon name="arrow" size={20} /></button>}
        <button type="button" className="soft-button" onClick={() => setSheet("new")}>{t.beranda.proyekBaru}</button>
        {!isEmpty && <button type="button" className="soft-button" onClick={onSample}>{t.beranda.proyekContoh}</button>}
        <button type="button" className="soft-button" onClick={() => file.current.click()}>{t.beranda.impor}</button>
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={importFile} aria-label={t.beranda.impor} />
      </div>
      <p className="field-error" role="alert">{error && t.beranda.imporGagal}</p>
    </>
  );

  return (
    <section className={`projects ${isEmpty ? "is-empty" : ""}`} aria-labelledby="projects-title">
      {isPanel ? (
        <div className="empty-panel">
          <div>{intro}{actions}</div>
          <figure>
            <img src={picture} width="760" height="330" alt="" loading="lazy" />
            <figcaption><strong>{t.beranda.lahanContoh}</strong>{facts}</figcaption>
          </figure>
        </div>
      ) : intro}
      {isEmpty && !isPanel && (
        <button type="button" className="sample-card" onClick={onSample}>
          <img src={picture} width="760" height="330" alt="" loading="lazy" />
          <span className="sample-text"><strong>{t.beranda.lahanContoh}</strong><span>{facts}</span></span>
          <span className="sample-open">{t.beranda.proyekContoh}<Icon name="arrow" size={20} /></span>
        </button>
      )}
      {!isEmpty && <ul>
        {projects.map(({ project, name, step }) => (
          <li key={project.id}>
            <button type="button" className="project-open" onClick={() => onOpen(project.id, step)}>
              <strong>{name}</strong>
              <span>{fill(t.beranda.ringkas, { luas: number(totalSize(project.areas), 1), liter: litres(runoffVolume(project.rain.mm, project.areas)) })}</span>
              <span>{about(project, step)}</span>
            </button>
            <button type="button" className="round-button on-paper" aria-label={fill(t.beranda.kelola, { nama: name })} onClick={() => setSheet(project.id)}><Icon name="down" size={20} /></button>
          </li>
        ))}
      </ul>}
      {!isEmpty && <p className="project-note">{t.beranda.disimpanDiSini}</p>}
      {!isPanel && actions}

      {sheet === "new" && <NameSheet title={t.beranda.proyekBaru} action={t.beranda.mulai} onSave={onNew} onClose={() => setSheet(null)} />}
      {managed && (
        <Sheet title={managed.name} onClose={() => setSheet((open) => (open === managed.project.id ? null : open))}>
          {() => (
            <div className="sheet-actions">
              <button type="button" className="soft-button" onClick={() => setSheet(`name-${managed.project.id}`)}>{t.beranda.ubahNama}</button>
              <button type="button" className="soft-button" onClick={() => downloadProject(managed.project, managed.name, watch)}>{t.beranda.cadangan}</button>
              <button type="button" className="soft-button" onClick={() => remove(managed)}>{fill(t.beranda.hapus, { nama: managed.name })}</button>
            </div>
          )}
        </Sheet>
      )}
      {projects.filter(({ project }) => sheet === `name-${project.id}`).map(({ project, name: start }) => (
        <NameSheet key={project.id} title={t.beranda.ubahNama} start={start} action={t.umum.selesai} onSave={(name) => onChange({ ...project, name })} onClose={() => setSheet(null)} />
      ))}
    </section>
  );
}
