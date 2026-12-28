import { useState } from "react";
import { Shell } from "./components/Shell.jsx";
import { isPlainSample, isSample, sampleProject } from "./data/sample.js";
import { toDay } from "./logic/dates.js";
import { downloadProject } from "./logic/download.js";
import { isFromPlan, isWaiting, linkPlan } from "./logic/planSites.js";
import { newProject } from "./logic/project.js";
import { nextNotes } from "./logic/rainNotes.js";
import { byEdited, lastProject } from "./logic/recent.js";
import { currentStep, workSteps } from "./logic/steps.js";
import { watchSummary } from "./logic/watchSummary.js";
import { Guide } from "./pages/Guide.jsx";
import { Home } from "./pages/Home.jsx";
import { Land } from "./pages/Land.jsx";
import { Packages } from "./pages/Packages.jsx";
import { Report } from "./pages/Report.jsx";
import { Solutions } from "./pages/Solutions.jsx";
import { Watch } from "./pages/Watch.jsx";
import { useAppData } from "./state/useAppData.js";
import { useOnline } from "./state/useOnline.js";
import { go, useRoute } from "./state/useRoute.js";
import { useToast } from "./state/useToast.js";
import { useUpdate } from "./state/useUpdate.js";
import { textTools, fill } from "./text/textTools.js";
import { TextProvider } from "./text/TextProvider.jsx";

export function App() {
  const app = useAppData();
  return app.data && <Pages app={app} />;
}

function Pages({ app }) {
  const { data, project } = app;
  const { page, tab } = useRoute();
  const { toast, show, close } = useToast();
  const online = useOnline();
  const update = useUpdate();
  const [sample] = useState(sampleProject);
  const language = data.language ?? "id";
  const { t } = textTools(language);

  const openDraft = (draft) => { app.openDraft(draft); go("lahan"); };
  const today = toDay(new Date());
  const nameOf = (other) => other.name || (isSample(other) ? t.umum.lahanContoh : t.umum.tanpaNama);
  const stepOf = (other) => currentStep(workSteps(other, data.sites, today));
  const openProject = (id, step = "lahan") => { app.setSetting("activeId", id); go(step); };
  const last = lastProject(data.projects, data.activeId);
  /** Setiap perubahan langsung tersimpan. Lahan sendiri yang pertama kali tersimpan diberi tahu sekali. */
  const change = async (next) => {
    const isNew = !isSample(next) && !data.projects.some((other) => other.id === next.id);
    if (await app.setProject(next) && isNew) show(t.umum.simpan);
  };
  const withRain = (draft, mm) => (mm === undefined || draft.rain.mm === mm ? draft : { ...draft, rain: { mm, source: "" } });
  // Lahan pengguna: yang terakhir diubah, atau yang baru dan kosong. Hujan dari Beranda hanya ikut ke yang baru.
  const openOwn = (mm) => {
    if (last) openProject(last.id);
    else openDraft(withRain(isPlainSample(project) ? newProject("") : project, mm));
  };
  const openSample = (mm) => {
    const saved = data.projects.findLast(isPlainSample);
    if (saved) openProject(saved.id);
    else openDraft(withRain(isPlainSample(project) ? project : sampleProject(), mm));
  };

  const notice = !app.saved ? t.umum.simpanGagal
    : data.broken > 0 ? fill(t.umum.rusak, { n: data.broken })
      : !online ? t.umum.luring : null;

  // Lahan baru yang diberi nama langsung tersimpan, supaya namanya tidak hilang kalau halamannya ditutup.
  const startNew = (name) => { if (name) { change(newProject(name)); go("lahan"); } else openDraft(newProject("")); };

  const list = {
    projects: byEdited(data.projects).map((other) => ({ project: other, name: nameOf(other), step: stepOf(other) })),
    onOpen: openProject,
    onNew: startNew,
    onSample: () => openDraft(sampleProject()),
    onChange: change,
    onRestore: app.putProject,
    onRemove: app.removeProject,
    onToast: show,
  };
  const name = nameOf(project);
  const steps = workSteps(project, data.sites, today);
  const work = { project, name, tab, steps, onChange: change, onToast: show };
  const restoreZone = (area, index) => app.changeProject(project.id, (now) => ({ ...now, areas: now.areas.toSpliced(index, 0, area) }));
  const choosePlan = (ids) => {
    app.setProject({ ...project, plan: ids });
    app.changeSites((sites) => linkPlan(sites, project.id, ids));
    go("laporan");
  };
  const idsWhere = (test) => data.sites.filter((site) => test(site, data.projects)).map((site) => site.id);
  const changeSteps = (next) => {
    app.setSetting("steps", next);
    app.setSetting("rainNotes", nextNotes(data.rainNotes, data.steps, next));
  };
  // Tempat di Pantau bisa berasal dari rencana proyek lain, jadi proyeknya ikut dibuka.
  const openJobs = (site) => {
    app.setSetting("activeId", data.projects.find((other) => isFromPlan(site, [other])).id);
    go("laporan");
  };
  const homeProject = [last, project].find((other) => other?.areas.length > 0) ?? sample;
  const back = last && {
    last: { name: nameOf(last), editedAt: last.editedAt, step: stepOf(last) },
    saved: app.saved,
    watch: watchSummary(data.sites, idsWhere(isWaiting), today),
    onContinue: () => openProject(last.id, stepOf(last)),
    onNew: startNew,
  };
  const unsaved = data.projects.includes(project) ? project : list.projects[0]?.project;
  const backup = !app.saved && unsaved ? { text: t.beranda.cadangan, onClick: () => downloadProject(unsaved, nameOf(unsaved)) } : null;

  return (
    <TextProvider language={language}>
      <Shell page={page} language={language} onLanguage={(next) => app.setSetting("language", next)} notice={notice} isWarning={!app.saved} noticeAction={backup} onUpdate={update} toast={toast} onCloseToast={close}>
        {page === "beranda" && <Home key={homeProject.id} project={homeProject} onStart={openOwn} onSample={openSample} back={back} list={list} />}
        {page === "lahan" && <Land {...work} onOwn={isPlainSample(project) ? () => openOwn() : null} onRestore={restoreZone} />}
        {page === "solusi" && <Solutions {...work} />}
        {page === "paket" && <Packages key={project.id} {...work} onPlan={choosePlan} />}
        {page === "laporan" && <Report key={project.id} {...work} isSample={isPlainSample(project)} onUpdate={(change) => app.changeProject(project.id, change)} reminder={data.reminder === true} onReminder={() => app.setSetting("reminder", true)} />}
        {page === "pantau" && <Watch steps={steps} sites={data.sites} rainNotes={data.rainNotes} fromPlan={idsWhere(isFromPlan)} waiting={idsWhere(isWaiting)} onOpenJobs={openJobs} onSites={app.changeSites} onReminder={() => app.setSetting("reminder", true)} onToast={show} />}
        {page === "panduan" && <Guide tab={tab} steps={data.steps} onSteps={changeSteps} />}
      </Shell>
    </TextProvider>
  );
}
