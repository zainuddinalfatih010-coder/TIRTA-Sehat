import { useEffect, useRef, useState } from "react";
import { AddZoneSheet } from "../components/AddZoneSheet.jsx";
import { Announce } from "../components/Announce.jsx";
import { DockAction } from "../components/DockAction.jsx";
import { FirstZone } from "../components/FirstZone.jsx";
import { Headline } from "../components/Headline.jsx";
import { Icon } from "../components/Icon.jsx";
import { MainButton } from "../components/MainButton.jsx";
import { RainPicker } from "../components/RainPicker.jsx";
import { Segments } from "../components/Segments.jsx";
import { ShareBar } from "../components/ShareBar.jsx";
import { TiangZona } from "../components/TiangZona.jsx";
import { Waves } from "../components/Waves.jsx";
import { WorkTabs } from "../components/WorkTabs.jsx";
import { ZoneCard } from "../components/ZoneCard.jsx";
import { MAX_AREAS, MAX_TOTAL_SIZE, SURFACE_IDS } from "../data/surfaces.js";
import { pictureUrl } from "../gambar/assets.js";
import { runoffVolume } from "../logic/formulas.js";
import { byRunoff, zoneName } from "../logic/land.js";
import { totalSize } from "../logic/numbers.js";
import { go } from "../state/useRoute.js";
import { useText } from "../text/useText.js";

/** onOwn: membuka lahan pengguna, hanya ada saat yang terbuka lahan contoh. onRestore mengembalikan zona yang baru dihapus. */
export function Land({ project, name, tab, steps, onOwn, onChange, onRestore, onToast }) {
  const { t, fill, number, litres } = useText();
  const { areas, rain } = project;
  const sorted = byRunoff(areas);
  const [picked, setPicked] = useState(null);
  const [adding, setAdding] = useState(false);
  const area = areas.find((other) => other.id === picked) ?? sorted[0];

  // Setelah tiang pertama muncul, fokus pindah ke Tambah zona, karena isiannya sudah hilang.
  const panel = useRef(null);
  const wasEmpty = useRef(areas.length === 0);
  const isEmpty = areas.length === 0;
  useEffect(() => {
    if (wasEmpty.current && !isEmpty) [...panel.current.querySelectorAll(".add-zone, .add-zone-phone")].find((button) => button.checkVisibility())?.focus({ preventScroll: true });
    wasEmpty.current = isEmpty;
  }, [isEmpty]);

  const setAreas = (next) => onChange({ ...project, areas: next });
  const add = (zone) => { setAreas([...areas, zone]); setPicked(zone.id); };
  const remove = () => {
    setAreas(areas.filter((other) => other.id !== area.id));
    onToast(fill(t.lahan.dihapus, { zona: zoneName(areas, area, t) }), () => onRestore(area, areas.indexOf(area)));
  };
  const openAdd = () => (areas.length < MAX_AREAS ? setAdding(true) : onToast(fill(t.lahan.penuh, { n: MAX_AREAS })));

  const runoff = runoffVolume(rain.mm, areas);
  const title = fill(t.lahan.judul, { nama: name, luas: number(totalSize(areas), 1) });
  const other = tab === "proporsi" ? "" : "proporsi";
  const list = { areas: sorted, all: areas, selected: area?.id, onSelect: setPicked, onAdd: openAdd };

  const announce = <Announce text={`${litres(runoff)} ${t.lahan.satuan}`} />;

  if (isEmpty) {
    return (
      <section ref={panel} className="panel plain land is-empty">
        <WorkTabs page="lahan" steps={steps} hint={t.lahan.arahMulai} />
        <Waves />
        <div className="side-columns" aria-hidden="true"><img src={pictureUrl("tiang-samar")} alt="" /><img src={pictureUrl("tiang-samar")} alt="" /></div>
        <FirstZone onAdd={add} />
        {announce}
      </section>
    );
  }

  return (
    <section ref={panel} className={`panel plain land ${onOwn ? "is-sample" : ""}`}>
      <Waves />
      <WorkTabs page="lahan" steps={steps} hint={areas.length === 1 ? t.lahan.arahLagi : undefined} />
      {onOwn && <p className="sample-bar"><span>{t.umum.lahanContoh}</span><button type="button" onClick={onOwn}>{t.lahan.pakaiLahanku}</button></p>}
      <Segments className="view-tabs" label={t.lahan.tampilan} value={tab} onChange={(id) => go("lahan", id)} options={[{ id: "", label: t.lahan.tabDaftar }, { id: "proporsi", label: t.lahan.tabProporsi }]} />
      <a className="view-link" href={other ? "#lahan-proporsi" : "#lahan"}>{other ? t.lahan.tabProporsi : t.lahan.tabDaftar}</a>
      <Headline size="medium" label={title} value={runoff} format={litres} unit={t.lahan.satuan} />
      {announce}
      <div className="land-rain"><RainPicker rain={rain} withOther onChange={(next) => onChange({ ...project, rain: next })} /></div>
      <DockAction className="sticky-action land-action"><MainButton onClick={() => go("solusi")}>{t.lahan.utama}</MainButton></DockAction>
      {tab === "proporsi" ? <ShareBar {...list} /> : <TiangZona {...list} rain={rain.mm} />}
      <button type="button" className="add-zone-phone" aria-label={t.lahan.tambah} onClick={openAdd}><i><Icon name="plus" /></i><span aria-hidden="true">{t.lahan.zona}</span></button>
      <ZoneCard areas={areas} area={area} rain={rain.mm} onRemove={remove} onChange={(next) => setAreas(areas.map((zone) => (zone.id === next.id ? next : zone)))} />
      {adding && <AddZoneSheet start={SURFACE_IDS.find((id) => areas.every((zone) => zone.surface !== id)) ?? "roof"} room={MAX_TOTAL_SIZE - totalSize(areas)} onAdd={add} onClose={() => setAdding(false)} />}
    </section>
  );
}
