import { useText } from "../text/useText.js";
import { PATHS } from "./Header.jsx";
import { isoDrawer } from "./iso.js";
import { waterTone } from "./waterTone.js";

const iso = isoDrawer(150, [190, 40]);
const SQUARE = [[0, 0], [1, 0], [1, 1], [0, 1]];
const FILM = 0.06;

/** Dasar hitungan: selapis air 1 mm di 1 m² sama dengan satu botol 1 liter. */
export function RainRule() {
  const { t } = useText();
  return (
    <section className="rain-rule">
      <svg viewBox="0 0 560 250" aria-hidden="true">
        <path d={iso.wall([0, 1], [1, 1], 0, -0.1)} fill="#8fa3cf" />
        <path d={iso.wall([1, 0], [1, 1], 0, -0.1)} fill="#b9c9e6" />
        <path d={iso.flat(SQUARE)} fill="#dfe7f5" />
        <path d={iso.wall([0, 1], [1, 1], FILM)} fill={waterTone(0.35)} />
        <path d={iso.wall([1, 0], [1, 1], FILM)} fill={waterTone(0.5)} />
        <path d={iso.flat(SQUARE, FILM)} fill={waterTone(0.72)} />
        <text x="190" y="118" textAnchor="middle" fontSize="30" fontWeight="900" fill="#14215a">{t.home.ruleSquare}</text>
        <path d="M330 108v18M324 108h12M324 126h12" stroke="#14215a" strokeWidth="2.5" />
        <text x="342" y="124" fontSize="24" fontWeight="700" fill="#14215a">{t.home.ruleDepth}</text>
        <path d="M412 160h30M412 174h30" stroke="#a71d2a" strokeWidth="6" />
        <path d="M466 92h64v128h-64z" fill={waterTone(0.72)} />
        <path d="M466 128h64v92h-64z" fill={waterTone(0.5)} />
        <path d="M466 172h64v48h-64z" fill={waterTone(0.3)} />
        <path d="M480 40h36v22l14 24v134h-64v-134l14 -24zM476 28h44v12h-44z" fill="none" stroke="#14215a" strokeWidth="4" />
        <text x="498" y="162" textAnchor="middle" fontSize="28" fontWeight="900" fill="#fbfcff">1 L</text>
      </svg>
      <div>
        <h2>{t.home.ruleTitle}</h2>
        <p>{t.home.ruleText}</p>
        <a className="link" href={PATHS.about}>{t.home.ruleLink}</a>
      </div>
    </section>
  );
}
