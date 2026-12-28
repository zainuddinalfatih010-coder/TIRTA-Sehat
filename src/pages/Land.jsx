import { useState } from "react";
import { AddZoneSheet } from "../components/AddZoneSheet.jsx";
import { Announce } from "../components/Announce.jsx";
import { Headline } from "../components/Headline.jsx";
import { Icon } from "../components/Icon.jsx";
import { MainButton } from "../components/MainButton.jsx";
import { RainPicker } from "../components/RainPicker.jsx";
import { Segments } from "../components/Segments.jsx";
import { ShareBar } from "../components/ShareBar.jsx";
import { TiangZona } from "../components/TiangZona.jsx";
import { WorkTabs } from "../components/WorkTabs.jsx";
import { ZoneCard } from "../components/ZoneCard.jsx";
import { MAX_AREAS, MAX_TOTAL_SIZE } from "../data/surfaces.js";
import { runoffVolume } from "../logic/formulas.js";
import { byRunoff, zoneName } from "../logic/land.js";
import { totalSize } from "../logic/numbers.js";
import { go } from "../state/useRoute.js";
import { useText } from "../text/useText.js";

/** isDraft: lahan contoh yang belum disimpan. onRestore mengembalikan zona yang baru dihapus. */
export function Land({ project, name, tab, isDraft, onChange, onRestore, onEmpty, onToast }) {
  const { t, fill, number, litres } = useText();
  const { areas, rain } = project;
  const sorted = byRunoff(areas);
  const [picked, setPicked] = useState(null);
  const [adding, setAdding] = useState(false);
  const area = areas.find((other) => other.id === picked) ?? sorted[0];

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

  return (
    <section className={`panel plain land ${areas.length === 0 ? "is-empty" : ""}`}>
      <WorkTabs page="lahan" />
      {areas.length > 0 && (
        <>
          <Segments className="view-tabs" label={t.lahan.tampilan} value={tab} onChange={(id) => go("lahan", id)} options={[{ id: "", label: t.lahan.tabDaftar }, { id: "proporsi", label: t.lahan.tabProporsi }]} />
          <a className="view-link" href={other ? "#lahan-proporsi" : "#lahan"}>{other ? t.lahan.tabProporsi : t.lahan.tabDaftar}</a>
        </>
      )}
      <Headline size="medium" label={title} value={runoff} format={litres} unit={t.lahan.satuan} />
      <Announce text={`${litres(runoff)} ${t.lahan.satuan}`} />
      <div className="land-rain"><RainPicker rain={rain} withOther onChange={(next) => onChange({ ...project, rain: next })} /></div>

      {areas.length === 0 ? (
        <div className="empty">
          <p>{t.lahan.kosong}</p>
          <MainButton onClick={openAdd}>{t.lahan.tambah}</MainButton>
        </div>
      ) : (
        <>
          <div className="sticky-action land-action">
            <MainButton onClick={() => go("solusi")}>{t.lahan.utama}</MainButton>
          </div>
          {isDraft && <button type="button" className="text-button land-empty-link" onClick={onEmpty}>{t.lahan.kosongkan}</button>}
          {tab === "proporsi" ? <ShareBar {...list} /> : <TiangZona {...list} rain={rain.mm} />}
          <button type="button" className="add-zone-phone" aria-label={t.lahan.tambah} onClick={openAdd}><i><Icon name="plus" /></i><span aria-hidden="true">{t.lahan.zona}</span></button>
          <ZoneCard areas={areas} area={area} rain={rain.mm} onRemove={remove} onChange={(next) => setAreas(areas.map((zone) => (zone.id === next.id ? next : zone)))} />
        </>
      )}
      {adding && <AddZoneSheet room={MAX_TOTAL_SIZE - totalSize(areas)} onAdd={add} onClose={() => setAdding(false)} />}
    </section>
  );
}
