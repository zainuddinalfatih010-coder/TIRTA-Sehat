import { useState } from "react";
import { MAX_AREAS } from "../data/surfaces.js";
import { areaName } from "../logic/names.js";
import { newId, totalSize } from "../logic/places.js";
import { areaWater } from "../logic/water.js";
import { useText } from "../text/useText.js";
import { AreaForm } from "./AreaForm.jsx";
import { SURFACE_COLORS } from "./AreaBlock.jsx";

/** Bagian 1: daftar area. Formulirnya langsung terbuka kalau belum ada area. */
export function AreaList({ areas, counts, rain, onChange, onRestore }) {
  const { t, number, litres } = useText();
  const [editing, setEditing] = useState(null);
  const [removed, setRemoved] = useState(null);
  const adding = editing === "new" || areas.length === 0;
  const usedSize = (without) => totalSize(areas.filter((area) => area.id !== without));

  const save = (values, id) => {
    onChange(id ? areas.map((area) => (area.id === id ? { ...area, ...values } : area)) : [...areas, { id: newId(), ...values }]);
    setEditing(null);
    setRemoved(null);
  };
  const remove = (area) => {
    setRemoved({ name: areaName(areas, area, t), areas, counts });
    setEditing(null);
    onChange(areas.filter((other) => other.id !== area.id));
  };

  return (
    <section className="step" aria-labelledby="step-areas">
      <h2 id="step-areas"><b>1</b> {t.areas.title}</h2>
      {areas.length > 0 && (
        <ul className="area-list">
          {areas.map((area) => {
            const name = areaName(areas, area, t);
            if (editing === area.id) {
              return (
                <li key={area.id} className="editing">
                  <AreaForm area={area} used={usedSize(area.id)} onSave={(values) => save(values, area.id)} onCancel={() => setEditing(null)} />
                </li>
              );
            }
            return (
              <li key={area.id}>
                <span className="swatch" style={{ background: SURFACE_COLORS[area.surface] }} />
                <div>
                  <strong>{name}</strong>
                  <p>{number(area.size, 1)} m², {litres(areaWater(area, rain))}</p>
                </div>
                <button type="button" className="link" aria-label={t.areas.editLabel(name)} onClick={() => setEditing(area.id)}>{t.areas.edit}</button>
                <button type="button" className="link" aria-label={t.areas.removeLabel(name)} onClick={() => remove(area)}>{t.areas.remove}</button>
              </li>
            );
          })}
        </ul>
      )}
      <p className="undo" role="status">
        {removed && (
          <>
            {t.areas.removed(removed.name)}{" "}
            <button type="button" className="link" onClick={() => { onRestore({ areas: removed.areas, counts: removed.counts }); setRemoved(null); }}>{t.areas.undo}</button>
          </>
        )}
      </p>
      {adding && <AreaForm key={`new-${areas.length}`} used={usedSize()} onSave={(values) => save(values)} onCancel={areas.length > 0 ? () => setEditing(null) : null} />}
      {!adding && areas.length < MAX_AREAS && (
        <div className="step-foot">
          <button type="button" className="button" onClick={() => setEditing("new")}>{t.areas.add}</button>
          <span>{t.areas.total(number(totalSize(areas), 1))}</span>
        </div>
      )}
      {!adding && areas.length >= MAX_AREAS && <p>{t.areas.full}</p>}
    </section>
  );
}
