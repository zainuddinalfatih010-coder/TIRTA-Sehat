import { useMemo, useState } from "react";
import { Announce } from "../components/Announce.jsx";
import { ContinueCard } from "../components/ContinueCard.jsx";
import { DockAction } from "../components/DockAction.jsx";
import { Headline } from "../components/Headline.jsx";
import { MainButton } from "../components/MainButton.jsx";
import { Materials } from "../components/Materials.jsx";
import { PlanetLahan } from "../components/PlanetLahan.jsx";
import { Pointer } from "../components/Pointer.jsx";
import { ProjectList } from "../components/ProjectList.jsx";
import { RainSlider } from "../components/RainSlider.jsx";
import { isSample, SAMPLE_LAND } from "../data/sample.js";
import { SURFACE_IDS, SURFACES } from "../data/surfaces.js";
import { runoffVolume } from "../logic/formulas.js";
import { runoffShare, sizesBySurface } from "../logic/land.js";
import { totalSize } from "../logic/numbers.js";
import { PHONE, useMedia } from "../state/useMedia.js";
import { useText } from "../text/useText.js";

const LABEL_AT = { laptop: { x: 27, y: 8 }, phone: { x: 66, y: 0 } };
const REST_AT = { x: 13, y: 56 };

/** back: isi ContinueCard kalau pengguna sudah punya lahan sendiri, atau null untuk pengguna baru. */
export function Home({ project, onStart, onSample, back, list }) {
  const { t, fill, number, litres } = useText();
  // Penggeser di sini hanya untuk mencoba. Hujan proyek yang tersimpan diubah di Lahan.
  const [rain, setRain] = useState(Math.min(100, Math.round(project.rain.mm)));
  const phone = useMedia(PHONE);
  const [failed, setFailed] = useState(false);
  const sizes = useMemo(() => sizesBySurface(project.areas), [project.areas]);
  const largest = sizes.indexOf(Math.max(...sizes));
  const [picked, setPicked] = useState(largest);
  const selected = sizes[picked] > 0 ? picked : largest;

  const volumes = SURFACE_IDS.map((id) => runoffVolume(rain, project.areas.filter((area) => area.surface === id)));
  const runoff = runoffVolume(rain, project.areas);
  const rest = (rain / 1000) * totalSize(project.areas) - runoff;
  const share = runoffShare(project.areas);
  const surfaceName = (index) => t.permukaan[SURFACES[SURFACE_IDS[index]].text];
  const name = isSample(project) && !project.name ? null : project.name || t.umum.tanpaNama;
  const title = name ? fill(t.beranda.judulProyek, { mm: rain, nama: name }) : fill(t.beranda.judul, { mm: rain });
  const items = SURFACE_IDS.flatMap((id, index) => (sizes[index] > 0 ? [`${surfaceName(index)}, ${fill(t.umum.liter, { n: litres(volumes[index]) })}`] : []));
  const summary = fill(t.beranda.gambar, { daftar: items.join("; "), persen: number(share * 100) });

  return (
    <>
      <section className={`panel home ${back ? "is-back" : ""}`}>
        <Headline label={title} value={runoff} format={litres} unit={t.beranda.satuan} />
        <Announce text={`${title}: ${litres(runoff)} ${t.beranda.satuan}`} />
        <div className="stage">
          <PlanetLahan sizes={sizes} share={share} mm={rain} selected={selected} cover={sizes.join(",") === SAMPLE_LAND ? "sharp" : "soft"} onSelect={setPicked} onFail={() => setFailed(true)}>
            {({ surface, rest: restDot }) => (
              <>
                <Pointer from={LABEL_AT[phone ? "phone" : "laptop"]} to={surface} />
                <p className="pill surface-pill" aria-hidden="true">{surfaceName(selected)} <strong>{litres(volumes[selected])} L</strong></p>
                <div className="rest" aria-hidden="true">
                  <Pointer from={REST_AT} to={restDot} />
                </div>
                <p className="pill rest-pill">{t.beranda.sisa} <strong>{litres(rest)} L</strong></p>
              </>
            )}
          </PlanetLahan>
          {failed ? <div className="fallback"><p>{t.umum.gambarGagal}</p><ul>{items.map((item) => <li key={item}>{item}</li>)}</ul></div> : <p className="sr-only">{summary}</p>}
        </div>
        <Materials volumes={volumes} sizes={sizes} selected={selected} onSelect={setPicked} />
        <div className="home-control">
          {back ? <ContinueCard {...back} /> : (
            <>
              <RainSlider value={rain} onChange={setRain} />
              <div className="sticky-action"><DockAction><MainButton onClick={() => onStart(rain)}>{t.beranda.utama}</MainButton></DockAction><button type="button" className="quiet-button" onClick={() => onSample(rain)}>{t.beranda.contoh}</button></div>
            </>
          )}
        </div>
      </section>
      <ProjectList {...list} />
    </>
  );
}
