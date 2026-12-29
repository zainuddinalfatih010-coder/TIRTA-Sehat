import { useState } from "react";
import { Announce } from "../components/Announce.jsx";
import { DockAction } from "../components/DockAction.jsx";
import { Headline } from "../components/Headline.jsx";
import { MainButton } from "../components/MainButton.jsx";
import { PackageCarousel } from "../components/PackageCarousel.jsx";
import { PackageChart } from "../components/PackageChart.jsx";
import { PackageTable } from "../components/PackageTable.jsx";
import { RainPicker } from "../components/RainPicker.jsx";
import { Segments } from "../components/Segments.jsx";
import { Waves } from "../components/Waves.jsx";
import { WorkTabs } from "../components/WorkTabs.jsx";
import { listPackages, mainPackages } from "../logic/compare.js";
import { packageName } from "../logic/solutionNames.js";
import { PHONE, useMedia } from "../state/useMedia.js";
import { go } from "../state/useRoute.js";
import { useText } from "../text/useText.js";

export function Packages({ project, tab, steps, onChange, onPlan }) {
  const { t, fill, litres, number, money } = useText();
  const phone = useMedia(PHONE);
  const [picked, setPicked] = useState(project.plan?.join("+") ?? null);
  const packages = project.areas.length > 0 ? listPackages(project, project.rain.mm) : [];

  if (packages.length === 0) {
    return (
      <section className="panel plain packages is-empty">
        <Waves />
        <WorkTabs page="paket" steps={steps} />
        <div className="empty"><h1 className="empty-title">{project.areas.length > 0 ? t.paket.kosong : t.solusi.kosong}</h1><DockAction><MainButton onClick={() => go(project.areas.length > 0 ? "solusi" : "lahan")}>{project.areas.length > 0 ? t.paket.keSolusi : t.solusi.keLahan}</MainButton></DockAction></div>
      </section>
    );
  }

  const worth = packages.filter((pack) => pack.worth);
  const best = worth[0] ?? packages[0];
  const selected = packages.find((pack) => pack.id === picked) ?? best;
  // Gelembung besar tetap di tempatnya, kecuali yang dipilih adalah titik kecil.
  const usual = mainPackages(packages, best);
  const main = usual.some((pack) => pack.id === selected.id) ? usual : mainPackages(packages, selected);
  const slides = [...new Set([...worth, selected])].sort((a, b) => a.cost - b.cost || b.left - a.left);

  const overText = (pack) => fill(t.paket.lewat, { batas: pack.over === "budget" ? money(project.limits.budget).replace("Rp", "") : `${number(project.limits.land, 2)} m²` });
  const name = packageName(selected.ids, t);
  const isPlan = project.plan?.join("+") === selected.id;
  const list = tab === "daftar";

  return (
    <section className={`panel plain packages ${list ? "is-list" : "is-chart"}`}>
      <Waves />
      <WorkTabs page="paket" steps={steps} />
      <RainPicker rain={project.rain} onChange={(rain) => onChange({ ...project, rain })} />
      <Segments className="view-tabs" label={t.paket.tampilan} value={tab} onChange={(id) => go("paket", id)} options={[{ id: "", label: t.paket.grafik }, { id: "daftar", label: t.paket.daftar }]} />
      <div className="package-count">
        <p>{fill(t.paket.judul, { n: worth.length, total: packages.length })}</p>
        <p>{worth.length === 0 ? t.paket.takAda : list ? t.paket.arti : t.paket.titik}</p>
      </div>
      <Headline size="medium" label={name} value={selected.left} format={litres} unit={t.paket.satuan}>
        <p className="package-sum">{fill(t.paket.ringkas, { biaya: money(selected.cost), luas: number(selected.land, 2) })}{selected.over && <em>{overText(selected)}</em>}{isPlan && <em>{t.paket.terpilih}</em>}</p>
      </Headline>
      <Announce text={`${name}: ${litres(selected.left)} ${t.paket.satuan}`} />
      {list ? <PackageTable packages={packages} selected={selected} onSelect={setPicked} overText={overText} />
        : phone ? <PackageCarousel packages={slides} selected={selected} onSelect={setPicked} />
          : <PackageChart packages={packages} main={main} selected={selected} onSelect={setPicked} overText={overText} />}
      <DockAction className="sticky-action package-action"><MainButton onClick={() => onPlan(selected.ids)}>{t.paket.utama}</MainButton></DockAction>
    </section>
  );
}
