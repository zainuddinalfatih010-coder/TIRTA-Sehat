import { useState } from "react";
import { FieldTest } from "../components/FieldTest.jsx";
import { Headline } from "../components/Headline.jsx";
import { JobList } from "../components/JobList.jsx";
import { LetterSheet } from "../components/LetterSheet.jsx";
import { MainButton } from "../components/MainButton.jsx";
import { PlanetLahan } from "../components/PlanetLahan.jsx";
import { ProofCard } from "../components/ProofCard.jsx";
import { ProofSheet } from "../components/ProofSheet.jsx";
import { ReportChecks } from "../components/ReportChecks.jsx";
import { ReportSources } from "../components/ReportSources.jsx";
import { Segments } from "../components/Segments.jsx";
import { TestHeadline } from "../components/TestHeadline.jsx";
import { WorkTabs } from "../components/WorkTabs.jsx";
import { FIELD_TEST } from "../data/fieldTest.js";
import { SOLUTIONS } from "../data/solutions.js";
import { waterBalance } from "../logic/balance.js";
import { toDay } from "../logic/dates.js";
import { downloadFile, fileName } from "../logic/download.js";
import { markInstalled, workList } from "../logic/jobs.js";
import { runoffShare, sizesBySurface } from "../logic/land.js";
import { planIds, reportChecks } from "../logic/plan.js";
import { projectReport } from "../logic/projectReport.js";
import { proofDots } from "../logic/proof.js";
import { printHtml, reportHtml } from "../logic/reportFile.js";
import { calendarFile } from "../logic/schedule.js";
import { PHONE, useMedia } from "../state/useMedia.js";
import { go } from "../state/useRoute.js";
import { useText } from "../text/useText.js";

/** onUpdate(ubah) menerima fungsi yang mengubah proyek terbaru, supaya Urungkan tidak menimpa perubahan lain. */
export function Report({ project, name, isSample, tab, steps, reminder, onReminder, onUpdate, onToast }) {
  const tools = useText();
  const phone = useMedia(PHONE);
  const { t, fill, number, litres } = tools;
  const l = t.laporan;
  const [picked, setPicked] = useState(null);
  const [draft, setDraft] = useState(null);
  const [writing, setWriting] = useState(false);
  const [measuring, setMeasuring] = useState(null);

  const ids = planIds(project);
  const { jobs, next, now, target } = workList(project);
  const shown = jobs.some(({ id }) => id === picked) ? picked : next ?? ids?.[0];
  const installed = jobs.filter((job) => job.installed);
  const { before, after } = project.proof;
  const { runoff } = waterBalance(project, []);
  const share = runoffShare(project.areas);
  const left = tab === "" ? now : target;
  const solution = (id) => (id === "well" ? t.solusi.sumurPendek : t.solusi[SOLUTIONS[id].text]);
  const isTest = tab === "sumber" || (tab === "bukti" && ids);

  const html = () => reportHtml(projectReport(project, name, reminder, tools));
  const pdf = () => printHtml(html()).catch(() => onToast(l.gagal));
  const calendar = () => {
    downloadFile(fileName(name, "ics"), calendarFile({ id: project.id, title: l.pengingat, note: l.pengingatIsi, date: toDay(new Date()) }), "text/calendar");
    onReminder();
  };
  const mark = (id, isDone) => {
    const changed = markInstalled(project, id, isDone);
    onUpdate((latest) => markInstalled(latest, id, isDone));
    setPicked(null);
    if (isDone) onToast(fill(t.kerja.ditandai, { nama: solution(id), n: litres(workList(changed).now) }), () => onUpdate((latest) => markInstalled(latest, id, false)));
  };
  const saveProof = (when, entry) => onUpdate((latest) => ({ ...latest, proof: { ...latest.proof, [when]: entry } }));

  /** Tombol utama selalu menyebut pekerjaan berikutnya. */
  const nextAction = () => {
    const missing = steps.find((step) => step.id === "laporan").missing;
    if (missing) return [{ lahan: t.solusi.keLahan, solusi: t.paket.keSolusi, paket: l.pilihPaket }[missing], () => go(missing)];
    if (tab === "" && shown && !installed.some(({ id }) => id === shown)) return [fill(t.kerja.tandai, { nama: solution(shown) }), () => mark(shown, true)];
    if (tab === "bukti" && !before && installed.length === 0) return [t.bukti.catatSebelum, () => setMeasuring("before")];
    if (tab === "bukti" && !after && installed.length > 0) return [t.bukti.catatSesudah, () => setMeasuring("after")];
    if (next) return [fill(t.kerja.lanjut, { nama: solution(next).toLowerCase() }), () => { setPicked(null); go("laporan"); }];
    return [l.utama, () => go("pantau")];
  };
  const [nextText, onNext] = nextAction();
  // Di HP tombolnya di luar kartu, supaya bisa menempel di bawah layar.
  const main = <div className="sticky-action report-next"><MainButton onClick={onNext}>{nextText}</MainButton></div>;
  const minutes = (entry) => (entry ? number(entry.minutes, 1) : null);

  return (
    <section className={`panel report ${isTest ? "is-source" : ""} ${tab === "" && ids ? "is-work" : ""}`}>
      <WorkTabs page="laporan" steps={steps} />
      {tab === "sumber" ? <TestHeadline label={l.uji} before={FIELD_TEST.before} after={FIELD_TEST.after} unit={l.ujiSatuan} meaning={l.ujiArti} note={l.ujiTitik} />
        : isTest ? <TestHeadline label={t.bukti.label} before={minutes(before)} after={minutes(after)} unit={l.ujiSatuan} meaning={t.bukti.arti} unknown={t.bukti.belum} />
          : !ids ? <Headline size="medium" label={l.awal} value={runoff} format={litres} unit={t.lahan.satuan} />
            : tab === "" ? <Headline size="medium" label={fill(t.kerja.sekarang, { mm: number(project.rain.mm, 1) })} value={now} format={litres} unit={next ? fill(t.kerja.target, { n: litres(target) }) : t.kerja.tercapai} />
              : <Headline label={l.judul} value={runoff > 0 ? (1 - target / runoff) * 100 : 0} format={(value) => `${number(value)}%`} unit={fill(l.jadi, { awal: litres(runoff), akhir: litres(target) })} />}
      <div className="stage">
        {tab === "sumber" ? <FieldTest total={FIELD_TEST.before} lit={FIELD_TEST.after} picture="biopori" />
          : isTest ? <FieldTest {...proofDots(before?.minutes ?? null, after?.minutes ?? null)} picture={SOLUTIONS[installed[0]?.id ?? ids[0]].picture} />
            : project.areas.length > 0 && <PlanetLahan sizes={sizesBySurface(project.areas)} share={runoff > 0 ? (share * left) / runoff : 0} mm={project.rain.mm} from={share} />}
      </div>
      {!isTest && <p className="report-note">{l.batas}</p>}
      <div className="paper report-card">
        <Segments label={l.bagian} value={tab} onChange={(id) => go("laporan", id)} options={[{ id: "", label: t.kerja.tab }, { id: "bukti", label: t.bukti.tab }, { id: "cek", label: l.cek }, { id: "sumber", label: l.sumber }]} />
        {(tab === "" || tab === "bukti") && !ids && <h2 className="card-title report-empty">{project.areas.length > 0 ? l.kosong : l.kosongLahan}</h2>}
        {tab === "" && ids && <JobList project={project} jobs={jobs} shown={shown} onShow={setPicked} onUndo={(id) => mark(id, false)} measureFirst={!before && installed.length === 0} />}
        {tab === "bukti" && ids && <ProofCard proof={project.proof} onEdit={setMeasuring} />}
        {tab === "cek" && <ReportChecks checks={reportChecks(project, reminder)} />}
        {tab === "sumber" && <ReportSources soil={project.soil} />}
        <div className="report-actions">
          {!phone && main}
          {ids && <div className="report-files">
            {tab === "" && <button type="button" className="soft-button" onClick={() => setWriting(true)}>{t.kerja.usulan}</button>}
            <button type="button" className="soft-button" onClick={pdf}>{l.pdf}</button>
            {tab === "cek" && <button type="button" className="soft-button" onClick={() => downloadFile(fileName(name, "html"), html(), "text/html")}>{l.html}</button>}
            {tab === "cek" && <button type="button" className="soft-button" onClick={calendar}>{l.icsPendek}</button>}
          </div>}
        </div>
      </div>
      {phone && main}
      {writing && <LetterSheet project={project} name={name} isSample={isSample} draft={draft ?? {}} onDraft={setDraft} onClose={() => setWriting(false)} />}
      {measuring && (
        <ProofSheet
          title={measuring === "before" ? t.bukti.catatSebelum : t.bukti.catatSesudah}
          entry={project.proof[measuring]}
          from={measuring === "after" ? before?.date : null}
          to={measuring === "before" ? after?.date ?? toDay(new Date()) : toDay(new Date())}
          onSave={(entry) => saveProof(measuring, entry)}
          onClose={() => setMeasuring(null)}
        />
      )}
    </section>
  );
}
