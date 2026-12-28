import { SOLUTIONS } from "../data/solutions.js";
import { pictureUrl } from "../gambar/assets.js";
import { MAX_COUNT } from "../logic/project.js";
import { useText } from "../text/useText.js";
import { Icon } from "./Icon.jsx";

/** Satu solusi: bendanya, liter yang ditangani, dan tombol tambah kurang. */
export function SolutionItem({ id, count, handled, onCount, onOpen }) {
  const { t, fill, number, litres } = useText();
  const { text, picture } = SOLUTIONS[id];
  const name = t.solusi[text];
  const lower = name.charAt(0).toLowerCase() + name.slice(1);
  const amount = fill(id === "garden" ? t.solusi.jumlahM2 : t.solusi.jumlah, { n: number(count) });
  const used = count > 0;
  return (
    <li className={`solution solution-${id} ${used ? "is-used" : ""}`}>
      <button type="button" className="solution-open" aria-label={fill(t.solusi.ubah, { nama: lower })} onClick={onOpen}>
        <img src={pictureUrl(picture)} alt="" />
        <strong>{name}</strong>
        <span>{used ? `${litres(handled)} L` : t.solusi.belum}</span>
      </button>
      <div className="stepper" role="group" aria-label={name}>
        <button type="button" className="round-button" aria-label={fill(t.solusi.kurangi, { nama: lower })} disabled={!used} onClick={() => onCount(count - 1)}><Icon name="minus" size={22} /></button>
        <output>{amount}</output>
        <button type="button" className={`round-button ${used ? "" : "is-first"}`} aria-label={fill(t.solusi.tambah, { nama: lower })} disabled={count >= MAX_COUNT} onClick={() => onCount(count + 1)}><Icon name="plus" size={22} /></button>
      </div>
    </li>
  );
}
