import { useState } from "react";
import { SOLUTION_IDS, SOLUTIONS } from "../data/solutions.js";
import { pictureUrl } from "../gambar/assets.js";
import { go } from "../state/useRoute.js";
import { useText } from "../text/useText.js";
import { DockAction } from "./DockAction.jsx";
import { Headline } from "./Headline.jsx";
import { MainButton } from "./MainButton.jsx";
import { References } from "./References.jsx";

/** Tab Solusi dan Dasar: syarat aman dan pemeriksaan berkala tiap solusi. */
export function SafetyBasics() {
  const { t } = useText();
  const [picked, setPicked] = useState("tank");
  const g = t.panduan;
  const name = (id) => t.solusi[SOLUTIONS[id].text];
  return (
    <>
      <Headline size="word" label={g.judulDasar} value={picked === "well" ? t.solusi.sumurPendek : name(picked)} />
      <div className="stage"><div className="guide-hero"><img key={picked} src={pictureUrl(SOLUTIONS[picked].picture)} alt="" style={{ "--w": picked === "tank" ? 280 : 360 }} /></div></div>
      <div className="paper guide-card is-basics">
        <fieldset className="basics-picker">
          <legend className="sr-only">{g.pilihSolusi}</legend>
          {SOLUTION_IDS.map((id) => (
            <label key={id}><input type="radio" className="sr-only" name="solution" checked={id === picked} onChange={() => setPicked(id)} /><img src={pictureUrl(SOLUTIONS[id].thumb)} alt={name(id)} /></label>
          ))}
        </fieldset>
        <div aria-live="polite">
          <h2>{g.syarat}</h2>
          <p>{g[`s_${picked}`]}</p>
          <h2>{g.alasan}</h2>
          <p>{g[`a_${picked}`]}</p>
        </div>
        <References title={g.dasarIlmiah} />
        <DockAction><MainButton onClick={() => go("pantau")}>{g.keCek}</MainButton></DockAction>
      </div>
    </>
  );
}
