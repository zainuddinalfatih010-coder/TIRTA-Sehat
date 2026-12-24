import { useEffect, useRef, useState } from "react";
import { Footer, Header, PATHS } from "./components/Header.jsx";
import { EXAMPLE_AREAS, EXAMPLE_RAIN } from "./data/example.js";
import { newId, newPlace } from "./logic/places.js";
import { decodePlace } from "./logic/shareLink.js";
import { loadState, saveState } from "./logic/storage.js";
import { About } from "./pages/About.jsx";
import { BrokenLink } from "./pages/BrokenLink.jsx";
import { Calculator } from "./pages/Calculator.jsx";
import { Glossary } from "./pages/Glossary.jsx";
import { Home } from "./pages/Home.jsx";
import { MosquitoCheck } from "./pages/MosquitoCheck.jsx";
import { TextProvider } from "./text/TextProvider.jsx";
import { useText } from "./text/useText.js";

/** Alamat "#/hitung?d=abc" menjadi { page: "calculator", code: "abc" }. */
function readRoute() {
  const [path, query] = (location.hash || PATHS.home).split("?");
  const page = Object.keys(PATHS).find((key) => PATHS[key] === path) ?? "home";
  return { page, code: new URLSearchParams(query).get("d") };
}

const go = (page) => { location.hash = PATHS[page]; };

/** Rencana dari tautan bersama. undefined: tidak ada tautan, null: tautannya rusak. */
const readShared = (code) => (code ? decodePlace(code) : undefined);

export function App() {
  const [saved, setSaved] = useState(loadState);
  const [canSave, setCanSave] = useState(true);
  const [route, setRoute] = useState(readRoute);
  const [shared, setShared] = useState(() => readShared(route.code));
  // Tempat baru belum disimpan sampai punya area pertama, supaya daftar di Beranda tidak berisi tempat kosong.
  const [draft, setDraft] = useState(() => newPlace(""));

  const { places } = saved;

  /** Satu-satunya pintu untuk mengubah data yang disimpan. */
  const update = (values) => {
    const next = { ...saved, ...values };
    setSaved(next);
    setCanSave(saveState(next));
  };

  const active = places.find((place) => place.id === saved.activeId);

  useEffect(() => {
    const read = () => {
      const next = readRoute();
      setRoute(next);
      setShared(readShared(next.code));
    };
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const changePlace = (place) => {
    if (places.some((other) => other.id === place.id)) {
      update({ places: places.map((other) => (other.id === place.id ? place : other)) });
    } else if (place.areas.length > 0) {
      addPlace(place);
    } else {
      setDraft(place);
    }
  };
  const addPlace = (place) => {
    update({ activeId: place.id, places: [...places, place] });
    setDraft(newPlace(""));
  };
  const openPlace = (id) => {
    update({ activeId: id });
    go("calculator");
  };
  const startNew = () => {
    update({ activeId: null });
    setDraft(newPlace(""));
    go("calculator");
  };
  /** Dari Beranda: luas satu area langsung menjadi tempat baru. */
  const solveArea = (area, rain) => {
    addPlace(newPlace("", { rain, areas: [{ id: newId(), name: "", ...area }] }));
    go("calculator");
  };
  const removePlace = (id) => {
    const rest = places.filter((place) => place.id !== id);
    update({ places: rest, activeId: saved.activeId === id ? (rest[0]?.id ?? null) : saved.activeId });
  };

  const place = active ?? draft;
  return (
    <TextProvider language={saved.language ?? "id"}>
      <Shell page={route.page} canSave={canSave} onLanguage={(language) => update({ language })}>
        {route.page === "home" && (
          <Home places={places} onSolve={solveArea} onNew={startNew} onOpen={openPlace} onRemove={removePlace} onExample={(name) => { addPlace(examplePlace(name)); go("calculator"); }} />
        )}
        {route.page === "calculator" && shared === undefined && <Calculator key={place.id} place={place} onChange={changePlace} />}
        {route.page === "calculator" && shared && (
          <Calculator key={shared.id} place={shared} onChange={setShared} onSaveShared={() => { addPlace(shared); go("calculator"); }} />
        )}
        {route.page === "calculator" && shared === null && <BrokenLink />}
        {route.page === "check" && <MosquitoCheck place={place} places={places} onChange={changePlace} onSelect={(id) => update({ activeId: id })} />}
        {route.page === "glossary" && <Glossary />}
        {route.page === "about" && <About />}
      </Shell>
    </TextProvider>
  );
}

const examplePlace = (name) => newPlace(name, { rain: EXAMPLE_RAIN, areas: EXAMPLE_AREAS.map((area) => ({ ...area })) });

/** Kerangka yang sama di semua halaman: menu, isi, dan kaki halaman. */
function Shell({ page, canSave, onLanguage, children }) {
  const { t } = useText();
  const main = useRef(null);
  const firstPage = useRef(page);

  useEffect(() => {
    const names = { home: t.home.title, calculator: t.calculator.title, check: t.check.title, glossary: t.glossary.title, about: t.menu.about };
    document.title = `${names[page]} | TIRTA Sehat`;
  }, [page, t]);

  // Saat pindah halaman, mulai dari atas dan pindahkan fokus supaya pembaca layar ikut pindah.
  useEffect(() => {
    if (firstPage.current === page) return;
    firstPage.current = null;
    window.scrollTo(0, 0);
    main.current.focus({ preventScroll: true });
  }, [page]);

  return (
    <>
      <button type="button" className="skip" onClick={() => main.current.focus()}>{t.skip}</button>
      <Header page={page} onLanguage={onLanguage} />
      {!canSave && <p className="storage-off" role="status">{t.storageOff}</p>}
      <main ref={main} tabIndex={-1}>{children}</main>
      <Footer />
    </>
  );
}
