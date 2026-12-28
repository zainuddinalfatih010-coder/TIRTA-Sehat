import { useState } from "react";
import { packageName } from "../logic/solutionNames.js";
import { useText } from "../text/useText.js";
import { Icon } from "./Icon.jsx";
import { StatusIcon } from "./Status.jsx";

const COLUMNS = [
  { id: "ids", text: "isi", value: (pack) => pack.ids.length },
  { id: "cost", text: "biaya", value: (pack) => pack.cost },
  { id: "land", text: "lahan", value: (pack) => pack.land },
  { id: "left", text: "sisa", value: (pack) => pack.left },
  { id: "state", text: "status", value: (pack) => (pack.worth ? 0 : pack.over ? 2 : 1) },
];

/** Semua paket dalam satu tabel yang bisa diurutkan. Di HP tiap barisnya menjadi kartu. */
export function PackageTable({ packages, selected, onSelect, overText }) {
  const { t, fill, litres, number, money } = useText();
  const [sort, setSort] = useState({ id: "left", up: true });
  const { value } = COLUMNS.find((column) => column.id === sort.id);
  const rows = [...packages].sort((a, b) => (value(a) - value(b)) * (sort.up ? 1 : -1));
  const state = (pack) => (pack.worth ? ["safe", t.paket.layak] : pack.over ? ["risky", overText(pack)] : ["due", t.paket.kalah]);

  return (
    <div className="package-table" tabIndex={0} role="region" aria-label={t.paket.daftar}>
      <table>
        <thead>
          <tr>
            {COLUMNS.map(({ id, text }) => (
              <th key={id} scope="col" aria-sort={sort.id === id ? (sort.up ? "ascending" : "descending") : "none"}>
                <button type="button" aria-label={fill(t.paket.urutkan, { kolom: t.paket[text].toLowerCase() })} onClick={() => setSort({ id, up: sort.id === id ? !sort.up : true })}>
                  {t.paket[text]}{sort.id === id && <span className={sort.up ? "is-up" : ""}><Icon name="down" size={16} /></span>}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((pack) => {
            const [icon, word] = state(pack);
            const name = packageName(pack.ids, t);
            return (
              <tr key={pack.id} className={pack.id === selected.id ? "is-chosen" : ""} onClick={() => onSelect(pack.id)}>
                <th scope="row"><button type="button" aria-pressed={pack.id === selected.id} aria-label={fill(t.paket.pilih, { nama: name })}>{name}</button></th>
                <td data-label={t.paket.biaya}>{money(pack.cost)}</td>
                <td data-label={t.paket.lahan}>{number(pack.land, 2)} m²</td>
                <td data-label={t.paket.sisa}>{litres(pack.left)} L</td>
                <td className="package-state"><span><StatusIcon status={icon} size={20} />{word}</span></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
