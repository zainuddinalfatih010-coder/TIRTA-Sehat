import { useState } from "react";
import { Announce } from "../components/Announce.jsx";
import { DockAction } from "../components/DockAction.jsx";
import { Headline } from "../components/Headline.jsx";
import { Limits } from "../components/Limits.jsx";
import { MainButton } from "../components/MainButton.jsx";
import { RainPicker } from "../components/RainPicker.jsx";
import { SolutionItem } from "../components/SolutionItem.jsx";
import { SolutionSheet } from "../components/SolutionSheet.jsx";
import { Waves } from "../components/Waves.jsx";
import { WorkTabs } from "../components/WorkTabs.jsx";
import { SOLUTION_IDS, SOLUTIONS } from "../data/solutions.js";
import { waterBalance } from "../logic/balance.js";
import { solutionWarnings } from "../logic/compare.js";
import { firstSolution } from "../logic/steps.js";
import { PHONE, useMedia } from "../state/useMedia.js";
import { go } from "../state/useRoute.js";
import { useText } from "../text/useText.js";

/** Kode peringatan dari logic/compare.js menjadi kalimat. */
function warningText({ code, id, max, by }, { t, fill, number, money }) {
  if (code === "overBudget") return fill(t.solusi.lewatBiaya, { selisih: money(by) });
  if (code === "overLand") return fill(t.solusi.lewatLahan, { selisih: number(by, 2) });
  const nama = t.solusi[SOLUTIONS[id].text];
  if (code === "tooMany") return fill(t.solusi.kebanyakan, { nama, n: id === "garden" ? `${number(max)} m²` : number(max) });
  return id === "tank" ? t.solusi.tanpaAtap : fill(t.solusi.tanpaTempat, { nama: nama.charAt(0).toLowerCase() + nama.slice(1) });
}

export function Solutions({ project, steps, onChange }) {
  const tools = useText();
  const { t, fill, number, litres } = tools;
  const [open, setOpen] = useState(null);
  const phone = useMedia(PHONE);

  if (project.areas.length === 0) {
    return (
      <section className="panel plain solutions is-empty">
        <Waves />
        <WorkTabs page="solusi" steps={steps} />
        <div className="empty"><h1>{t.solusi.kosong}</h1><DockAction><MainButton onClick={() => go("lahan")}>{t.solusi.keLahan}</MainButton></DockAction></div>
      </section>
    );
  }

  const { left, cost, land, by } = waterBalance(project);
  const warnings = solutionWarnings(project);
  const title = fill(t.solusi.judul, { mm: number(project.rain.mm, 1) });
  const setCount = (id, count) => onChange({ ...project, solutions: { ...project.solutions, [id]: { ...project.solutions[id], count } } });
  const ready = SOLUTION_IDS.some((id) => project.solutions[id].count > 0);
  const first = firstSolution(project.areas);
  const unit = left === 0 ? t.solusi.habis : phone ? t.solusi.satuanPendek : t.solusi.satuan;

  return (
    <section className="panel plain solutions">
      <WorkTabs page="solusi" steps={steps} />
      <RainPicker rain={project.rain} onChange={(rain) => onChange({ ...project, rain })} />
      <Headline size="medium" label={title} value={left} format={litres} unit={unit} />
      <Announce text={`${title}: ${litres(left)} ${t.solusi.satuan}`} />
      <div className="solution-block">
        <Limits cost={cost} land={land} limits={project.limits} onChange={(limits) => onChange({ ...project, limits })} />
        <ul className="warnings" role="status">
          {warnings.map((warning) => <li key={warning.code + (warning.id ?? "")}>{warningText(warning, tools)}</li>)}
        </ul>
        <DockAction className="sticky-action">
          {ready ? <MainButton onClick={() => go("paket")}>{t.solusi.utama}</MainButton>
            : <MainButton onClick={() => setCount(first, 1)}>{fill(t.solusi.pasang, { nama: t.solusi[SOLUTIONS[first].text].toLowerCase() })}</MainButton>}
        </DockAction>
      </div>
      <p className="solution-note">{t.solusi.catatan}</p>
      <ul className="solution-items">
        {SOLUTION_IDS.map((id) => <SolutionItem key={id} id={id} count={project.solutions[id].count} handled={by[id] ?? 0} onCount={(count) => setCount(id, count)} onOpen={() => setOpen(id)} />)}
      </ul>
      {open && <SolutionSheet id={open} project={project} onChange={onChange} onClose={() => setOpen(null)} />}
    </section>
  );
}
