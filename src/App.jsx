import { useState } from "react";
import { Shell } from "./components/Shell.jsx";
import { isSample, sampleProject } from "./data/sample.js";
import { newProject } from "./logic/project.js";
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
  const { data, project, isDraft } = app;
  const { page, tab } = useRoute();
  const { toast, show, close } = useToast();
  const online = useOnline();
  const update = useUpdate();
  const [sample] = useState(sampleProject);
  const language = data.language ?? "id";
  const { t } = textTools(language);

  const openDraft = (draft) => { app.openDraft(draft); go("lahan"); };
  const openProject = (id) => { app.setSetting("activeId", id); go("lahan"); };
  // Lahan contoh yang belum disimpan ikut memakai hujan dari penggeser Beranda.
  const start = (mm) => {
    if (isDraft && project.areas.length > 0 && project.rain.mm !== mm) app.openDraft({ ...project, rain: { mm, source: "" } });
    go("lahan");
  };

  const notice = !app.saved ? t.umum.simpanGagal
    : data.broken > 0 ? fill(t.umum.rusak, { n: data.broken })
      : !online ? t.umum.luring : null;

  const list = {
    projects: data.projects,
    onOpen: openProject,
    onNew: (name) => openDraft(newProject(name)),
    onSample: () => openDraft(sampleProject()),
    onChange: app.setProject,
    onRemove: app.removeProject,
    onToast: show,
  };
  const name = project.name || (isSample(project) ? t.umum.lahanContoh : t.umum.tanpaNama);
  const work = { project, name, tab, onChange: app.setProject, onToast: show };
  const restoreZone = (area, index) => app.changeProject(project.id, (now) => ({ ...now, areas: now.areas.toSpliced(index, 0, area) }));
  const homeProject = project.areas.length > 0 ? project : sample;

  return (
    <TextProvider language={language}>
      <Shell page={page} language={language} onLanguage={(next) => app.setSetting("language", next)} notice={notice} onUpdate={update} toast={toast} onCloseToast={close}>
        {page === "beranda" && <Home key={homeProject.id} project={homeProject} onStart={start} list={list} />}
        {page === "lahan" && <Land {...work} isDraft={isDraft && isSample(project)} onRestore={restoreZone} onEmpty={() => app.openDraft(newProject(""))} />}
        {page === "solusi" && <Solutions {...work} />}
        {page === "paket" && <Packages key={project.id} {...work} />}
        {page === "laporan" && <Report {...work} reminder={data.reminder === true} onReminder={() => app.setSetting("reminder", true)} />}
        {page === "pantau" && <Watch sites={data.sites} onSites={app.changeSites} onReminder={() => app.setSetting("reminder", true)} onToast={show} />}
        {page === "panduan" && <Guide tab={tab} steps={data.steps} onSteps={(steps) => app.setSetting("steps", steps)} />}
      </Shell>
    </TextProvider>
  );
}
