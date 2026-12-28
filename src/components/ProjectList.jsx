import { useRef, useState } from "react";
import { isSample } from "../data/sample.js";
import { downloadFile, fileName } from "../logic/download.js";
import { runoffVolume } from "../logic/formulas.js";
import { totalSize } from "../logic/numbers.js";
import { checkProject } from "../logic/project.js";
import { useText } from "../text/useText.js";
import { Icon } from "./Icon.jsx";
import { NameSheet } from "./NameSheet.jsx";
import { Sheet } from "./Sheet.jsx";

/** Daftar proyek tersimpan di bawah layar pertama Beranda, dengan proyek baru, contoh, dan impor. */
export function ProjectList({ projects, onOpen, onNew, onSample, onChange, onRemove, onToast }) {
  const { t, fill, number, litres } = useText();
  const [sheet, setSheet] = useState(null);
  const [error, setError] = useState(false);
  const file = useRef(null);
  const nameOf = (project) => project.name || (isSample(project) ? t.umum.lahanContoh : t.umum.tanpaNama);
  const managed = projects.find((project) => project.id === sheet);

  const importFile = async (event) => {
    const [chosen] = event.target.files;
    event.target.value = "";
    if (!chosen) return;
    const project = await chosen.text().then(JSON.parse).then(checkProject).catch(() => null);
    setError(project === null);
    if (!project) return;
    onChange(project);
    onToast(fill(t.beranda.diimpor, { nama: nameOf(project) }));
  };

  // Lembarnya dilupakan di sini, supaya tidak terbuka sendiri saat proyeknya dikembalikan.
  const remove = (project) => {
    setSheet(null);
    onRemove(project.id);
    onToast(fill(t.beranda.dihapus, { nama: nameOf(project) }), () => onChange(project));
  };

  return (
    <section className="projects" aria-labelledby="projects-title">
      <h2 id="projects-title">{t.beranda.proyek}</h2>
      {projects.length === 0 && <p>{t.beranda.kosong}</p>}
      <ul>
        {projects.map((project) => (
          <li key={project.id}>
            <button type="button" className="project-open" onClick={() => onOpen(project.id)}>
              <strong>{nameOf(project)}</strong>
              <span>{fill(t.beranda.ringkas, { luas: number(totalSize(project.areas), 1), liter: litres(runoffVolume(project.rain.mm, project.areas)) })}</span>
            </button>
            <button type="button" className="round-button on-paper" aria-label={fill(t.beranda.kelola, { nama: nameOf(project) })} onClick={() => setSheet(project.id)}><Icon name="down" size={20} /></button>
          </li>
        ))}
      </ul>
      <div className="project-actions">
        <button type="button" className="soft-button" onClick={() => setSheet("new")}>{t.beranda.proyekBaru}</button>
        <button type="button" className="soft-button" onClick={onSample}>{t.beranda.proyekContoh}</button>
        <button type="button" className="soft-button" onClick={() => file.current.click()}>{t.beranda.impor}</button>
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={importFile} aria-label={t.beranda.impor} />
      </div>
      <p className="field-error" role="alert">{error && t.beranda.imporGagal}</p>

      {sheet === "new" && <NameSheet title={t.beranda.proyekBaru} action={t.beranda.mulai} onSave={onNew} onClose={() => setSheet(null)} />}
      {managed && (
        <Sheet title={nameOf(managed)} onClose={() => setSheet((now) => (now === managed.id ? null : now))}>
          {() => (
            <div className="sheet-actions">
              <button type="button" className="soft-button" onClick={() => setSheet(`name-${managed.id}`)}>{t.beranda.ubahNama}</button>
              <button type="button" className="soft-button" onClick={() => downloadFile(fileName(nameOf(managed), "json"), JSON.stringify(managed, null, 2), "application/json")}>{t.beranda.cadangan}</button>
              <button type="button" className="soft-button" onClick={() => remove(managed)}>{fill(t.beranda.hapus, { nama: nameOf(managed) })}</button>
            </div>
          )}
        </Sheet>
      )}
      {projects.filter((project) => sheet === `name-${project.id}`).map((project) => (
        <NameSheet key={project.id} title={t.beranda.ubahNama} start={nameOf(project)} action={t.umum.selesai} onSave={(name) => onChange({ ...project, name })} onClose={() => setSheet(null)} />
      ))}
    </section>
  );
}
