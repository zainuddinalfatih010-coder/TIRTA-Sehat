import { FieldTest } from "../components/FieldTest.jsx";
import { Headline } from "../components/Headline.jsx";
import { Icon } from "../components/Icon.jsx";
import { MainButton } from "../components/MainButton.jsx";
import { PlanetLahan } from "../components/PlanetLahan.jsx";
import { ReportChecks } from "../components/ReportChecks.jsx";
import { ReportSources } from "../components/ReportSources.jsx";
import { ReportSummary } from "../components/ReportSummary.jsx";
import { Segments } from "../components/Segments.jsx";
import { WorkTabs } from "../components/WorkTabs.jsx";
import { FIELD_TEST } from "../data/fieldTest.js";
import { waterBalance } from "../logic/balance.js";
import { toDay } from "../logic/dates.js";
import { downloadFile, fileName } from "../logic/download.js";
import { runoffShare, sizesBySurface } from "../logic/land.js";
import { hasSamplePrice, planIds, reportChecks } from "../logic/plan.js";
import { projectReport, rainText } from "../logic/projectReport.js";
import { printHtml, reportHtml } from "../logic/reportFile.js";
import { calendarFile } from "../logic/schedule.js";
import { PHONE, useMedia } from "../state/useMedia.js";
import { go } from "../state/useRoute.js";
import { useText } from "../text/useText.js";

export function Report({ project, name, tab, steps, reminder, onReminder, onToast }) {
  const tools = useText();
  const phone = useMedia(PHONE);
  const { t, fill, number, litres, money } = tools;
  const l = t.laporan;
  const ids = planIds(project);
  const hasLand = project.areas.length > 0;
  const { runoff, left, cost, land } = waterBalance(project, ids ?? []);
  const down = runoff > 0 ? 1 - left / runoff : 0;
  const share = runoffShare(project.areas);

  const html = () => reportHtml(projectReport(project, name, reminder, tools));
  const pdf = () => printHtml(html()).catch(() => onToast(l.gagal));
  const calendar = () => {
    downloadFile(fileName(name, "ics"), calendarFile({ id: project.id, title: l.pengingat, note: l.pengingatIsi, date: toDay(new Date()) }), "text/calendar");
    onReminder();
  };
  const rows = ids && [
    [l.hujan, rainText(project.rain, tools)],
    [t.solusi.biaya, hasSamplePrice(project, ids) ? fill(l.contohNilai, { n: money(cost) }) : money(cost)],
    [t.solusi.lahan, `${number(land, 2)} m²`],
  ];
  const downloads = ids && (
    <div className="report-files">
      <button type="button" className="soft-button" onClick={pdf}>{l.pdf}</button>
      {tab === "" && <button type="button" className="soft-button" onClick={() => downloadFile(fileName(name, "html"), html(), "text/html")}>{l.html}</button>}
      {tab === "" && <button type="button" className="soft-button" onClick={calendar}>{l.icsPendek}</button>}
    </div>
  );
  const missing = steps.find((step) => step.id === "laporan").missing;
  const nextText = { lahan: t.solusi.keLahan, solusi: t.paket.keSolusi, paket: l.pilihPaket }[missing] ?? l.utama;
  // Di HP tombolnya di luar kartu, supaya bisa menempel di bawah layar.
  const next = <div className="sticky-action report-next"><MainButton onClick={() => go(missing ?? "pantau")}>{nextText}</MainButton></div>;

  return (
    <section className={`panel report ${tab === "sumber" ? "is-source" : ""}`}>
      <WorkTabs page="laporan" steps={steps} />
      {tab === "sumber" ? (
        <div className="headline test-headline">
          <h1>
            <span className="headline-label">{l.uji}</span>{" "}
            <span className="test-before">{FIELD_TEST.before} <Icon name="arrow" size={40} /></span>{" "}
            <span className="test-after"><strong>{FIELD_TEST.after}</strong> {l.ujiSatuan}</span>{" "}
            <span className="test-meaning">{l.ujiArti}</span>
          </h1>
          <p className="pill">{l.ujiTitik}</p>
        </div>
      ) : ids ? (
        <Headline label={l.judul} value={down * 100} format={(value) => `${number(value)}%`} unit={fill(l.jadi, { awal: litres(runoff), akhir: litres(left) })} />
      ) : (
        <Headline size="medium" label={l.awal} value={runoff} format={litres} unit={t.lahan.satuan} />
      )}
      <div className="stage">
        {tab === "sumber" ? <FieldTest /> : hasLand && <PlanetLahan sizes={sizesBySurface(project.areas)} share={share * (1 - down)} mm={project.rain.mm} from={share} />}
      </div>
      {tab !== "sumber" && <p className="report-note">{l.batas}</p>}
      <div className="paper report-card">
        <Segments label={l.bagian} value={tab} onChange={(id) => go("laporan", id)} options={[{ id: "", label: l.ringkasan }, { id: "cek", label: l.cek }, { id: "sumber", label: l.sumber }]} />
        {tab === "" && (ids
          ? <ReportSummary ids={ids} rows={rows} />
          : <h2 className="card-title report-empty">{hasLand ? l.kosong : l.kosongLahan}</h2>)}
        {tab === "cek" && <ReportChecks checks={reportChecks(project, reminder)} />}
        {tab === "sumber" && <ReportSources soil={project.soil} />}
        <div className="report-actions">{!phone && next}{downloads}</div>
      </div>
      {phone && next}
    </section>
  );
}
