import { useState } from "react";
import { totalSize } from "../logic/places.js";
import { roomOf, waterBalance } from "../logic/water.js";
import { useText } from "../text/useText.js";
import { ConfirmDialog } from "./Dialog.jsx";

/** Daftar tempat tersimpan di Beranda, atau ajakan mulai kalau belum ada. */
export function PlaceList({ places, onNew, onExample, onOpen, onRemove }) {
  const { t, number, litres } = useText();
  const [removing, setRemoving] = useState(null);

  if (places.length === 0) {
    return (
      <section className="places empty">
        <div>
          <h2>{t.home.emptyTitle}</h2>
          <p>{t.home.emptyText}</p>
        </div>
        <div className="actions">
          <button type="button" className="button solid" onClick={onNew}>{t.home.start}</button>
          <button type="button" className="button" onClick={() => onExample(t.exampleName)}>{t.home.openExample}</button>
        </div>
      </section>
    );
  }

  return (
    <section className="places">
      <h2>{t.home.places}</h2>
      <ul>
        {places.map((place) => {
          const name = place.name || t.untitled;
          const { left } = waterBalance(place.areas, roomOf(place.counts), place.rain);
          return (
            <li key={place.id}>
              <div>
                <strong>{name}</strong>
                <p>{t.home.placeLine(number(totalSize(place.areas), 1), litres(left), place.rain)}</p>
              </div>
              <div className="actions">
                <button type="button" className="button solid" aria-label={`${t.home.open} ${name}`} onClick={() => onOpen(place.id)}>{t.home.open}</button>
                <button type="button" className="button" aria-label={`${t.home.remove} ${name}`} onClick={() => setRemoving({ id: place.id, name })}>{t.home.remove}</button>
              </div>
            </li>
          );
        })}
      </ul>
      <button type="button" className="button" onClick={onNew}>{t.home.addPlace}</button>
      {removing && (
        <ConfirmDialog
          title={t.home.confirmTitle(removing.name)}
          text={t.home.confirmText}
          confirm={t.home.confirm}
          onConfirm={() => { onRemove(removing.id); setRemoving(null); }}
          onClose={() => setRemoving(null)}
        />
      )}
    </section>
  );
}
